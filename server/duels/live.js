import { primaryDb } from '../db/index.js';
import { ROUND, roomTimeline } from './timing.js';
export { COUNTDOWN,ROUND,REVEAL,TIMING_VERSION,roomPhase } from './timing.js';

// Live duel timing and scoring, shared by the room itself
// (server/routes/rooms.js) and by settling finished rooms into
// duel_outcomes for profiles (server/routes/friends.js).

export function answersOf(roomId) {
  return primaryDb.prepare('SELECT username, q, choice, at_ms FROM live_answers WHERE room_id = ?').all(roomId);
}

// Points per player, question by question, for the questions already closed.
// A correct answer is 1 point; the faster of two correct answers gets +1.
export function score(r, questions, answers, upTo) {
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

export function roomEndMs(r,answers=answersOf(r.id)) {
  const timeline=roomTimeline(r,JSON.parse(r.questions_json),answers);
  return timeline.at(-1)?.end??r.start_ms;
}

const insert = primaryDb.prepare(
  `INSERT OR IGNORE INTO duel_outcomes (source, source_id, username, other, points, correct, total, ms, result)
   VALUES ('live', ?, ?, ?, ?, ?, ?, ?, ?)`
);

// Records a finished room's result once (both rows or none). Time = how
// long a player took to answer, summed over questions; an unanswered
// question counts the full ROUND. More points wins, then less time.
export function settleRoom(r) {
  if (r.start_ms === null || Date.now()<r.start_ms) return;
  const questions = JSON.parse(r.questions_json);
  const answers = answersOf(r.id);
  const timeline=roomTimeline(r,questions,answers);
  if(Date.now()<(timeline.at(-1)?.end??r.start_ms))return;
  // Started but nobody answered anything: both walked away, not a game.
  if (answers.length === 0) return;
  const { pts } = score(r, questions, answers, questions.length);
  const side = (u) => {
    const mine = answers.filter((a) => a.username === u);
    const correct = mine.filter((a) => a.choice === questions[a.q].answer).length;
    let ms = 0;
    for (let q = 0; q < questions.length; q++) {
      const a = mine.find((x) => x.q === q);
      ms += a ? Math.min(ROUND, Math.max(0, a.at_ms - timeline[q].start)) : ROUND;
    }
    return { points: pts[u], correct, ms };
  };
  const h = side(r.host);
  const g = side(r.guest);
  const resultOf = (a, b) => (a.points > b.points || (a.points === b.points && a.ms < b.ms) ? 'win' : a.points === b.points && a.ms === b.ms ? 'draw' : 'loss');
  primaryDb.transaction(() => {
    insert.run(r.id, r.host, r.guest, h.points, h.correct, questions.length, h.ms, resultOf(h, g));
    insert.run(r.id, r.guest, r.host, g.points, g.correct, questions.length, g.ms, resultOf(g, h));
  })();
}

// Every started room that has run out but isn't recorded yet -- so a duel
// counts even if nobody stayed on the result screen.
export function settleFinishedRooms() {
  const rows = primaryDb
    .prepare(
      `SELECT r.* FROM live_rooms r
       WHERE r.start_ms IS NOT NULL
         AND NOT EXISTS (SELECT 1 FROM duel_outcomes o WHERE o.source = 'live' AND o.source_id = r.id)`
    )
    .all();
  for (const r of rows) settleRoom(r);
}
