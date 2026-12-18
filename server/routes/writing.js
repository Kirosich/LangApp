import { Router } from 'express';
import { db } from '../db/index.js';

export const writingRouter = Router();

// «Письмо дня»: the user's own short English texts, newest first. Feedback
// is written by Claude on request (scripts/writing.js), never generated
// here -- see migrate.js.
writingRouter.get('/', (req, res) => {
  const language = req.query.language || 'en';
  res.json(db.prepare('SELECT * FROM writing_entries WHERE language = ? ORDER BY created_at DESC, id DESC').all(language));
});

writingRouter.post('/', (req, res) => {
  const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
  const language = req.body?.language === 'kz' ? 'kz' : 'en';
  if (!text) return res.status(400).json({ error: 'text is required' });
  if (text.length > 10000) return res.status(400).json({ error: 'text is too long' });
  const { lastInsertRowid } = db.prepare('INSERT INTO writing_entries (language, text) VALUES (?, ?)').run(language, text);
  res.json(db.prepare('SELECT * FROM writing_entries WHERE id = ?').get(lastInsertRowid));
});

writingRouter.delete('/:id', (req, res) => {
  const info = db.prepare('DELETE FROM writing_entries WHERE id = ?').run(req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Entry not found' });
  res.json({ ok: true });
});
