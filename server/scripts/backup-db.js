import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = process.env.DB_PATH || path.resolve(__dirname, '..', '..', 'data', 'app.db');
const BACKUP_DIR = process.env.BACKUP_DIR || '/app/backups';
const KEEP_LAST = 14;

function todayStamp() {
  return new Date().toISOString().slice(0, 10);
}

// Backs up one DB file to <prefix>-YYYY-MM-DD.db and keeps the newest
// KEEP_LAST copies with that prefix.
async function backupOne(dbPath, prefix) {
  const target = path.join(BACKUP_DIR, `${prefix}-${todayStamp()}.db`);
  if (fs.existsSync(target)) fs.unlinkSync(target);

  const source = new Database(dbPath, { readonly: true });
  await source.backup(target);
  source.close();

  // Verify the backup is actually readable before trusting it.
  const check = new Database(target, { readonly: true });
  const { count } = check.prepare('SELECT COUNT(*) AS count FROM cards').get();
  check.close();
  if (!Number.isInteger(count)) {
    throw new Error(`Backup verification failed for ${prefix}: could not read cards count`);
  }

  const pattern = new RegExp(`^${prefix}-\\d{4}-\\d{2}-\\d{2}\\.db$`);
  const files = fs
    .readdirSync(BACKUP_DIR)
    .filter((f) => pattern.test(f))
    .sort()
    .reverse();
  const stale = files.slice(KEEP_LAST);
  for (const f of stale) {
    fs.unlinkSync(path.join(BACKUP_DIR, f));
  }

  console.log(`Backup OK: ${target} (${count} cards). Kept ${files.length - stale.length}, removed ${stale.length} old backups.`);
}

// Extra users' DB files (multi-user, see db/index.js), listed in the
// primary DB's auth_users -- absent on DBs that predate multi-user.
function extraUserDbs() {
  const primary = new Database(DB_PATH, { readonly: true });
  try {
    const hasTable = primary.prepare(`SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'auth_users'`).get();
    return hasTable ? primary.prepare('SELECT username, db_file FROM auth_users ORDER BY username').all() : [];
  } finally {
    primary.close();
  }
}

async function main() {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });

  await backupOne(DB_PATH, 'app');
  for (const { username, db_file: dbFile } of extraUserDbs()) {
    await backupOne(path.join(path.dirname(DB_PATH), dbFile), `user-${username}`);
  }
}

main().catch((err) => {
  console.error('Backup FAILED:', err.message);
  process.exit(1);
});
