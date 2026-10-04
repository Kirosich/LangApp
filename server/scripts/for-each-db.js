// Runs a content script once per database -- the primary app.db first,
// then every extra user's DB from auth_users (multi-user, see db/index.js):
//   docker exec langapp-app-1 node scripts/for-each-db.js seed-vocab-kz-growth.js
//
// Use it for content seeds (cards/theory/drills/dialogues/reading/...),
// which are idempotent and dedup by language+term/slug, so every user
// ends up with the same content. Do NOT use it for scripts that change
// one person's learning state (promote-*, rebalance-*, migrate-*): those
// were written against the primary user's progress and stay primary-only.
//
// Each run is a separate child process with DB_PATH pointed at that DB,
// so the scripts themselves need no changes. Stops at the first failure.
import Database from 'better-sqlite3';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SERVER_DIR = path.resolve(__dirname, '..');
const DB_PATH = process.env.DB_PATH || path.resolve(SERVER_DIR, '..', 'data', 'app.db');

const [script, ...args] = process.argv.slice(2);
if (!script) {
  console.error('Usage: node scripts/for-each-db.js <script.js> [args...]');
  process.exit(1);
}

const primary = new Database(DB_PATH, { readonly: true });
const hasUsers = primary.prepare(`SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'auth_users'`).get();
const users = hasUsers ? primary.prepare('SELECT username, db_file FROM auth_users ORDER BY username').all() : [];
primary.close();

const targets = [
  { label: 'primary (app.db)', dbPath: DB_PATH },
  ...users.map((u) => ({ label: `user ${u.username}`, dbPath: path.join(path.dirname(DB_PATH), u.db_file) })),
];

for (const { label, dbPath } of targets) {
  console.log(`\n=== ${script} -> ${label} ===`);
  const result = spawnSync(process.execPath, [script, ...args], {
    cwd: SERVER_DIR,
    stdio: 'inherit',
    env: { ...process.env, DB_PATH: dbPath },
  });
  if (result.status !== 0) {
    console.error(`\n${script} FAILED for ${label} (exit ${result.status}) -- remaining DBs not touched.`);
    process.exit(result.status || 1);
  }
}
console.log(`\nDone: ${script} ran on ${targets.length} DB(s).`);
