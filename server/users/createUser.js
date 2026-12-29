// Creates an extra LangApp user (see db/index.js, "Multi-user"). Used by
// scripts/create-user.js and by sign-up through a friend's invite link
// (routes/friends.js).
//
// The new user's DB is a snapshot of the primary DB with every piece of
// shared content (cards, theory, drills, dialogues, reading, media,
// proficiency texts, usage examples, "Мой план") kept, and all personal
// state reset: every card goes back to the backlog with no SRS history,
// and sessions/XP/badges/streak/read-progress/exam history are emptied.
import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { primaryDb } from '../db/index.js';
import { hashPassword } from '../middleware/basicAuth.js';

// Tables holding nothing but one person's history -- emptied outright.
export const PERSONAL_TABLES = [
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
  // real-life challenges in progress/done, app progress, daily writing.
  'placement_results',
  'vocab_snapshots',
  'life_challenge_started',
  'life_challenge_completions',
  'app_progress',
  'writing_entries',
  'vocab_goals',
  // Login registry only ever lives in the primary DB.
  'auth_users',
];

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
  userDb.pragma('foreign_keys = ON');
  userDb.transaction(() => {
    for (const table of PERSONAL_TABLES) userDb.exec(`DELETE FROM ${table}`);
    // direction too: the primary user's recall/recognize choices are theirs.
    userDb.exec(`UPDATE cards SET status = 'backlog', activated_at = NULL, mastered_at = NULL, direction = 'recognize'`);
    userDb.exec(`UPDATE user_stats SET total_xp = 0, current_level = 1, longest_streak = 0, best_day_cards = 0, best_session_minutes = 0`);
    userDb.exec(`UPDATE user_stats_by_language SET total_xp = 0, current_level = 1, longest_streak = 0, best_day_cards = 0, best_session_minutes = 0`);
    // "Мой план": same courses/blocks/items, but none of it started yet.
    userDb.exec(`UPDATE theory_blocks SET status = 'not_started', logged_minutes = 0`);
    userDb.exec(`UPDATE theory_items SET done = 0`);
  })();
  const { cards } = userDb.prepare('SELECT COUNT(*) AS cards FROM cards').get();
  userDb.exec('VACUUM');
  userDb.close();

  primaryDb.prepare('INSERT INTO auth_users (username, password_hash, db_file) VALUES (?, ?, ?)').run(username, hashPassword(password), dbFile);
  return { dbFile, cards };
}
