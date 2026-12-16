import { Router } from 'express';
import { db } from '../db/index.js';

export const appProgressRouter = Router();

// Server-side progress for the static learning apps served from apps/
// (2026-12-16): each page keeps its state in one JSON document per user,
// so progress follows the LangApp login across devices instead of living
// only in one browser's localStorage. Behind the same Basic Auth as the
// rest of /api, and stored in the requesting user's own DB.
const APPS = new Set(['guitarism']);
const DOC_RE = /^[a-z0-9_-]{1,64}$/;

function validate(req, res) {
  const { app, doc } = req.params;
  if (!APPS.has(app) || !DOC_RE.test(doc)) {
    res.status(404).json({ error: 'Unknown app or document' });
    return false;
  }
  return true;
}

appProgressRouter.get('/:app/progress/:doc', (req, res) => {
  if (!validate(req, res)) return;
  const row = db.prepare('SELECT data_json, updated_at FROM app_progress WHERE app = ? AND doc = ?').get(req.params.app, req.params.doc);
  if (!row) return res.status(404).json({ error: 'No progress yet' });
  res.json({ data: JSON.parse(row.data_json), updated_at: row.updated_at });
});

appProgressRouter.put('/:app/progress/:doc', (req, res) => {
  if (!validate(req, res)) return;
  const data = req.body?.data;
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return res.status(400).json({ error: 'data must be an object' });
  }
  db.prepare(
    `INSERT INTO app_progress (app, doc, data_json) VALUES (?, ?, ?)
     ON CONFLICT(app, doc) DO UPDATE SET data_json = excluded.data_json, updated_at = datetime('now')`
  ).run(req.params.app, req.params.doc, JSON.stringify(data));
  res.json({ ok: true });
});
