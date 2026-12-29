import { Router } from 'express';
import { db } from '../db/index.js';
import { computeVocab } from '../vocab/compute.js';
import { LEARNED_CONDITION_SQL } from '../db/learned.js';
import { rangeBuckets, seriesPayload } from '../utils/rangeBuckets.js';

export const vocabRouter = Router();

// Words actually known, by CEFR level, with weekly growth -- see
// server/vocab/compute.js (also used by the Telegram bot).
vocabRouter.get('/', (req, res) => {
  const { language } = req.query;
  if (!language) return res.status(400).json({ error: 'language is required' });
  res.json(computeVocab(db, language));
});

// New words learned over time, for the «Новые слова» chart on Прогресс.
// A word counts on the day it became known: its second review (the
// learned condition needs 2+ reviews) or a manual «уже знаю». Words the
// placement test marked as known are left out -- they were known before.
// review_log only goes back to 2026-10-04 (see CLAUDE.md), so older SRS
// learning has no date and isn't counted.
vocabRouter.get('/learned', (req, res) => {
  const language = req.query.language === 'kz' ? 'kz' : 'en';
  const b = rangeBuckets(req.query.range);
  const rows = db
    .prepare(
      `SELECT COALESCE(c.mastered_at,
         (SELECT r.reviewed_at FROM review_log r WHERE r.card_id = c.id ORDER BY r.reviewed_at LIMIT 1 OFFSET 1)) AS at
       FROM cards c LEFT JOIN progress p ON p.card_id = c.id
       WHERE c.language = ? AND ${LEARNED_CONDITION_SQL}
         AND NOT (c.mastered_at IS NOT NULL AND EXISTS (SELECT 1 FROM placement_results pr WHERE pr.card_id = c.id AND pr.correct = 1))`
    )
    .all(language);
  const counts = {};
  for (const { at } of rows) {
    if (!at) continue;
    const k = b.keyOf(new Date(at).toISOString());
    counts[k] = (counts[k] || 0) + 1;
  }
  res.json(seriesPayload(b, counts, 'count'));
});
