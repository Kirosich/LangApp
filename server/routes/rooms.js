import { Router } from 'express';
import { primaryDb } from '../db/index.js';
import { friendsOf, displayName } from './friends.js';
import { buildQuestions } from './duels.js';
import { notifyUser } from '../telegram/bot.js';

// Live duel rooms ("как в комнате"): a friend is invited into a room; once
// both are in and both pressed «Готов», after a 3-2-1 countdown both see the same question at the
// same moment. The server clock is the referee -- question i is open from
// start + i*(ROUND+REVEAL) for ROUND ms, then REVEAL ms show the answer.
// A correct answer is 1 point; the faster of two correct answers gets +1.
// Clients poll GET /:id (~every 0.7 s) -- no websockets needed.
export const roomsRouter = Router();

const COUNTDOWN = 3500;
const ROUND = 8000;
const REVEAL = 2500;
const WAIT_MINUTES = 15;
const HERE_MS = 3000; // polled within this -> still in the room
const INVITE_HERE_MS = 10_000;

function room(id, me) {
  const r = primaryDb.prepare('SELECT * FROM live_rooms WHERE id = ?').get(id);
  return r && (r.host === me || r.guest === me) ? r : null;
}

function answersOf(roomId) {
  return primaryDb.prepare('SELECT username, q, choice, at_ms FROM live_answers WHERE room_id = ?').all(roomId);
}

// Points per player, question by question, for the questions already closed.
function score(r, questions, answers, upTo) {
  const pts = { [r.host]: 0, [r.guest]: 0 };
  const perQ = [];
  for (let q = 0; q < upTo; q++) {
    const qa = answers.filter((a) => a.q === q);
    const right = qa.filter((a) => a.choice === questions[q].answer).sort((a, b) => a.at_ms - b.at_ms);
    for (const a of right) pts[a.username] += 1;
    if (right.length > 0) pts[right[0].username] += 1; // fastest correct
    perQ.push({ fastest: right[0]?.username ?? null, choices: Object.fromEntries(qa.map((a) => [a.username, a.choice])) });
  }
  return { pts, perQ };
}

roomsRouter.get('/', (req, res) => {
  // Open invitations to me (a friend waiting in a room).
  const me = req.authUser;
  // Only while the host is actually on the room page -- a room they walked
  // away from isn't "waiting for you".
  const rows = primaryDb
    .prepare(
      `SELECT id, host FROM live_rooms WHERE guest = ? AND start_ms IS NULL AND created_at > datetime('now', '-${WAIT_MINUTES} minutes')
       AND host_seen_ms > ? ORDER BY id DESC LIMIT 1`
    )
    .all(me, Date.now() - INVITE_HERE_MS);
  res.json(rows.map((r) => ({ id: r.id, host: r.host, host_name: displayName(r.host) })));
});

roomsRouter.post('/', (req, res) => {
  const me = req.authUser;
  const guest = String(req.body?.guest || '');
  if (!friendsOf(me).includes(guest)) return res.status(400).json({ error: 'Позвать можно только друга' });
  const { lastInsertRowid } = primaryDb
    .prepare('INSERT INTO live_rooms (host, guest, questions_json) VALUES (?, ?, ?)')
    .run(me, guest, JSON.stringify(buildQuestions(me, guest)));
  notifyUser(guest, `⚔️ ${displayName(me)} зовёт тебя на дуэль — заходи и жми «Готов»!`, `/room/${lastInsertRowid}`);
  res.json({ id: lastInsertRowid });
});

