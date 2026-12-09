import { Router } from 'express';
import { db } from '../db/index.js';
import { computeVocab } from '../vocab/compute.js';

export const vocabRouter = Router();

// Words actually known, by CEFR level, with weekly growth -- see
// server/vocab/compute.js (also used by the Telegram bot).
vocabRouter.get('/', (req, res) => {
  const { language } = req.query;
  if (!language) return res.status(400).json({ error: 'language is required' });
  res.json(computeVocab(db, language));
});
