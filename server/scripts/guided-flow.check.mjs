import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'guided-flow-'));
process.env.DB_PATH=path.join(dir,'synthetic.db');
process.env.TELEGRAM_BOT_TOKEN='';
const {primaryDb:db}=await import('../db/index.js');
const {quizRouter}=await import('../routes/quiz.js');
const {practicePhrasesRouter}=await import('../routes/practicePhrases.js');
const {sessionsRouter}=await import('../routes/sessions.js');
const {questsRouter}=await import('../routes/quests.js');
const {runMigrations}=await import('../db/migrate.js');
const app=express();app.use(express.json());app.use('/quiz',quizRouter);app.use('/phrases',practicePhrasesRouter);app.use('/sessions',sessionsRouter);app.use('/quests',questsRouter);
let server,base;
before(async()=>{await new Promise(r=>{server=app.listen(0,'127.0.0.1',r)});base='http://127.0.0.1:'+server.address().port;});
after(async()=>{await new Promise(r=>server.close(r));db.close();fs.rmSync(dir,{recursive:true,force:true});});
const call=async(p,body)=>{const res=await fetch(base+p,body===undefined?{}:{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});return {status:res.status,data:await res.json()};};
function card(term,translation,{language='en',status='active',mastered=null,example='This is a useful example.'}={}){
 return Number(db.prepare('INSERT INTO cards(language,term,translation_ru,theme,status,mastered_at,example_sentence) VALUES (?,?,?,?,?,?,?)').run(language,term,translation,'demo',status,mastered,example).lastInsertRowid);
}
test('guided question selection excludes unlearned backlog, other language, repeated terms and excluded IDs',async()=>{
 const target=card('itinerary','маршрут (itinerary)');const active=card('trip','поездка');
 const known=card('reliable','надёжный',{status:'backlog',mastered:'2026-12-01'});
 const unknown=card('unseen','ещё нет',{status:'backlog'});const other=card('сөз','слово',{language:'kz'});
 const repeat=card('Reliable','надёжный');card('carpet','ковёр');card('rug','ковёр');
 const q=await call('/quiz?flow=true&type=choice&language=en&count=5&focusIds='+target+','+unknown+','+other+'&excludeIds='+active);
 assert.equal(q.status,200);assert.ok(q.data.questions.some(x=>x.card_id===target));
 assert.ok(q.data.questions.some(x=>x.card_id===known||x.card_id===repeat));
 assert.ok(!q.data.questions.some(x=>[unknown,other,active].includes(x.card_id)));
 assert.equal(new Set(q.data.questions.map(x=>x.term.toLowerCase())).size,q.data.questions.length);
 for(const item of q.data.questions)assert.equal(new Set(item.options.map(x=>x.toLowerCase())).size,item.options.length);
 const t=await call('/quiz?flow=true&type=typing&language=en&count=1&focusIds='+target);
 assert.equal(t.data.questions[0].expected_answer,'itinerary');
 assert.ok(!t.data.questions[0].term.toLowerCase().includes('itinerary'));
 assert.equal(t.data.questions[0].prompt_language,'ru');
 assert.equal((await call('/quiz?flow=true&type=choice&language=all')).status,400);
});
test('a phrase stays private, retries once, and cannot use an unseen or foreign id',async()=>{
 const id=card('commute','ездить на работу');const other=card('unseen2','новое',{status:'backlog'});
 const request={card_id:id,text:'I commute to the office twice a week.',request_id:'phrase-1'};
 const out=await call('/phrases',request);assert.equal(out.status,200);
 assert.deepEqual(await call('/phrases',{...request,text:'different'}),out);
 assert.equal((await call('/phrases',{...request,card_id:other})).status,409);
 assert.equal((await call('/phrases',{card_id:other,text:'Test',request_id:'unknown'})).status,404);
 assert.equal((await call('/phrases?language=en')).data.length,1);
 assert.equal((await call('/phrases?language=kz')).data.length,0);
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM writing_entries').get().n,0);
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM shared_writing').get().n,0);
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM review_log').get().n,0);
});
test('dedicated session types record activity without claiming an automatically graded phrase',async()=>{
 const a=await call('/sessions/start',{session_type:'practice_phrase',language:'en'});
 assert.equal(a.status,201);
 await call('/sessions/'+a.data.id+'/end',{cards_reviewed:1,correct_count:null});
 const b=await call('/sessions/start',{session_type:'context_check',language:'en'});
 assert.equal(b.status,201);
 await call('/sessions/'+b.data.id+'/end',{cards_reviewed:2,correct_count:1});
 const before=db.prepare('SELECT * FROM study_sessions ORDER BY id').all();
 runMigrations(db);
 assert.deepEqual(db.prepare('SELECT * FROM study_sessions ORDER BY id').all(),before);
 assert.equal(before[0].correct_count,null);
 assert.equal(before[1].correct_count,1);
});

test('exiting an empty round does not complete the daily session or weekly active-day quest',async()=>{
 const a=await call('/sessions/start',{session_type:'quiz_choice',language:'kz'});
 await call('/sessions/'+a.data.id+'/end',{cards_reviewed:0,correct_count:null});
 let q=(await call('/quests?language=kz')).data;
 assert.equal(q.daily.find(x=>x.code==='daily_session').done,false);
 assert.equal(q.weekly.find(x=>x.code==='weekly_days').progress,0);
 const b=await call('/sessions/start',{session_type:'quiz_choice',language:'kz'});
 await call('/sessions/'+b.data.id+'/end',{cards_reviewed:1,correct_count:0});
 q=(await call('/quests?language=kz')).data;
 assert.equal(q.daily.find(x=>x.code==='daily_session').done,true);
 assert.equal(q.daily.find(x=>x.code==='daily_cards').progress,1);
 assert.equal(q.weekly.find(x=>x.code==='weekly_days').progress,1);
});

test('reverse quiz with return and come back accepts either and never repeats overlapping prompts',async()=>{
 const ret=card('to return','возвращать(ся)');
 const come=card('to come back','возвращаться');
 const en=await call('/quiz?flow=true&type=typing&language=en&count=5&focusIds='+ret+','+come);
 assert.equal(en.status,200);
 const related=en.data.questions.filter(q=>[ret,come].includes(q.card_id));
 assert.equal(related.length,1);
 const expected=related[0].card_id===ret?'to come back':'to return';
 assert.ok(related[0].accepted_answers.some(a=>a.term===expected));
 const stand=await call('/quiz?type=typing&direction=ru_to_lang&language=en&count=50&includeMastered=true');
 const both=stand.data.questions.filter(q=>[ret,come].includes(q.card_id));
 assert.equal(both.length,1);
});
