import { Router } from 'express';
import crypto from 'node:crypto';
import { primaryDb, dbForUser } from '../db/index.js';
import { notifyUser } from '../telegram/bot.js';
import { mondayOf } from './gamification.js';
import { createUser, validateNewUser } from '../users/createUser.js';
import { LEARNED_CONDITION_SQL } from '../db/learned.js';
import { calculateLevel, xpThresholdForLevel } from '../xp/calculate.js';
import { levelName } from '../xp/levelNames.js';
import { BADGE_DEFINITIONS } from '../gamification/badgeDefinitions.js';
import { COLORS, AVATARS, needLabel, isUnlocked } from '../config/profileLook.js';

// Friends (2026-12-23). Shared state, so every query here goes to the
// primary DB explicitly (primaryDb), never through the per-request `db`.
// See db/index.js for the tables.

const INVITE_DAYS = 14;
const MAX_OPEN_INVITES = 5;

function pair(a, b) {
  return a < b ? [a, b] : [b, a];
}

function makeFriends(a, b) {
  if (a === b) return;
  const [x, y] = pair(a, b);
  primaryDb.prepare('INSERT OR IGNORE INTO friendships (user_a, user_b) VALUES (?, ?)').run(x, y);
}

export function friendsOf(username) {
  return primaryDb
    .prepare('SELECT CASE WHEN user_a = ? THEN user_b ELSE user_a END AS u FROM friendships WHERE user_a = ? OR user_b = ?')
    .all(username, username, username)
    .map((r) => r.u);
}

export function displayName(username) {
  return primaryDb.prepare('SELECT display_name FROM user_profiles WHERE username = ?').get(username)?.display_name || username;
}

function lookOf(username) {
  const r = primaryDb.prepare('SELECT avatar, color, motto FROM user_profiles WHERE username = ?').get(username);
  return { avatar: r?.avatar || null, color: r?.color || 'indigo', motto: r?.motto || '' };
}

// Finished duels only (both sides played). Equal score -> faster wins.
function duelOutcomes(username) {
  return primaryDb
    .prepare(
      `SELECT d.id, CASE WHEN d.challenger = ? THEN d.opponent ELSE d.challenger END AS other,
              m.score AS my_score, m.ms AS my_ms, t.score AS their_score, t.ms AS their_ms
       FROM duels d
       JOIN duel_results m ON m.duel_id = d.id AND m.username = ?
       JOIN duel_results t ON t.duel_id = d.id AND t.username <> ?
       WHERE d.challenger = ? OR d.opponent = ?`
    )
    .all(username, username, username, username, username)
    .map((r) => ({
      other: r.other,
      result:
        r.my_score > r.their_score || (r.my_score === r.their_score && r.my_ms < r.their_ms)
          ? 'win'
          : r.my_score === r.their_score && r.my_ms === r.their_ms
            ? 'draw'
            : 'loss',
    }));
}

// Read-only numbers from someone's own DB (no snapshot writes into a
// friend's base just because their profile was opened).
function progressOf(username) {
  const d = dbForUser(username);
  if (!d) return null;
  const xp = d.prepare('SELECT total_xp FROM user_stats WHERE id = 1').get()?.total_xp ?? 0;
  const level = calculateLevel(xp);
  const byLevel = d
    .prepare(
      `SELECT c.level, SUM(CASE WHEN ${LEARNED_CONDITION_SQL} THEN 1 ELSE 0 END) AS known
       FROM cards c LEFT JOIN progress p ON p.card_id = c.id
       WHERE c.language = 'en' GROUP BY c.level`
    )
    .all();
  const words = byLevel.reduce((s, r) => s + (r.known || 0), 0);
  const exams = d
    .prepare(`SELECT DISTINCT level FROM level_exam_attempts WHERE language = 'en' AND passed = 1 ORDER BY level`)
    .all()
    .map((r) => r.level);
  const codes = new Set(d.prepare('SELECT DISTINCT code FROM badges').all().map((r) => r.code));
  const outcomes = duelOutcomes(username);
  return {
    xp,
    level,
    level_name: levelName(level).ru,
    level_from: xpThresholdForLevel(level),
    level_to: xpThresholdForLevel(level + 1),
    words,
    words_by_level: ['A1', 'A2', 'B1', 'B2', 'C1'].map((l) => ({ level: l, known: byLevel.find((r) => r.level === l)?.known || 0 })),
    exams,
    badges: BADGE_DEFINITIONS.filter((b) => codes.has(b.code)).map(({ code, icon, title }) => ({ code, icon, title })),
    ...duelTimes(username),
    duelWins: outcomes.filter((o) => o.result === 'win').length,
    duelsPlayed: outcomes.length,
    letters: d.prepare('SELECT COUNT(*) AS n FROM writing_entries').get().n,
  };
}

