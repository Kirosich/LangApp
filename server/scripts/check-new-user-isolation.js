// Dry run of what a new user gets (server/users/createUser.js), without
// creating anyone: copies the primary DB to a temp file, scrubs it the same
// way, and fails loudly if anything personal or social survived.
//   docker exec langapp-app-1 node scripts/check-new-user-isolation.js
import Database from 'better-sqlite3';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { primaryDb } from '../db/index.js';
import { CONTENT_TABLES, scrubToContent } from '../users/createUser.js';

const DEFAULTS_ALLOWED = { user_stats: 1, fsrs_settings: 1, intro_settings: 2, user_stats_by_language: 2 };

const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'langapp-iso-')), 'new-user.db');
primaryDb.prepare('VACUUM INTO ?').run(tmp);
const d = new Database(tmp);
d.pragma('foreign_keys = OFF');
scrubToContent(d);

const problems = [];
const tables = d.prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`).all().map((r) => r.name);
for (const t of tables) {
  if (CONTENT_TABLES.includes(t)) continue;
  const n = d.prepare(`SELECT COUNT(*) AS n FROM "${t}"`).get().n;
  if (n > (DEFAULTS_ALLOWED[t] ?? 0)) problems.push(`${t}: ${n} rows`);
}
const check = (label, sql) => {
  const n = d.prepare(sql).get().n;
  if (n > 0) problems.push(`${label}: ${n}`);
};
check('cards not on the backlog', `SELECT COUNT(*) AS n FROM cards WHERE status <> 'backlog' OR activated_at IS NOT NULL OR mastered_at IS NOT NULL OR direction <> 'recognize'`);
check('plan notes', `SELECT COUNT(*) AS n FROM theory_items WHERE notes IS NOT NULL OR done <> 0`);
check('plan blocks started', `SELECT COUNT(*) AS n FROM theory_blocks WHERE status <> 'not_started' OR logged_minutes <> 0`);
check('non-default settings', `SELECT COUNT(*) AS n FROM intro_settings WHERE new_cards_per_day <> 8 OR enabled <> 1`);
check('non-default retention', `SELECT COUNT(*) AS n FROM fsrs_settings WHERE request_retention <> 0.9`);

const kept = CONTENT_TABLES.filter((t) => tables.includes(t)).map((t) => `${t}=${d.prepare(`SELECT COUNT(*) AS n FROM "${t}"`).get().n}`);
d.close();
fs.rmSync(path.dirname(tmp), { recursive: true, force: true });

console.log('content kept:', kept.join(' '));
if (problems.length) {
  console.error('LEAKS:\n  ' + problems.join('\n  '));
  process.exit(1);
}
console.log('OK: nothing personal or social in a new user DB');
