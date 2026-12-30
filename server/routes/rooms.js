import { Router } from 'express';
import { primaryDb } from '../db/index.js';
import { friendsOf, displayName } from './friends.js';
import { buildQuestions } from './duels.js';
import { notifyUser } from '../notifications/service.js';
import { COUNTDOWN, TIMING_VERSION, roomPhase, answersOf, score, settleRoom } from '../duels/live.js';

// Live duel rooms ("как в комнате"): a friend is invited into a room; once
// both are in and both pressed «Готов», after a 3-2-1 countdown both see the same question at the
// same moment. The server clock opens each question for up to 8 seconds;
// both accepted answers immediately begin a shared 2.5-second reveal.
// A correct answer is 1 point; the faster of two correct answers gets +1.
// Clients poll GET /:id (~every 0.7 s) -- no websockets needed.
export const roomsRouter = Router();

const WAIT_MINUTES = 15;
const HERE_MS = 3000; // polled within this -> still in the room
const INVITE_HERE_MS = 10_000;

function room(id, me) {
  const r = primaryDb.prepare('SELECT * FROM live_rooms WHERE id = ?').get(id);
  return r && (r.host === me || r.guest === me) ? r : null;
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
    .prepare('INSERT INTO live_rooms (host, guest, questions_json, timing_version) VALUES (?, ?, ?, ?)')
    .run(me, guest, JSON.stringify(buildQuestions(me, guest)),TIMING_VERSION);
  notifyUser(guest, `⚔️ ${displayName(me)} зовёт тебя на дуэль — заходи и жми «Готов»!`, `/room/${lastInsertRowid}`, {kind:'duel'});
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
  return res.json(startedRoomState(r,me,now));
});

function startedRoomState(r,me,now,answers=answersOf(r.id)) {
  const other=r.host===me?r.guest:r.host;
  const questions=JSON.parse(r.questions_json);
  const base={id:r.id,me,other,other_name:displayName(other),total:questions.length,server_now:now};
  const state=roomPhase(r,questions,answers,now);
  if(state.phase==='countdown')return {...base,...state};
  const q=state.q;
  if(state.phase==='done'){
    settleRoom(r);
    const {pts,perQ}=score(r,questions,answers,questions.length);
    const next=r.rematch_id?room(r.rematch_id,me):null;
    const nextSide=next&&(next.host===me?'host':'guest');
    return {...base,phase:'done',rematch:next?{id:next.id,they_ready:Boolean(next[`${nextSide==='host'?'guest':'host'}_ready`]),started:next.start_ms!==null}:null,
      my_points:pts[me],their_points:pts[other],review:questions.map((x,i)=>({
        prompt:x.prompt,correct:x.options[x.answer],mine:x.options[perQ[i].choices[me]]??null,
        theirs:x.options[perQ[i].choices[other]]??null,fastest_me:perQ[i].fastest===me
      }))};
  }
  const reveal=state.phase==='reveal';
  const {pts}=score(r,questions,answers,reveal?q+1:q);
  const mine=answers.find(a=>a.username===me&&a.q===q),theirs=answers.find(a=>a.username===other&&a.q===q);
  const question={prompt:questions[q].prompt,options:questions[q].options};
  const publicState={...base,...state,question,my_choice:mine?.choice??null,my_points:pts[me],their_points:pts[other]};
  return reveal?{...publicState,correct:questions[q].answer,their_choice:theirs?.choice??null}:{...publicState,they_answered:Boolean(theirs)};
}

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
        .prepare('INSERT INTO live_rooms (host, guest, questions_json, timing_version) VALUES (?, ?, ?, ?)')
        .run(me, other, JSON.stringify(buildQuestions(me, other)),TIMING_VERSION).lastInsertRowid;
      primaryDb.prepare('UPDATE live_rooms SET rematch_id = ? WHERE id = ?').run(nextId, r.id);
    })();
  }
  setReady(room(nextId, me), me, true);
  res.json({ id: Number(nextId) });
});

roomsRouter.post('/:id/answer',(req,res)=>{
  const me=req.authUser;
  const r=room(req.params.id,me);
  if(!r||r.start_ms===null)return res.status(404).json({error:'Игра не идёт'});
  const questions=JSON.parse(r.questions_json);
  const requested=req.body?.q,choice=req.body?.choice;
  if(!Number.isInteger(requested)||requested<0||requested>=questions.length||!Number.isInteger(choice)||choice<0||choice>=questions[requested].options.length){
    return res.status(400).json({error:'Некорректный ответ'});
  }
  const result=primaryDb.transaction(()=>{
    const now=Date.now();
    const answers=answersOf(r.id);
    const existing=answers.find(a=>a.username===me&&a.q===requested);
    if(existing){
      if(existing.choice!==choice)return {conflict:true};
      // Safe lost-response retry: no new answer or timestamp is created.
      return {state:startedRoomState(r,me,now,answers)};
    }
    const phase=roomPhase(r,questions,answers,now);
    if(phase.phase!=='question'||phase.q!==requested)return {late:true};
    primaryDb.prepare('INSERT INTO live_answers (room_id,username,q,choice,at_ms) VALUES (?,?,?,?,?)').run(r.id,me,requested,choice,now);
    // The second answer immediately changes both players' authoritative phase.
    return {state:startedRoomState(r,me,Date.now())};
  })();
  if(result.conflict)return res.status(409).json({error:'Ответ уже принят'});
  if(result.late)return res.status(409).json({error:'Время на этот вопрос вышло'});
  res.json({ok:true,state:result.state});
});
