import { Router } from 'express';
import { primaryDb } from '../db/index.js';

// In-app notifications (2026-12-23): the site polls this every few seconds
// and shows new ones as a pop-up. Shown once -- marked seen as soon as
// they're handed out; anything older than 30 days is pruned.
export const notificationsRouter = Router();

notificationsRouter.get('/', (req, res) => {
  const me = req.authUser;
  const rows = primaryDb
    .prepare(`SELECT id, text, path, created_at FROM app_notifications WHERE username = ? AND seen_at IS NULL ORDER BY id LIMIT 10`)
    .all(me);
  if (rows.length) {
    primaryDb.prepare(`UPDATE app_notifications SET seen_at = datetime('now') WHERE username = ? AND id <= ? AND seen_at IS NULL`).run(me, rows.at(-1).id);
  }
  primaryDb.prepare(`DELETE FROM app_notifications WHERE created_at < datetime('now', '-30 days')`).run();
  res.json(rows);
});