// Time is part of a duel's result (ties go to the faster run), so it's
// shown too: average run and the fastest 10/10.
function duelTimes(username) {
  const r = primaryDb
    .prepare(
      `SELECT AVG(ms) AS avg_ms, MIN(CASE WHEN score = 10 THEN ms END) AS best_perfect_ms, COUNT(*) AS runs
       FROM duel_results WHERE username = ?`
    )
    .get(username);
  return { duelAvgMs: r.runs ? Math.round(r.avg_ms) : null, duelBestPerfectMs: r.best_perfect_ms ?? null };
}

// Known English words as a set of lowercased terms -- each user has their
// own copy of the cards, so words are matched by term, not by card id.
function knownTerms(username) {
  const d = dbForUser(username);
  if (!d) return new Set();
  return new Set(
    d
      .prepare(`SELECT lower(trim(c.term)) AS t FROM cards c LEFT JOIN progress p ON p.card_id = c.id WHERE c.language = 'en' AND ${LEARNED_CONDITION_SQL}`)
      .all()
      .map((r) => r.t)
  );
}

// «Алина знает 37% твоего словаря»: the share of my known words they know
// too, and the other way round.
function vocabOverlap(me, other) {
  const mine = knownTerms(me);
  const theirs = knownTerms(other);
  let common = 0;
  for (const t of mine) if (theirs.has(t)) common += 1;
  const pct = (n, of) => (of ? Math.round((n / of) * 100) : null);
  return { common, they_know_mine_pct: pct(common, mine.size), i_know_theirs_pct: pct(common, theirs.size), only_theirs: theirs.size - common };
}

function lookOptions(stats) {
  const mark = (item) => ({ ...item, unlocked: isUnlocked(item.need, stats), need: needLabel(item.need) });
  return { colors: COLORS.map(mark), avatars: AVATARS.map(mark) };
}

function openInvite(code) {
  return primaryDb
    .prepare(`SELECT * FROM friend_invites WHERE code = ? AND used_by IS NULL AND expires_at > datetime('now')`)
    .get(code);
}

// ---------- logged in: /api/friends ----------
export const friendsRouter = Router();

friendsRouter.get('/', (req, res) => {
  const me = req.authUser;
  const friends = primaryDb
    .prepare(
      `SELECT CASE WHEN user_a = ? THEN user_b ELSE user_a END AS username, created_at AS since
       FROM friendships WHERE user_a = ? OR user_b = ? ORDER BY created_at`
    )
    .all(me, me, me)
    .map((f) => ({ ...f, name: displayName(f.username), ...lookOf(f.username) }));
  const invites = primaryDb
    .prepare(`SELECT code, created_at, expires_at FROM friend_invites WHERE inviter = ? AND used_by IS NULL AND expires_at > datetime('now') ORDER BY created_at DESC`)
    .all(me);
  res.json({ me, name: displayName(me), ...lookOf(me), friends, invites });
});

