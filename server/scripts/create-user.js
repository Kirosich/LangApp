// Creates an extra LangApp user (see db/index.js, "Multi-user"):
//   docker exec -it langapp-app-1 node scripts/create-user.js <username> [password]
// Without a password, a random one is generated and printed once.
//
// The new user's DB is a snapshot of the primary DB with every piece of
// shared content (cards, theory, drills, dialogues, reading, media,
// proficiency texts, and the "Мой план" courses/blocks/items) kept, and
// all personal state reset: every card goes back to the backlog with no
// SRS history, and sessions/XP/badges/streak/read-progress/exam history
// are emptied. Per-user settings (intro quota, FSRS retention) keep their
// current values as sensible defaults.
import Database from 'better-sqlite3';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { primaryDb } from '../db/index.js';
import { hashPassword } from '../middleware/basicAuth.js';

// Tables holding nothing but one person's history -- emptied outright.
const PERSONAL_TABLES = [
  'progress',
  'review_log',
  'leech_drill_state',
  'daily_intro_log',
  'study_sessions',
  'xp_events',
  'badges',
  'theory_progress',
  'dialogue_progress',
  'reading_progress',
  'level_exam_attempts',
  'media_exam_results',
  'proficiency_test_sections',
  'proficiency_tests',
  // Added 2026-12 -- placement test answers, vocabulary-counter history,
  // real-life challenges in progress/done.
  'placement_results',
  'vocab_snapshots',
  'life_challenge_started',
  'life_challenge_completions',
  'app_progress',
  'writing_entries',
  // Login registry only ever lives in the primary DB.
  'auth_users',
];

function main() {
  const [username, givenPassword] = process.argv.slice(2);
  if (!username || !/^[a-zA-Z0-9_.-]{2,32}$/.test(username)) {
    throw new Error('Usage: node scripts/create-user.js <username> [password] (username: 2-32 of a-z A-Z 0-9 _ . -)');
  }
  if (username === process.env.AUTH_USER) {
    throw new Error(`"${username}" is the primary login already`);
  }
  if (primaryDb.prepare('SELECT 1 FROM auth_users WHERE username = ?').get(username)) {
    throw new Error(`User "${username}" already exists`);
  }

  const dbFile = path.join('users', `${username}.db`);
  const primaryDir = path.dirname(primaryDb.name);
  const target = path.join(primaryDir, dbFile);
  if (fs.existsSync(target)) throw new Error(`${target} already exists`);
  fs.mkdirSync(path.dirname(target), { recursive: true });

  // Consistent point-in-time copy of the live DB (safe while the app runs).
  primaryDb.prepare('VACUUM INTO ?').run(target);

  const userDb = new Database(target);
  userDb.pragma('foreign_keys = ON');
  userDb.transaction(() => {
    for (const table of PERSONAL_TABLES) userDb.exec(`DELETE FROM ${table}`);
    userDb.exec(`UPDATE cards SET status = 'backlog', activated_at = NULL, mastered_at = NULL`);
    userDb.exec(`UPDATE user_stats SET total_xp = 0, current_level = 1, longest_streak = 0, best_day_cards = 0, best_session_minutes = 0`);
    userDb.exec(`UPDATE user_stats_by_language SET total_xp = 0, current_level = 1, longest_streak = 0, best_day_cards = 0, best_session_minutes = 0`);
    // "Мой план": same courses/blocks/items, but none of it started yet.
    userDb.exec(`UPDATE theory_blocks SET status = 'not_started', logged_minutes = 0`);
    userDb.exec(`UPDATE theory_items SET done = 0`);
  })();
  const { cards } = userDb.prepare('SELECT COUNT(*) AS cards FROM cards').get();
  userDb.exec('VACUUM');
  userDb.close();

  const password = givenPassword || crypto.randomBytes(9).toString('base64url');
  primaryDb
    .prepare('INSERT INTO auth_users (username, password_hash, db_file) VALUES (?, ?, ?)')
    .run(username, hashPassword(password), dbFile);

  console.log(`Created user "${username}" -> data/${dbFile} (${cards} cards, all in backlog).`);
  if (!givenPassword) console.log(`Password (shown once): ${password}`);
}

try {
  main();
} catch (err) {
  console.error('create-user FAILED:', err.message);
  process.exit(1);
}
