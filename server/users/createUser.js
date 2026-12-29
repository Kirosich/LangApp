// Creates an extra LangApp user (see db/index.js, "Multi-user"). Used by
// scripts/create-user.js and by sign-up through a friend's invite link
// (routes/friends.js).
//
// The new user's DB is a snapshot of the primary DB reduced to the shared
// content listed in CONTENT_TABLES (cards, theory, drills, dialogues,
// reading, media, proficiency texts, usage examples, "Мой план" without
// notes); everything else -- history, settings, social and login tables --
// is emptied, settings get fresh defaults.
import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { primaryDb } from '../db/index.js';
import { hashPassword } from '../middleware/basicAuth.js';

// Allowlist (2026-12-29, after an outside review found the primary user's
// «Мой план» notes in friends' DBs): the new DB is a copy of the primary
// one, but ONLY these tables keep their rows -- shared learning content.
// Every other table is emptied: personal history, settings, and the
// social/login tables that only make sense in the primary DB. A table added
// later is therefore emptied by default unless it's listed here on purpose.
export const CONTENT_TABLES = [
  'cards',
  'card_usage',
  'theory_courses',
  'theory_blocks',
  'theory_items',
  'theory_topics',
  'theory_sections',
  'theory_theme_links',
  'theory_drills',
  'theory_paradigms',
  'theory_category_meta',
  'theory_rules',
  'dialogues',
  'dialogue_lines',
  'dialogue_new_words',
  'reading_texts',
  'reading_new_words',
  'reading_exercises',
  'media_entries',
  'media_vocab_links',
  'media_texts',
  'proficiency_listening_texts',
  'proficiency_minimal_pairs'
];

// Single-row/defaults tables: emptied, then given the same default rows the
// migrations create for a fresh DB (not the primary user's choices).
const DEFAULT_ROWS = [
  `INSERT OR IGNORE INTO user_stats (id) VALUES (1)`,
  `INSERT OR IGNORE INTO fsrs_settings (id) VALUES (1)`,
  `INSERT OR IGNORE INTO intro_settings (language, new_cards_per_day) VALUES ('kz', 8)`,
  `INSERT OR IGNORE INTO intro_settings (language, new_cards_per_day) VALUES ('en', 8)`,
  `INSERT OR IGNORE INTO user_stats_by_language (language) VALUES ('kz'), ('en')`
];

// Personal columns inside content tables, reset to "never touched".
const RESET_COLUMNS = [
  // direction too: the primary user's recall/recognize choices are theirs.
  `UPDATE cards SET status = 'backlog', activated_at = NULL, mastered_at = NULL, direction = 'recognize'`,
  // "Мой план": same courses/blocks/items, none of it started, no notes.
  `UPDATE theory_blocks SET status = 'not_started', logged_minutes = 0`,
  `UPDATE theory_items SET done = 0, notes = NULL`
];

// Strips a fresh copy of the primary DB down to shared content (exported for
// the isolation check in scripts/check-new-user-isolation.js).
export function scrubToContent(userDb) {
  const tables = userDb
    .prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`)
    .all()
    .map((r) => r.name);
  userDb.transaction(() => {
    for (const table of tables) if (!CONTENT_TABLES.includes(table)) userDb.exec(`DELETE FROM "${table}"`);
    for (const sql of DEFAULT_ROWS) userDb.exec(sql);
    for (const sql of RESET_COLUMNS) userDb.exec(sql);
  })();
}

export const USERNAME_RE = /^[a-zA-Z0-9_.-]{2,32}$/;

export function validateNewUser(username, password) {
  if (!username || !USERNAME_RE.test(username)) return 'Логин: 2–32 символа — латинские буквы, цифры, _ . -';
  if (typeof password !== 'string' || password.length < 8) return 'Пароль: не короче 8 символов';
  if (username.toLowerCase() === String(process.env.AUTH_USER || '').toLowerCase()) return 'Этот логин уже занят';
  if (primaryDb.prepare('SELECT 1 FROM auth_users WHERE lower(username) = lower(?)').get(username)) return 'Этот логин уже занят';
  return null;
}

export function createUser(username, password) {
  const problem = validateNewUser(username, password);
  if (problem) throw new Error(problem);

  const dbFile = path.join('users', `${username}.db`);
  const target = path.join(path.dirname(primaryDb.name), dbFile);
  if (fs.existsSync(target)) throw new Error('Этот логин уже занят');
  fs.mkdirSync(path.dirname(target), { recursive: true });

  // Consistent point-in-time copy of the live DB (safe while the app runs).
  primaryDb.prepare('VACUUM INTO ?').run(target);

  const userDb = new Database(target);
  // Off while emptying: rows go table by table, and every table but the
  // content ones is cleared anyway.
  userDb.pragma('foreign_keys = OFF');
  scrubToContent(userDb);
  const { cards } = userDb.prepare('SELECT COUNT(*) AS cards FROM cards').get();
  userDb.exec('VACUUM');
  userDb.close();

  primaryDb.prepare('INSERT INTO auth_users (username, password_hash, db_file) VALUES (?, ?, ?)').run(username, hashPassword(password), dbFile);
  return { dbFile, cards };
}