// Name, avatar, colour, motto -- each only when sent. An empty name falls
// back to the login (stored as the login, since display_name is NOT NULL).
friendsRouter.put('/me', (req, res) => {
  const me = req.authUser;
  const body = req.body || {};
  const cur = primaryDb.prepare('SELECT * FROM user_profiles WHERE username = ?').get(me);
  const next = { display_name: cur?.display_name || me, avatar: cur?.avatar ?? null, color: cur?.color ?? null, motto: cur?.motto ?? null };
  if ('name' in body) next.display_name = String(body.name || '').trim().slice(0, 40) || me;
  if ('motto' in body) next.motto = String(body.motto || '').trim().slice(0, 80) || null;
  if ('avatar' in body || 'color' in body) {
    const stats = progressOf(me);
    if ('avatar' in body) {
      const item = body.avatar ? AVATARS.find((a) => a.emoji === body.avatar) : null;
      if (body.avatar && (!item || !isUnlocked(item.need, stats))) return res.status(400).json({ error: 'Этот аватар ещё не открыт' });
      next.avatar = item?.emoji ?? null;
    }
    if ('color' in body) {
      const item = COLORS.find((c) => c.key === body.color);
      if (!item || !isUnlocked(item.need, stats)) return res.status(400).json({ error: 'Этот цвет ещё не открыт' });
      next.color = item.key;
    }
  }
  primaryDb
    .prepare(
      `INSERT INTO user_profiles (username, display_name, avatar, color, motto) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(username) DO UPDATE SET display_name = excluded.display_name, avatar = excluded.avatar, color = excluded.color, motto = excluded.motto`
    )
    .run(me, next.display_name, next.avatar, next.color, next.motto);
  res.json({ name: displayName(me), ...lookOf(me) });
});

// A profile: your own (username "me") or a friend's -- nobody else's.
friendsRouter.get('/profile/:username', (req, res) => {
  const me = req.authUser;
  const who = req.params.username === 'me' ? me : req.params.username;
  const isMe = who === me;
  if (!isMe && !friendsOf(me).includes(who)) return res.status(404).json({ error: 'Профиль виден только друзьям' });
  const stats = progressOf(who);
  if (!stats) return res.status(404).json({ error: 'Пользователь не найден' });
  const monday = mondayOf(new Date().toISOString().slice(0, 10));
  const out = { username: who, is_me: isMe, name: displayName(who), ...lookOf(who), stats, week: weekStats(who, monday) };
  if (isMe) {
    out.look = lookOptions(stats);
  } else {
    const [x, y] = pair(me, who);
    out.friends_since = primaryDb.prepare('SELECT created_at FROM friendships WHERE user_a = ? AND user_b = ?').get(x, y)?.created_at;
    const h2h = duelOutcomes(me).filter((o) => o.other === who);
    out.overlap = vocabOverlap(me, who);
    out.h2h = { wins: h2h.filter((o) => o.result === 'win').length, losses: h2h.filter((o) => o.result === 'loss').length, draws: h2h.filter((o) => o.result === 'draw').length };
  }
  res.json(out);
});

friendsRouter.post('/invites', (req, res) => {
  const me = req.authUser;
  const open = primaryDb
    .prepare(`SELECT COUNT(*) AS c FROM friend_invites WHERE inviter = ? AND used_by IS NULL AND expires_at > datetime('now')`)
    .get(me).c;
  if (open >= MAX_OPEN_INVITES) return res.status(400).json({ error: `Уже есть ${MAX_OPEN_INVITES} неиспользованных приглашений` });
  const code = crypto.randomBytes(12).toString('base64url');
  primaryDb
    .prepare(`INSERT INTO friend_invites (code, inviter, expires_at) VALUES (?, ?, datetime('now', '+${INVITE_DAYS} days'))`)
    .run(code, me);
  res.json({ code, expires_in_days: INVITE_DAYS });
});

friendsRouter.delete('/invites/:code', (req, res) => {
  primaryDb.prepare('DELETE FROM friend_invites WHERE code = ? AND inviter = ? AND used_by IS NULL').run(req.params.code, req.authUser);
  res.json({ ok: true });
});

