// Shared inbox. Additive, atomic and safe to run at every startup. Legacy
// seen_at meant delivered; preserve it and treat already-delivered legacy
// entries as read once, so an upgrade doesn't flood users with old alerts.
export function ensureNotificationSchema(db) {
  db.transaction(()=>{
    db.exec(`CREATE TABLE IF NOT EXISTS app_notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT NOT NULL, text TEXT NOT NULL,
      path TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')), seen_at TEXT,
      kind TEXT NOT NULL DEFAULT 'general', read_at TEXT
    )`);
    const columns = new Set(db.prepare('PRAGMA table_info(app_notifications)').all().map(c=>c.name));
    if (!columns.has('kind')) {
      db.exec("ALTER TABLE app_notifications ADD COLUMN kind TEXT NOT NULL DEFAULT 'general'");
      db.exec(`UPDATE app_notifications SET kind=CASE
        WHEN path LIKE '/room/%' OR path LIKE '/duel/%' THEN 'duel'
        WHEN path='/friends' THEN 'friend' WHEN path='/writing' THEN 'comment' ELSE 'general' END`);
    }
    if (!columns.has('read_at')) {
      db.exec('ALTER TABLE app_notifications ADD COLUMN read_at TEXT');
      db.exec('UPDATE app_notifications SET read_at=seen_at WHERE seen_at IS NOT NULL');
    }
    db.exec(`CREATE INDEX IF NOT EXISTS idx_app_notifications_user ON app_notifications(username,seen_at);
      CREATE INDEX IF NOT EXISTS idx_app_notifications_inbox ON app_notifications(username,read_at,id);`);
  })();
}
