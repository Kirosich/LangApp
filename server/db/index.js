import Database from 'better-sqlite3';
import path from 'node:path';
import fs from 'node:fs';
import { AsyncLocalStorage } from 'node:async_hooks';
import { fileURLToPath } from 'node:url';
import { runMigrations } from './migrate.js';
import { ensureNotificationSchema } from '../notifications/schema.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '..', '..', 'data');
const DB_PATH = process.env.DB_PATH || path.join(DATA_DIR, 'app.db');

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

// The original single-user database. Still the one every script, seed and
// the Telegram bot talk to (they run outside any request), and the one the
// primary AUTH_USER/AUTH_PASS login is served from -- unchanged by
// multi-user support.
export const primaryDb = new Database(DB_PATH);
runMigrations(primaryDb);

// Multi-user (2026-10-04): one SQLite file per extra user rather than a
// user_id column on every table -- per-user state (progress, cards.status,
// sessions, XP, ...) is spread across ~20 tables and ~230 queries, and
// this keeps all of them untouched. The registry of extra users lives in
// the primary DB; `db_file` is relative to the primary DB's directory.
// Passwords are scrypt hashes (see middleware/basicAuth.js).
primaryDb.exec(`
  CREATE TABLE IF NOT EXISTS auth_users (
    username TEXT PRIMARY KEY,
    password_hash TEXT NOT NULL,
    db_file TEXT NOT NULL UNIQUE,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )
`);

// Friends (2026-12-23): shared between users, so -- like auth_users -- it
// lives only in the primary DB, keyed by login. The primary user's login
// is AUTH_USER. A friendship is stored once, with user_a < user_b.
// Invites are single-use links (/join/<code>) a user sends to a friend:
// the friend either signs up through it or, already having an account,
// accepts it -- both make the two of them friends.
primaryDb.exec(`
  CREATE TABLE IF NOT EXISTS friendships (
    user_a TEXT NOT NULL,
    user_b TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (user_a, user_b),
    CHECK (user_a < user_b)
  );
  -- Letters shared with friends (stage 3): a copy of a «Письмо дня» text
  -- (the author's own DB keeps the original and Claude's private feedback),
  -- and friends' comments on it.
  CREATE TABLE IF NOT EXISTS shared_writing (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    author TEXT NOT NULL,
    entry_id INTEGER NOT NULL,
    text TEXT NOT NULL,
    written_at TEXT NOT NULL,
    shared_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE (author, entry_id)
  );
  CREATE TABLE IF NOT EXISTS writing_comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    shared_id INTEGER NOT NULL REFERENCES shared_writing(id) ON DELETE CASCADE,
    author TEXT NOT NULL,
    body TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  -- Duels (stage 5): the same 10 questions for both; the answer key stays
  -- here and each side's answers are scored on the server.
  CREATE TABLE IF NOT EXISTS duels (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    challenger TEXT NOT NULL,
    opponent TEXT NOT NULL,
    questions_json TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS duel_results (
    duel_id INTEGER NOT NULL,
    username TEXT NOT NULL,
    answers_json TEXT NOT NULL,
    score INTEGER NOT NULL,
    ms INTEGER NOT NULL,
    finished_at TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (duel_id, username)
  );
  -- Telegram per user (stage 6): each user links their own chat by opening
  -- the bot through a one-time code link. The primary user can also still
  -- be linked through TELEGRAM_CHAT_ID in server/.env.
  CREATE TABLE IF NOT EXISTS telegram_links (
    username TEXT PRIMARY KEY,
    chat_id TEXT NOT NULL UNIQUE,
    linked_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  -- The other direction (the main one): the user writes to the bot, the
  -- bot replies with an app link carrying this token, opening it in
  -- LangApp links that chat to whoever is logged in.
  CREATE TABLE IF NOT EXISTS telegram_chat_tokens (
    token TEXT PRIMARY KEY,
    chat_id TEXT NOT NULL,
    expires_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS telegram_link_codes (
    code TEXT PRIMARY KEY,
    username TEXT NOT NULL,
    expires_at TEXT NOT NULL
  );
  -- Live duel rooms: both play the same question at the same moment;
  -- the server's clock decides which question is open.
  CREATE TABLE IF NOT EXISTS live_rooms (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    host TEXT NOT NULL,
    guest TEXT NOT NULL,
    questions_json TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    start_ms INTEGER
  );
  CREATE TABLE IF NOT EXISTS live_answers (
    room_id INTEGER NOT NULL,
    username TEXT NOT NULL,
    q INTEGER NOT NULL,
    choice INTEGER NOT NULL,
    at_ms INTEGER NOT NULL,
    PRIMARY KEY (room_id, username, q)
  );
  -- The name friends see (the primary login is often just "admin").
  CREATE TABLE IF NOT EXISTS user_profiles (
    username TEXT PRIMARY KEY,
    display_name TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS friend_invites (
    code TEXT PRIMARY KEY,
    inviter TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    expires_at TEXT NOT NULL,
    used_by TEXT,
    used_at TEXT
  );
`);

// In-app inbox: shared storage, access always scoped by authenticated username.
ensureNotificationSchema(primaryDb);