roomsRouter.get('/:id', (req, res) => {
  const me = req.authUser;
  let r = room(req.params.id, me);
  if (!r) return res.status(404).json({ error: 'Комната не найдена' });
  const now = Date.now();
  const side = r.host === me ? 'host' : 'guest';
  const otherSide = side === 'host' ? 'guest' : 'host';
  if (r.start_ms === null) {
    primaryDb.prepare(`UPDATE live_rooms SET ${side}_seen_ms = ? WHERE id = ?`).run(now, r.id);
    // Both ready, but one stepped away and came back: start once both are here.
    if (r.host_ready && r.guest_ready && now - (r[`${otherSide}_seen_ms`] || 0) < HERE_MS) {
      primaryDb.prepare('UPDATE live_rooms SET start_ms = ? WHERE id = ? AND start_ms IS NULL').run(now + COUNTDOWN, r.id);
      r = room(req.params.id, me);
    }
  }
  const other = r.host === me ? r.guest : r.host;
  const base = { id: r.id, me, other, other_name: displayName(other), total: 0, server_now: now };
  const questions = JSON.parse(r.questions_json);
  base.total = questions.length;

  if (r.start_ms === null) {
    const expired = primaryDb.prepare(`SELECT created_at < datetime('now', '-${WAIT_MINUTES} minutes') AS e FROM live_rooms WHERE id = ?`).get(r.id).e;
    return res.json({
      ...base,
      phase: expired ? 'expired' : 'waiting',
      they_here: now - (r[`${otherSide}_seen_ms`] || 0) < HERE_MS,
      my_ready: Boolean(r[`${side}_ready`]),
      their_ready: Boolean(r[`${otherSide}_ready`]),
    });
  }
  if (now < r.start_ms) return res.json({ ...base, phase: 'countdown', ms_left: r.start_ms - now });

  const slot = ROUND + REVEAL;
  const elapsed = now - r.start_ms;
  const q = Math.floor(elapsed / slot);
  const answers = answersOf(r.id);
  if (q >= questions.length) {
    const { pts, perQ } = score(r, questions, answers, questions.length);
    const next = r.rematch_id ? room(r.rematch_id, me) : null;
    const nextSide = next && (next.host === me ? 'host' : 'guest');
    return res.json({
      ...base,
      phase: 'done',
      rematch: next ? { id: next.id, they_ready: Boolean(next[`${nextSide === 'host' ? 'guest' : 'host'}_ready`]), started: next.start_ms !== null } : null,
      my_points: pts[me],
      their_points: pts[other],
      review: questions.map((x, i) => ({
        prompt: x.prompt,
        correct: x.options[x.answer],
        mine: x.options[perQ[i].choices[me]] ?? null,
        theirs: x.options[perQ[i].choices[other]] ?? null,
        fastest_me: perQ[i].fastest === me,
      })),
    });
  }
  const inQ = elapsed - q * slot;
  const { pts } = score(r, questions, answers, inQ < ROUND ? q : q + 1);
  const mine = answers.find((a) => a.username === me && a.q === q);
  const theirs = answers.find((a) => a.username === other && a.q === q);
  const question = { prompt: questions[q].prompt, options: questions[q].options };
  if (inQ < ROUND) {
    return res.json({ ...base, phase: 'question', q, question, ms_left: ROUND - inQ, my_choice: mine?.choice ?? null, they_answered: Boolean(theirs), my_points: pts[me], their_points: pts[other] });
  }
  return res.json({
    ...base,
    phase: 'reveal',
    q,
    question,
    ms_left: slot - inQ,
    correct: questions[q].answer,
    my_choice: mine?.choice ?? null,
    their_choice: theirs?.choice ?? null,
    my_points: pts[me],
    their_points: pts[other],
  });
});

function setReady(r, me, ready) {
  if (r.start_ms !== null) return;
  const side = r.host === me ? 'host' : 'guest';
  const otherSide = side === 'host' ? 'guest' : 'host';
  const now = Date.now();
  primaryDb.prepare(`UPDATE live_rooms SET ${side}_ready = ?, ${side}_seen_ms = ? WHERE id = ?`).run(ready ? 1 : 0, now, r.id);
  if (ready && r[`${otherSide}_ready`] && now - (r[`${otherSide}_seen_ms`] || 0) < HERE_MS) {
    primaryDb.prepare('UPDATE live_rooms SET start_ms = ? WHERE id = ? AND start_ms IS NULL').run(now + COUNTDOWN, r.id);
  }
}

// «Готов» (or «Не готов» with ready: false). When both are ready -- and
// the other one is actually on the page -- the countdown starts.
roomsRouter.post('/:id/ready', (req, res) => {
  const me = req.authUser;
  const r = room(req.params.id, me);
  if (!r) return res.status(404).json({ error: 'Комната не найдена' });
  setReady(r, me, req.body?.ready !== false);
  res.json({ ok: true });
});

// «Ещё раз» on the result screen: the first to press opens the next duel
// (and is ready in it); the other one's press joins that same duel as
// ready, so the countdown starts right away -- no trip back to the list.
roomsRouter.post('/:id/rematch', (req, res) => {
  const me = req.authUser;
  const r = room(req.params.id, me);
  if (!r) return res.status(404).json({ error: 'Комната не найдена' });
  const other = r.host === me ? r.guest : r.host;
  let nextId = r.rematch_id;
  if (!nextId) {
    primaryDb.transaction(() => {
      const fresh = primaryDb.prepare('SELECT rematch_id FROM live_rooms WHERE id = ?').get(r.id).rematch_id;
      if (fresh) {
        nextId = fresh;
        return;
      }
      nextId = primaryDb
        .prepare('INSERT INTO live_rooms (host, guest, questions_json) VALUES (?, ?, ?)')
        .run(me, other, JSON.stringify(buildQuestions(me, other))).lastInsertRowid;
      primaryDb.prepare('UPDATE live_rooms SET rematch_id = ? WHERE id = ?').run(nextId, r.id);
    })();
  }
  setReady(room(nextId, me), me, true);
  res.json({ id: Number(nextId) });
});

roomsRouter.post('/:id/answer', (req, res) => {
  const me = req.authUser;
  const r = room(req.params.id, me);
  if (!r || r.start_ms === null) return res.status(404).json({ error: 'Игра не идёт' });
  const now = Date.now();
  const slot = ROUND + REVEAL;
  const q = Math.floor((now - r.start_ms) / slot);
  const questions = JSON.parse(r.questions_json);
  if (q < 0 || q >= questions.length || now - r.start_ms - q * slot >= ROUND || Number(req.body?.q) !== q) {
    return res.status(409).json({ error: 'Время на этот вопрос вышло' });
  }
  const choice = Number.isInteger(req.body?.choice) ? req.body.choice : -1;
  primaryDb.prepare('INSERT OR IGNORE INTO live_answers (room_id, username, q, choice, at_ms) VALUES (?, ?, ?, ?, ?)').run(r.id, me, q, choice, now);
  res.json({ ok: true });
});
