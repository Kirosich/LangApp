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

function load(app, doc) {
  return db.prepare('SELECT data_json, rev, updated_at FROM app_progress WHERE app = ? AND doc = ?').get(app, doc);
}

appProgressRouter.get('/:app/progress/:doc', (req, res) => {
  if (!validate(req, res)) return;
  const row = load(req.params.app, req.params.doc);
  if (!row) return res.status(404).json({ error: 'No progress yet', rev: 0 });
  res.json({ data: JSON.parse(row.data_json), rev: row.rev, updated_at: row.updated_at });
});

// Optimistic concurrency: the body carries `rev`, the revision the page last
// read. If another device has written since, nothing is saved and the 409
// returns the current document so the page can merge and retry -- otherwise
// an old tab left open on a phone would overwrite progress made on a laptop
// with its stale copy. A body without `rev` (older page) still overwrites.
appProgressRouter.put('/:app/progress/:doc', (req, res) => {
  if (!validate(req, res)) return;
  const { data, rev } = req.body || {};
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return res.status(400).json({ error: 'data must be an object' });
  }
  const { app, doc } = req.params;
  const result = db.transaction(() => {
    const row = load(app, doc);
    const current = row ? row.rev : 0;
    if (Number.isInteger(rev) && rev !== current) {
      return { conflict: true, data: row ? JSON.parse(row.data_json) : null, rev: current };
    }
    db.prepare(
      `INSERT INTO app_progress (app, doc, data_json, rev) VALUES (?, ?, ?, ?)
       ON CONFLICT(app, doc) DO UPDATE SET data_json = excluded.data_json, rev = excluded.rev, updated_at = datetime('now')`
    ).run(app, doc, JSON.stringify(data), current + 1);
    return { rev: current + 1 };
  })();
  if (result.conflict) return res.status(409).json({ error: 'Changed elsewhere', data: result.data, rev: result.rev });
  res.json({ ok: true, rev: result.rev });
});
