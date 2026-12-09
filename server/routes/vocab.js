import { Router } from 'express';
import { db } from '../db/index.js';
import { LEARNED_CONDITION_SQL } from '../db/learned.js';
import { addDays } from './gamification.js';

export const vocabRouter = Router();

const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'];
const HISTORY_WEEKS = 12;

// "Real vocabulary" counter (2026-12-09): how many words of a language
// are actually known right now -- learned by FSRS or marked «уже знаю»,
// the same LEARNED_CONDITION_SQL every other progress stat uses -- split
// by CEFR level, plus growth against the vocab_snapshots row from a week
// ago. Each read stores today's snapshot (upsert), so the history builds
// itself from whenever the dashboard/progress page gets opened.
vocabRouter.get('/', (req, res) => {
  const { language } = req.query;
  if (!language) return res.status(400).json({ error: 'language is required' });

  const rows = db
    .prepare(
      `SELECT c.level,
              COUNT(*) AS total,
              SUM(CASE WHEN ${LEARNED_CONDITION_SQL} THEN 1 ELSE 0 END) AS known
       FROM cards c
       LEFT JOIN progress p ON p.card_id = c.id
       WHERE c.language = ?
       GROUP BY c.level`
    )
    .all(language);

  const byLevel = LEVELS.map((level) => {
    const row = rows.find((r) => r.level === level);
    return { level, known: row?.known ?? 0, total: row?.total ?? 0 };
  });
  // Cards without a level still count toward the total, they just don't
  // get a level bar of their own.
  const known = rows.reduce((sum, r) => sum + (r.known ?? 0), 0);
  const totalCards = rows.reduce((sum, r) => sum + r.total, 0);

  const today = new Date().toISOString().slice(0, 10);
  db.prepare(
    `INSERT INTO vocab_snapshots (date, language, known, by_level_json) VALUES (?, ?, ?, ?)
     ON CONFLICT(date, language) DO UPDATE SET known = excluded.known, by_level_json = excluded.by_level_json`
  ).run(today, language, known, JSON.stringify(Object.fromEntries(byLevel.map((l) => [l.level, l.known]))));

  // Latest snapshot at least 7 days old; null until a week of history exists.
  const baseline = db
    .prepare('SELECT date, known FROM vocab_snapshots WHERE language = ? AND date <= ? ORDER BY date DESC LIMIT 1')
    .get(language, addDays(today, -7));

  // One point per week: the last snapshot taken within it.
  const snapshots = db
    .prepare('SELECT date, known FROM vocab_snapshots WHERE language = ? AND date > ? ORDER BY date ASC')
    .all(language, addDays(today, -7 * HISTORY_WEEKS));
  const weekly = new Map();
  for (const s of snapshots) {
    const daysAgo = Math.round((Date.parse(today) - Date.parse(s.date)) / 86400000);
    weekly.set(Math.floor(daysAgo / 7), s);
  }
  const history = [...weekly.entries()].sort((a, b) => b[0] - a[0]).map(([, s]) => s);
  const { first } = db.prepare('SELECT MIN(date) AS first FROM vocab_snapshots WHERE language = ?').get(language);

  res.json({
    language,
    known,
    total_cards: totalCards,
    by_level: byLevel,
    week: baseline ? { delta: known - baseline.known, since: baseline.date } : null,
    history,
    tracking_since: first
  });
});
