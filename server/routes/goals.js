import { Router } from 'express';
import { db } from '../db/index.js';
import { goalStatus, setGoal, deleteGoal } from '../goals/compute.js';
import { computeVocab } from '../vocab/compute.js';

// «N слов к дате» (server/goals/compute.js): read, set, remove.
export const goalsRouter = Router();

function lang(v) {
  return v === 'kz' ? 'kz' : 'en';
}

goalsRouter.get('/', (req, res) => {
  res.json({ goal: goalStatus(db, lang(req.query.language)) });
});

function validate(language, target, deadline) {
  const today = new Date().toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(deadline) || deadline <= today) return 'Дата — позже сегодняшней';
  const known = computeVocab(db, language).known;
  if (!(target > known)) return `Цель — больше, чем уже знаешь (${known})`;
  return null;
}

// What a goal would take, before saving it.
goalsRouter.get('/preview', (req, res) => {
  const language = lang(req.query.language);
  const target = parseInt(req.query.target, 10);
  const deadline = String(req.query.deadline || '');
  const error = validate(language, target, deadline);
  if (error) return res.status(400).json({ error });
  res.json({ goal: goalStatus(db, language, { target, deadline }) });
});

goalsRouter.put('/', (req, res) => {
  const language = lang(req.body?.language);
  const target = parseInt(req.body?.target, 10);
  const deadline = String(req.body?.deadline || '');
  const error = validate(language, target, deadline);
  if (error) return res.status(400).json({ error });
  setGoal(db, language, target, deadline);
  res.json({ goal: goalStatus(db, language) });
});

goalsRouter.delete('/', (req, res) => {
  deleteGoal(db, lang(req.query.language));
  res.json({ goal: null });
});
