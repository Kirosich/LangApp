import { Router } from 'express';
import { db, primaryDb, dbForUser } from '../db/index.js';
import { LEARNED_CONDITION_SQL } from '../db/learned.js';
import { friendsOf, displayName } from './friends.js';
import { maskedPrompt } from '../utils/recallHint.js';
import { notifyUser } from '../notifications/service.js';
import { shuffle } from '../utils/shuffle.js';

// Duels (social stage 5): both players get the same 10 questions -- a
// Russian meaning, pick the English word out of four. Since 2026-12-25 only
// the live room («Дуэль») creates them; the turn-based mode is switched off
// (POST below answers 410), its old results stay for profiles and history.
// The answer key never leaves the server.
export const duelsRouter = Router();

const QUESTIONS = 10;

// English words a user really knows (same condition as the vocab counter),
// keyed by lowercased term -- each user has their own copy of the cards.
function knownWords(username) {
  const d = username && dbForUser(username);
  if (!d) return new Map();
  const rows = d
    .prepare(
      `SELECT c.term, c.translation_ru, c.level FROM cards c LEFT JOIN progress p ON p.card_id = c.id
       WHERE c.language = 'en' AND c.translation_ru IS NOT NULL AND ${LEARNED_CONDITION_SQL}`
    )
    .all();
  return new Map(rows.map((r) => [r.term.trim().toLowerCase(), r]));
}

// Questions come from words BOTH players know -- otherwise a C1 player
// against an A1 one isn't a duel. Distractors come from the same shared
// words (same level first). If the two share fewer than 10 words, the rest
// are the easiest ones (A1) from the common content, so the weaker player
// isn't handed words above their level.
export function buildQuestions(a, b) {
  const mine = knownWords(a);
  const theirs = knownWords(b);
  const shared = shuffle([...mine].filter(([k]) => theirs.has(k)).map(([, c]) => c));
  let picked = shared.slice(0, QUESTIONS);
  let pool = shared;
  if (picked.length < QUESTIONS) {
    const have = new Set(picked.map((c) => c.term.trim().toLowerCase()));
    const filler = db
      .prepare(`SELECT term, translation_ru, level FROM cards WHERE language = 'en' AND level = 'A1' AND translation_ru IS NOT NULL ORDER BY RANDOM() LIMIT 200`)
      .all()
      .filter((c) => !have.has(c.term.trim().toLowerCase()));
    picked = picked.concat(filler.slice(0, QUESTIONS - picked.length));
    pool = shared.concat(filler);
  }
  return picked.map((c) => {
    const others = pool.filter((o) => o.term !== c.term);
    const sameLevel = shuffle(others.filter((o) => o.level === c.level));
    const distractors = sameLevel.concat(shuffle(others.filter((o) => o.level !== c.level))).slice(0, 3).map((o) => o.term);
    const options = shuffle([c.term, ...distractors]);
    return { prompt: maskedPrompt(c.translation_ru, c.term), options, answer: options.indexOf(c.term), translation: c.translation_ru };
  });
}

function loadDuel(id, me) {
  const duel = primaryDb.prepare('SELECT * FROM duels WHERE id = ?').get(id);
  if (!duel || (duel.challenger !== me && duel.opponent !== me)) return null;
  return duel;
}

function resultOf(duelId, username) {
  const r = primaryDb.prepare('SELECT * FROM duel_results WHERE duel_id = ? AND username = ?').get(duelId, username);
  return r ? { score: r.score, ms: r.ms, answers: JSON.parse(r.answers_json) } : null;
}

function summary(duel, me) {
  const other = duel.challenger === me ? duel.opponent : duel.challenger;
  const mine = resultOf(duel.id, me);
  const theirs = resultOf(duel.id, other);
  return {
    id: duel.id,
    created_at: duel.created_at,
    by_me: duel.challenger === me,
    other,
    other_name: displayName(other),
    my_score: mine?.score ?? null,
    my_ms: mine?.ms ?? null,
    // The opponent's score only once I've played too -- no peeking first.
    their_done: Boolean(theirs),
    their_score: mine && theirs ? theirs.score : null,
    their_ms: mine && theirs ? theirs.ms : null,
    total: QUESTIONS,
  };
}

// A run takes a minute or two, so the challenger gets 10 minutes to play
// their part -- otherwise it was abandoned and goes away. The friend only
// hears about it (and sees it) once the challenger has played, and then
// has 2 days to answer; a turn left longer than that is dropped.
const CHALLENGER_MINUTES = 10;
const OPPONENT_HOURS = 48;
const MAX_RUN_MS = 5 * 60_000;

function challengerPlayed(duel) {
  return Boolean(primaryDb.prepare('SELECT 1 FROM duel_results WHERE duel_id = ? AND username = ?').get(duel.id, duel.challenger));
}