// Someone who already has an account opens a friend's link.
friendsRouter.post('/accept/:code', (req, res) => {
  const me = req.authUser;
  const invite = openInvite(req.params.code);
  if (!invite) return res.status(404).json({ error: 'Приглашение не найдено или уже использовано' });
  if (invite.inviter === me) return res.status(400).json({ error: 'Это твоё собственное приглашение' });
  primaryDb.transaction(() => {
    makeFriends(me, invite.inviter);
    primaryDb.prepare(`UPDATE friend_invites SET used_by = ?, used_at = datetime('now') WHERE code = ?`).run(me, invite.code);
  })();
  notifyUser(invite.inviter, `🎉 ${displayName(me)} принял(а) твоё приглашение — теперь вы друзья в LangApp`, '/friends');
  res.json({ ok: true, friend: displayName(invite.inviter) });
});

friendsRouter.delete('/:username', (req, res) => {
  const [x, y] = pair(req.authUser, req.params.username);
  primaryDb.prepare('DELETE FROM friendships WHERE user_a = ? AND user_b = ?').run(x, y);
  res.json({ ok: true });
});

// ---------- letters shared with friends (stage 3) ----------
export function commentsFor(sharedId) {
  return primaryDb
    .prepare('SELECT id, author, body, created_at FROM writing_comments WHERE shared_id = ? ORDER BY created_at, id')
    .all(sharedId)
    .map((c) => ({ ...c, name: displayName(c.author) }));
}

// Friends' shared letters, newest first, with comments.
friendsRouter.get('/feed', (req, res) => {
  const friends = friendsOf(req.authUser);
  if (friends.length === 0) return res.json([]);
  const rows = primaryDb
    .prepare(`SELECT id, author, text, written_at, shared_at FROM shared_writing WHERE author IN (${friends.map(() => '?').join(',')}) ORDER BY written_at DESC, id DESC LIMIT 30`)
    .all(...friends);
  res.json(rows.map((r) => ({ ...r, name: displayName(r.author), comments: commentsFor(r.id) })));
});

// Comment on a friend's letter (or reply under your own).
friendsRouter.post('/feed/:id/comments', (req, res) => {
  const shared = primaryDb.prepare('SELECT author FROM shared_writing WHERE id = ?').get(req.params.id);
  if (!shared) return res.status(404).json({ error: 'Письмо не найдено' });
  if (shared.author !== req.authUser && !friendsOf(req.authUser).includes(shared.author)) {
    return res.status(403).json({ error: 'Комментировать можно письма друзей' });
  }
  const body = String(req.body?.body || '').trim();
  if (!body) return res.status(400).json({ error: 'Пустой комментарий' });
  if (body.length > 2000) return res.status(400).json({ error: 'Слишком длинный комментарий' });
  primaryDb.prepare('INSERT INTO writing_comments (shared_id, author, body) VALUES (?, ?, ?)').run(req.params.id, req.authUser, body);
  if (shared.author !== req.authUser) {
    notifyUser(shared.author, `💬 ${displayName(req.authUser)} прокомментировал(а) твоё письмо:\n«${body.slice(0, 200)}»`, '/writing');
  }
  res.json(commentsFor(req.params.id));
});

friendsRouter.delete('/comments/:id', (req, res) => {
  primaryDb.prepare('DELETE FROM writing_comments WHERE id = ? AND author = ?').run(req.params.id, req.authUser);
  res.json({ ok: true });
});

// ---------- the week, together (stage 4) ----------
// Each person's numbers come from their own DB. Only real work counts --
// no streaks or minutes, and no words "learned" by the placement test
// (a new friend would get hundreds at once): reviews done, new words taken
// into study, how often they recall a word unprompted (RU -> EN reviews),
// letters written, days they studied. Week = Monday..today, UTC dates as
// in quests.js.
const GOAL_REVIEWS_EACH = 100;
const GOAL_LETTERS_EACH = 3;

