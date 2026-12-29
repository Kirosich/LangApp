import { Router } from 'express';
import { db } from '../db/index.js';
import { computeVocab } from '../vocab/compute.js';
import { learnedDates } from '../vocab/learnedDates.js';
import { rangeBuckets, seriesPayload } from '../utils/rangeBuckets.js';

export const vocabRouter = Router();

// Words actually known, by CEFR level, with weekly growth -- see
// server/vocab/compute.js (also used by the Telegram bot).
vocabRouter.get('/', (req, res) => {
  const { language } = req.query;
  if (!language) return res.status(400).json({ error: 'language is required' });
  res.json(computeVocab(db, language));
});

// New words learned over time, for the «Новые слова» chart on Прогресс
// (dates: server/vocab/learnedDates.js).
vocabRouter.get('/learned', (req, res) => {
  const language = req.query.language === 'kz' ? 'kz' : 'en';
  const b = rangeBuckets(req.query.range);
  const counts = {};
  for (const at of learnedDates(db, language)) {
    const k = b.keyOf(at);
    counts[k] = (counts[k] || 0) + 1;
  }
  res.json(seriesPayload(b, counts, 'count'));
});