function dropStale() {
  const stale = primaryDb
    .prepare(
      `SELECT d.id FROM duels d
       LEFT JOIN duel_results c ON c.duel_id = d.id AND c.username = d.challenger
       LEFT JOIN duel_results o ON o.duel_id = d.id AND o.username = d.opponent
       WHERE (c.duel_id IS NULL AND d.created_at < datetime('now', '-${CHALLENGER_MINUTES} minutes'))
          OR (c.duel_id IS NOT NULL AND o.duel_id IS NULL AND c.finished_at < datetime('now', '-${OPPONENT_HOURS} hours'))`
    )
    .all();
  for (const { id } of stale) {
    primaryDb.prepare('DELETE FROM duel_results WHERE duel_id = ?').run(id);
    primaryDb.prepare('DELETE FROM duels WHERE id = ?').run(id);
  }
}

duelsRouter.get('/', (req, res) => {
  const me = req.authUser;
  dropStale();
  const rows = primaryDb
    .prepare('SELECT * FROM duels WHERE challenger = ? OR opponent = ? ORDER BY created_at DESC, id DESC LIMIT 20')
    .all(me, me)
    .filter((d) => d.challenger === me || challengerPlayed(d));
  res.json(rows.map((d) => summary(d, me)));
});

// Turn-based duels are switched off (2026-12-25): only the live room is left.
duelsRouter.post('/', (req, res) => {
  res.status(410).json({ error: 'Дуэли по очереди отключены — позови друга в живую дуэль' });
});


duelsRouter.get('/:id', (req, res) => {
  const me = req.authUser;
  dropStale();
  let duel = loadDuel(req.params.id, me);
  if (duel && duel.opponent === me && !challengerPlayed(duel)) duel = null;
  if (!duel) return res.status(404).json({ error: 'Дуэль не найдена' });
  const questions = JSON.parse(duel.questions_json);
  const mine = resultOf(duel.id, me);
  if (!mine) {
    // Not played yet: questions without the key.
    return res.json({ ...summary(duel, me), questions: questions.map(({ prompt, options }) => ({ prompt, options })) });
  }
  const other = duel.challenger === me ? duel.opponent : duel.challenger;
  const theirs = resultOf(duel.id, other);
  res.json({
    ...summary(duel, me),
    review: questions.map((q, i) => ({
      prompt: q.prompt,
      translation: q.translation,
      correct: q.options[q.answer],
      mine: q.options[mine.answers[i]] ?? null,
      theirs: theirs ? q.options[theirs.answers[i]] ?? null : null,
    })),
  });
});

duelsRouter.post('/:id/answers', (req, res) => {
  const me = req.authUser;
  const duel = loadDuel(req.params.id, me);
  if (!duel) return res.status(404).json({ error: 'Дуэль не найдена' });
  if (resultOf(duel.id, me)) return res.status(409).json({ error: 'Ты уже сыграл(а) эту дуэль' });
  const questions = JSON.parse(duel.questions_json);
  const answers = Array.isArray(req.body?.answers) ? req.body.answers.slice(0, questions.length).map((a) => (Number.isInteger(a) ? a : -1)) : [];
  if (answers.length !== questions.length) return res.status(400).json({ error: 'Нужны ответы на все вопросы' });
  if (duel.opponent === me && !challengerPlayed(duel)) return res.status(404).json({ error: 'Дуэль не найдена' });
  const ms = Math.max(0, Math.min(Number(req.body?.ms) || 0, MAX_RUN_MS));
  const score = answers.reduce((s, a, i) => s + (a === questions[i].answer ? 1 : 0), 0);
  primaryDb.prepare('INSERT INTO duel_results (duel_id, username, answers_json, score, ms) VALUES (?, ?, ?, ?, ?)').run(duel.id, me, JSON.stringify(answers), score, ms);
  const other = duel.challenger === me ? duel.opponent : duel.challenger;
  const theirs = resultOf(duel.id, other);
  if (!theirs && me === duel.challenger) {
    notifyUser(other, `⚔️ ${displayName(me)} вызывает тебя на дуэль: ${score}/${questions.length} за ${Math.round(ms / 1000)} с. Твой ход — 10 слов, кто больше и быстрее (48 ч)`, `/duel/${duel.id}`, {kind:'duel'});
  }
  if (theirs) {
    const verdict = theirs.score > score || (theirs.score === score && theirs.ms < ms) ? 'ты победил(а) 🎉' : theirs.score === score && theirs.ms === ms ? 'ничья' : `победа за ${displayName(me)}`;
    notifyUser(other, `⚔️ ${displayName(me)} сыграл(а) дуэль: ${theirs.score} : ${score} — ${verdict}`, `/duel/${duel.id}`, {kind:'duel_result'});
  }
  res.json({ score, total: questions.length });
});

// Cancel (challenger) or decline (opponent) -- only while it's still your
// move, so a finished result never disappears from under the other side.
duelsRouter.delete('/:id', (req, res) => {
  const me = req.authUser;
  const duel = loadDuel(req.params.id, me);
  if (!duel) return res.status(404).json({ error: 'Дуэль не найдена' });
  if (resultOf(duel.id, me)) return res.status(409).json({ error: 'Ты уже сыграл(а) эту дуэль' });
  primaryDb.prepare('DELETE FROM duel_results WHERE duel_id = ?').run(duel.id);
  primaryDb.prepare('DELETE FROM duels WHERE id = ?').run(duel.id);
  res.json({ ok: true });
});