// Preserve the fixed schedule of all historical/in-progress rooms; new rooms
// opt into version 2 explicitly when inserted after this upgrade.
if (!primaryDb.prepare('PRAGMA table_info(live_rooms)').all().some(c=>c.name==='timing_version')) {
  primaryDb.exec('ALTER TABLE live_rooms ADD COLUMN timing_version INTEGER NOT NULL DEFAULT 1');
}

// Room ready-check: the game starts only when both are in and both pressed
// «Готов»; *_seen_ms is the last poll of each side (who's in the room now).
for (const column of ['host_ready', 'guest_ready', 'host_seen_ms', 'guest_seen_ms', 'rematch_id']) {
  const has = primaryDb.prepare('PRAGMA table_info(live_rooms)').all().some((c) => c.name === column);
  if (!has) primaryDb.exec(`ALTER TABLE live_rooms ADD COLUMN ${column} INTEGER`);
}

// Duel outcomes (2026-12-29): one immutable row per player per finished
// duel, live or turn-based -- what profiles count (wins, time, head to
// head). The primary key makes recording a result idempotent: a live room
// is settled by whoever reaches it first (server/duels/live.js), every
// later attempt is ignored. Turn-based duels (switched off 2026-12-25) are
// copied in once from duel_results.
primaryDb.exec(`
  CREATE TABLE IF NOT EXISTS duel_outcomes (
    source TEXT NOT NULL CHECK (source IN ('live', 'turn')),
    source_id INTEGER NOT NULL,
    username TEXT NOT NULL,
    other TEXT NOT NULL,
    points INTEGER NOT NULL,
    correct INTEGER NOT NULL,
    total INTEGER NOT NULL,
    ms INTEGER NOT NULL,
    result TEXT NOT NULL CHECK (result IN ('win', 'loss', 'draw')),
    finished_at TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (source, source_id, username)
  );
  INSERT OR IGNORE INTO duel_outcomes (source, source_id, username, other, points, correct, total, ms, result, finished_at)
    SELECT 'turn', d.id, m.username, t.username, m.score, m.score, 10, m.ms,
           CASE WHEN m.score > t.score OR (m.score = t.score AND m.ms < t.ms) THEN 'win'
                WHEN m.score = t.score AND m.ms = t.ms THEN 'draw' ELSE 'loss' END,
           MAX(m.finished_at, t.finished_at)
    FROM duels d
    JOIN duel_results m ON m.duel_id = d.id
    JOIN duel_results t ON t.duel_id = d.id AND t.username <> m.username;
`);

// Profile look (2026-12-23): avatar, accent colour and a short motto --
// the avatars/colours unlock with real progress (server/config/profileLook.js).
for (const [column, def] of [['avatar', 'TEXT'], ['color', 'TEXT'], ['motto', 'TEXT']]) {
  const has = primaryDb.prepare('PRAGMA table_info(user_profiles)').all().some((c) => c.name === column);
  if (!has) primaryDb.exec(`ALTER TABLE user_profiles ADD COLUMN ${column} ${def}`);
}

const userDbs = new Map();

export function openUserDb(dbFile) {
  if (!userDbs.has(dbFile)) {
    const userDb = new Database(path.join(path.dirname(DB_PATH), dbFile), { fileMustExist: true });
    runMigrations(userDb);
    userDbs.set(dbFile, userDb);
  }
  return userDbs.get(dbFile);
}

const requestDb = new AsyncLocalStorage();

// Runs `fn` (and everything async it kicks off) against `database`
// instead of the primary DB -- basicAuth wraps each /api request in this.
// True when the code runs for the primary user -- outside any request
// (scripts, bot timers) or inside a request served from the primary DB.
// The Telegram bot is the primary user's alone, so its per-event
// notifications check this; an extra user's level-up must not reach it.
export function isPrimaryContext() {
  const current = requestDb.getStore();
  return !current || current === primaryDb;
}

// The DB a given login is served from (primary login -> primary DB).
export function dbForUser(username) {
  if (username === process.env.AUTH_USER) return primaryDb;
  const row = primaryDb.prepare('SELECT db_file FROM auth_users WHERE username = ?').get(username);
  return row ? openUserDb(row.db_file) : null;
}

// Which login the current code runs for (null if unknown).
export function currentUsername() {
  const current = requestDb.getStore();
  if (!current || current === primaryDb) return process.env.AUTH_USER || null;
  for (const [dbFile, opened] of userDbs) {
    if (opened === current) return primaryDb.prepare('SELECT username FROM auth_users WHERE db_file = ?').get(dbFile)?.username ?? null;
  }
  return null;
}

export function runWithDb(database, fn) {
  return requestDb.run(database, fn);
}

// Every module keeps importing `db` exactly as before; this forwards each
// call to the current request's user DB, or to the primary DB outside a
// request (scripts, seeds, Telegram bot timers).
export const db = new Proxy(primaryDb, {
  get(_target, prop) {
    const current = requestDb.getStore() || primaryDb;
    const value = current[prop];
    return typeof value === 'function' ? value.bind(current) : value;
  },
});
