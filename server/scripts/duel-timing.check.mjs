import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import express from 'express';
import {roomTimeline,roomPhase,ROUND,REVEAL} from '../duels/timing.js';
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'duel-timing-'));process.env.DB_PATH=path.join(dir,'test.db');process.env.TELEGRAM_BOT_TOKEN='';
const {primaryDb:db}=await import('../db/index.js');
const {roomsRouter}=await import('../routes/rooms.js');
const {settleRoom,roomEndMs}=await import('../duels/live.js');
const qs=[{prompt:'one',options:['a','b','c','d'],answer:1},{prompt:'two',options:['a','b','c','d'],answer:0}];
const r={id:1,start_ms:1000,host:'h',guest:'g',timing_version:2};
const a=(username,q,choice,at_ms)=>({username,q,choice,at_ms});
const app=express();app.use(express.json());app.use((req,res,next)=>{req.authUser=req.headers['x-test-user'];next();});app.use('/rooms',roomsRouter);
let base,server;
before(async()=>{await new Promise(resolve=>{server=app.listen(0,'127.0.0.1',resolve)});base='http://127.0.0.1:'+server.address().port+'/rooms';});
after(async()=>{await new Promise(resolve=>server.close(resolve));db.close();fs.rmSync(dir,{recursive:true,force:true});});
const call=async(u,id,body)=>{const x=await fetch(base+'/'+id+(body?'/answer':''),{headers:{'x-test-user':u,'content-type':'application/json'},...(body?{method:'POST',body:JSON.stringify(body)}:{})});return {status:x.status,data:await x.json()};};

test('two accepted answers close immediately, one or invalid answer does not; next question gets its full time',()=>{
 const one=[a('h',0,1,1100)];assert.equal(roomPhase(r,qs,one,1300).phase,'question');
 const both=[...one,a('g',0,0,1250)];
 assert.equal(roomPhase(r,qs,both,1249).phase,'question');assert.equal(roomPhase(r,qs,both,1250).phase,'reveal');
 assert.equal(roomPhase(r,qs,both,1250).ms_left,REVEAL);
 const next=roomPhase(r,qs,both,1250+REVEAL);assert.equal(next.q,1);assert.equal(next.phase,'question');assert.equal(next.ms_left,ROUND);
 const invalid=[...one,a('g',0,99,1200)];assert.equal(roomPhase(r,qs,invalid,1300).phase,'question');
 const late=[...one,a('g',0,1,9000)];assert.equal(roomTimeline(r,qs,late)[0].reveal,9000);
});
test('old rooms preserve the original fixed schedule; timeout has exactly the same reveal duration',()=>{
 const old={...r,timing_version:1},answers=[a('h',0,1,1100),a('g',0,1,1300)];
 assert.equal(roomTimeline(old,qs,answers)[0].reveal,9000);
 assert.equal(roomPhase(old,qs,answers,9000).ms_left,REVEAL);
 assert.equal(roomPhase(r,qs,[answers[0]],9000).phase,'reveal');
 assert.equal(roomTimeline(old,qs,answers)[1].start,11500);
});
test('API hides the answer until both, exposes it immediately to both, rejects wrong actor/choice and cannot overwrite',async()=>{
 const now=Date.now(),id=Number(db.prepare('INSERT INTO live_rooms(host,guest,questions_json,start_ms,timing_version) VALUES(?,?,?,?,2)').run('h','g',JSON.stringify(qs),now-300).lastInsertRowid);
 assert.equal((await call('x',id,{q:0,choice:1})).status,404);
 assert.equal((await call('h',id,{q:0,choice:9})).status,400);
 const first=await call('h',id,{q:0,choice:1});assert.equal(first.status,200);assert.equal(first.data.state.phase,'question');assert.ok(!('correct' in first.data.state));
 const before=await call('g',id);assert.equal(before.data.they_answered,true);assert.ok(!('their_choice' in before.data));assert.ok(!('correct' in before.data));
 const second=await call('g',id,{q:0,choice:0});assert.equal(second.status,200);assert.equal(second.data.state.phase,'reveal');assert.equal(second.data.state.correct,1);assert.equal(second.data.state.their_choice,1);
 const reveal=await call('h',id);assert.equal(reveal.data.phase,'reveal');assert.equal(reveal.data.correct,1);assert.equal(reveal.data.their_choice,0);
 assert.equal((await call('h',id,{q:1,choice:0})).status,409);
 assert.equal((await call('h',id,{q:0,choice:0})).status,409);
 assert.equal((await call('h',id,{q:0,choice:1})).status,200);
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM live_answers WHERE room_id=?').get(id).n,2);
});
test('accelerated room settles once with reaction times measured from actual question starts',()=>{
 const start=Date.now()-20000,id=Number(db.prepare('INSERT INTO live_rooms(host,guest,questions_json,start_ms,timing_version) VALUES(?,?,?,?,2)').run('h','g',JSON.stringify(qs),start).lastInsertRowid);
 const put=db.prepare('INSERT INTO live_answers(room_id,username,q,choice,at_ms) VALUES(?,?,?,?,?)');
 put.run(id,'h',0,1,start+100);put.run(id,'g',0,1,start+200);
 const q1=start+200+REVEAL;put.run(id,'h',1,0,q1+300);put.run(id,'g',1,0,q1+500);
 const room=db.prepare('SELECT * FROM live_rooms WHERE id=?').get(id);
 assert.equal(roomEndMs(room),q1+500+REVEAL);
 settleRoom(room);settleRoom(room);
 const rows=db.prepare("SELECT username,points,correct,ms,result FROM duel_outcomes WHERE source='live' AND source_id=? ORDER BY username").all(id);
 assert.deepEqual(rows,[{username:'g',points:2,correct:2,ms:700,result:'loss'},{username:'h',points:4,correct:2,ms:400,result:'win'}]);
});
