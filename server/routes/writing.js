import { Router } from 'express';
import { db, primaryDb } from '../db/index.js';
import { commentsFor } from './friends.js';

export const writingRouter = Router();

// «Письмо дня»: the user's own short English texts, newest first. Feedback
// is written by Claude on request (scripts/writing.js), never generated
// here -- see migrate.js.
// Each entry also says whether it's shared with friends, and their comments.
function withSharing(entry, me) {
  const shared = primaryDb.prepare('SELECT id FROM shared_writing WHERE author = ? AND entry_id = ?').get(me, entry.id);
  return { ...entry, shared_id: shared?.id ?? null, comments: shared ? commentsFor(shared.id) : [] };
}

writingRouter.get('/', (req, res) => {
  const language = req.query.language || 'en';
  const rows = db.prepare('SELECT * FROM writing_entries WHERE language = ? ORDER BY created_at DESC, id DESC').all(language);
  res.json(rows.map((e) => withSharing(e, req.authUser)));
});

// FK cascades are off in app.db, so comments go explicitly.
function unshare(me, entryId) {
  primaryDb.transaction(() => {
    primaryDb.prepare('DELETE FROM writing_comments WHERE shared_id IN (SELECT id FROM shared_writing WHERE author = ? AND entry_id = ?)').run(me, entryId);
    primaryDb.prepare('DELETE FROM shared_writing WHERE author = ? AND entry_id = ?').run(me, entryId);
  })();
}

// Show / hide a text to friends (stage 3 of the social features). Only the
// text is shared; Claude's feedback stays private.
writingRouter.post('/:id/share', (req, res) => {
  const entry = db.prepare('SELECT * FROM writing_entries WHERE id = ?').get(req.params.id);
  if (!entry) return res.status(404).json({ error: 'Entry not found' });
  primaryDb
    .prepare('INSERT OR IGNORE INTO shared_writing (author, entry_id, text, written_at) VALUES (?, ?, ?, ?)')
    .run(req.authUser, entry.id, entry.text, entry.created_at);
  res.json(withSharing(entry, req.authUser));
});

writingRouter.delete('/:id/share', (req, res) => {
  const entry = db.prepare('SELECT * FROM writing_entries WHERE id = ?').get(req.params.id);
  unshare(req.authUser, req.params.id);
  res.json(entry ? withSharing(entry, req.authUser) : { ok: true });
});

writingRouter.post('/', (req, res) => {
  const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
  const language = req.body?.language === 'kz' ? 'kz' : 'en';
  if (!text) return res.status(400).json({ error: 'text is required' });
  if (text.length > 10000) return res.status(400).json({ error: 'text is too long' });
  const { lastInsertRowid } = db.prepare('INSERT INTO writing_entries (language, text) VALUES (?, ?)').run(language, text);
  const entry = db.prepare('SELECT * FROM writing_entries WHERE id = ?').get(lastInsertRowid);
  if (req.body?.share) {
    primaryDb
      .prepare('INSERT OR IGNORE INTO shared_writing (author, entry_id, text, written_at) VALUES (?, ?, ?, ?)')
      .run(req.authUser, entry.id, entry.text, entry.created_at);
  }
  res.json(withSharing(entry, req.authUser));
});

writingRouter.delete('/:id', (req, res) => {
  const info = db.transaction(() => {
    const deleted = db.prepare('DELETE FROM writing_entries WHERE id = ?').run(req.params.id);
    if (deleted.changes) db.prepare("DELETE FROM writing_focus WHERE source_type='writing' AND source_id=?").run(req.params.id);
    return deleted;
  })();
  if (info.changes === 0) return res.status(404).json({ error: 'Entry not found' });
  unshare(req.authUser, req.params.id);
  res.json({ ok: true });
});
