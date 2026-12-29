import { Router } from 'express';
import { db } from '../db/index.js';
import { computeStreak } from '../db/streak.js';
import { rangeBuckets, seriesPayload } from '../utils/rangeBuckets.js';

export const statsRouter = Router();

function addDays(dateStr, days) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function sumMinutes(whereClause, params = []) {
  const row = db
    .prepare(
      `SELECT COALESCE(SUM((julianday(ended_at) - julianday(started_at)) * 24 * 60), 0) AS minutes
       FROM study_sessions
       WHERE ended_at IS NOT NULL ${whereClause}`
    )
    .get(...params);
  return Math.round(row.minutes);
}

statsRouter.get('/', (req, res) => {
  const { language } = req.query;
  const today = new Date().toISOString().slice(0, 10);
  const weekAgo = addDays(today, -6);

  const cardConditions = [];
  const cardParams = [];
  if (language) {
    cardConditions.push('language = ?');
    cardParams.push(language);
  }
  const cardWhere = cardConditions.length ? `WHERE ${cardConditions.join(' AND ')}` : '';

  const totalCards = db.prepare(`SELECT COUNT(*) AS count FROM cards ${cardWhere}`).get(...cardParams).count;

  // fsrs_due NULL means "never reviewed since the FSRS switch" -- stays
  // immediately due, same as due_date used to default to today. Mastered
  // cards are excluded, same as /cards/due -- otherwise the dashboard
  // button promised cards the Study page never shows.
  const now = new Date().toISOString();
  const dueConditions = ['(p.fsrs_due IS NULL OR p.fsrs_due <= ?)', 'c.mastered_at IS NULL'];
  const dueParams = [now];
  if (language) {
    dueConditions.push('c.language = ?');
    dueParams.push(language);
  }
  const dueToday = db
    .prepare(`SELECT COUNT(*) AS count FROM progress p JOIN cards c ON c.id = p.card_id WHERE ${dueConditions.join(' AND ')}`)
    .get(...dueParams).count;

  const byTheme = db
    .prepare(`SELECT theme, COUNT(*) AS count FROM cards ${cardWhere} GROUP BY theme ORDER BY count DESC`)
    .all(...cardParams);

  res.json({
    total_cards: totalCards,
    due_today: dueToday,
    streak_days: computeStreak(db, language),
    by_theme: byTheme,
    total_minutes_today: sumMinutes('AND date(started_at) = ?', [today]),
    total_minutes_this_week: sumMinutes('AND date(started_at) >= ?', [weekAgo]),
    total_minutes_all_time: sumMinutes(''),
    // Split by session.language -- always both, regardless of the
    // `language` query param above, so the dashboard can show kz/en
    // side by side. Sessions started without a language filter (mixed
    // "Все" sessions, or anything from before this column existed) fall
    // into neither bucket, so these two won't always sum to the totals
    // above.
    minutes_by_language: {
      kz: {
        today: sumMinutes('AND date(started_at) = ? AND language = ?', [today, 'kz']),
        this_week: sumMinutes('AND date(started_at) >= ? AND language = ?', [weekAgo, 'kz']),
        all_time: sumMinutes('AND language = ?', ['kz'])
      },
      en: {
        today: sumMinutes('AND date(started_at) = ? AND language = ?', [today, 'en']),
        this_week: sumMinutes('AND date(started_at) >= ? AND language = ?', [weekAgo, 'en']),
        all_time: sumMinutes('AND language = ?', ['en'])
      }
    }
  });
});

// Minutes in one language over time, for the «Время» chart on Прогресс,
// by day (week, month) or by month (year). Same UTC day boundaries and the
// same per-language rule as minutes_by_language above.
statsRouter.get('/time', (req, res) => {
  const language = req.query.language === 'kz' ? 'kz' : 'en';
  const b = rangeBuckets(req.query.range);
  const keyExpr = b.unit === 'month' ? "strftime('%Y-%m', started_at)" : 'date(started_at)';
  const rows = db
    .prepare(
      `SELECT ${keyExpr} AS k, COALESCE(SUM((julianday(ended_at) - julianday(started_at)) * 24 * 60), 0) AS m
       FROM study_sessions WHERE ended_at IS NOT NULL AND language = ? AND ${keyExpr} >= ? GROUP BY k`
    )
    .all(language, b.keys[0]);
  res.json(seriesPayload(b, Object.fromEntries(rows.map((r) => [r.k, r.m])), 'minutes'));
});