function weekStats(username, monday) {
  const d = dbForUser(username);
  if (!d) return null;
  const one = (sql, ...a) => d.prepare(sql).get(...a);
  const reviews = one(
    `SELECT COUNT(*) AS n, SUM(CASE WHEN c.direction = 'recall' THEN 1 ELSE 0 END) AS recall,
            SUM(CASE WHEN c.direction = 'recall' AND r.rating > 1 THEN 1 ELSE 0 END) AS recall_ok
     FROM review_log r JOIN cards c ON c.id = r.card_id
     WHERE c.language = 'en' AND date(r.reviewed_at) >= ?`,
    monday
  );
  return {
    username,
    name: displayName(username),
    ...lookOf(username),
    reviews: reviews.n,
    recall_pct: reviews.recall >= 10 ? Math.round((reviews.recall_ok / reviews.recall) * 100) : null,
    new_words: one(`SELECT COUNT(*) AS n FROM cards WHERE language = 'en' AND date(activated_at) >= ?`, monday).n,
    letters: one(`SELECT COUNT(*) AS n FROM writing_entries WHERE date(created_at) >= ?`, monday).n,
    days: one(`SELECT COUNT(DISTINCT date(started_at)) AS n FROM study_sessions WHERE ended_at IS NOT NULL AND date(started_at) >= ?`, monday).n,
  };
}

friendsRouter.get('/week', (req, res) => {
  const monday = mondayOf(new Date().toISOString().slice(0, 10));
  const people = [req.authUser, ...friendsOf(req.authUser)].map((u) => weekStats(u, monday)).filter(Boolean);
  people.sort((a, b) => b.reviews - a.reviews || b.letters - a.letters);
  const n = people.length;
  res.json({
    since: monday,
    me: req.authUser,
    people,
    goals: [
      { key: 'reviews', label: 'Повторений вместе', done: people.reduce((s, p) => s + p.reviews, 0), goal: GOAL_REVIEWS_EACH * n },
      { key: 'letters', label: 'Писем вместе', done: people.reduce((s, p) => s + p.letters, 0), goal: GOAL_LETTERS_EACH * n },
    ],
  });
});

// ---------- public: /api/join (before basicAuth) ----------
// Sign-up through an invite. Each code works once and expires; attempts
// per IP are limited, since this is the one unauthenticated write.
export const joinRouter = Router();

const attempts = new Map();
function tooManyAttempts(ip) {
  const now = Date.now();
  const recent = (attempts.get(ip) || []).filter((t) => now - t < 3600_000);
  recent.push(now);
  attempts.set(ip, recent);
  return recent.length > 20;
}

joinRouter.get('/:code', (req, res) => {
  const invite = openInvite(req.params.code);
  if (!invite) return res.status(404).json({ error: 'Приглашение не найдено, устарело или уже использовано' });
  res.json({ inviter: displayName(invite.inviter) });
});

joinRouter.post('/:code', (req, res) => {
  if (tooManyAttempts(req.ip)) return res.status(429).json({ error: 'Слишком много попыток, попробуй через час' });
  const invite = openInvite(req.params.code);
  if (!invite) return res.status(404).json({ error: 'Приглашение не найдено, устарело или уже использовано' });
  const username = String(req.body?.username || '').trim();
  const password = req.body?.password;
  const problem = validateNewUser(username, password);
  if (problem) return res.status(400).json({ error: problem });
  try {
    createUser(username, password);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
  primaryDb.transaction(() => {
    makeFriends(username, invite.inviter);
    primaryDb.prepare(`UPDATE friend_invites SET used_by = ?, used_at = datetime('now') WHERE code = ?`).run(username, invite.code);
  })();
  notifyUser(invite.inviter, `🎉 ${username} принял(а) твоё приглашение — теперь вы друзья в LangApp`, '/friends');
  res.json({ ok: true, username, friend: invite.inviter });
});
