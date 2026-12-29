import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'context-check-'));
process.env.DB_PATH=path.join(tmp,'synthetic.db');
process.env.TELEGRAM_BOT_TOKEN='';
const { primaryDb:db }=await import('../db/index.js');
const { contextCheckRouter }=await import('../routes/contextCheck.js');
const { CONTEXTS }=await import('../contextCheck/contexts.js');
const app=express();
app.use(express.json());
app.use('/check',contextCheckRouter);
let server,base;
before(async()=>{await new Promise(r=>{server=app.listen(0,'127.0.0.1',r)});base='http://127.0.0.1:'+server.address().port+'/check';});
after(async()=>{await new Promise(r=>server.close(r));db.close();fs.rmSync(tmp,{recursive:true,force:true});});
const call=async(p,body)=>{const res=await fetch(base+p,body===undefined?{}:{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});return {status:res.status,data:await res.json()};};
function card(i,opts={}) {
 const c=CONTEXTS[i];
 const id=Number(db.prepare("INSERT INTO cards(language,term,translation_ru,theme,status,direction) VALUES ('en',?,?, 'pilot','active','recall')").run(c.term,c.translation).lastInsertRowid);
 db.prepare('INSERT INTO progress(card_id) VALUES (?)').run(id);
 review(id,opts);
 return id;
}
function review(id,{days=8,version=1,hint=0,dir='recall',rating=3}={}) {
 return Number(db.prepare("INSERT INTO review_log(card_id,rating,reviewed_at,direction,hint_used,prompt_version) VALUES (?,?,datetime('now',?),?,?,?)")
 .run(id,rating,'-'+days+' days',dir,hint,version).lastInsertRowid);
}
test('30 unique, explicit single-blank contexts',()=>{
 assert.equal(CONTEXTS.length,30);
 assert.equal(new Set(CONTEXTS.map(c=>c.key)).size,30);
 for(const c of CONTEXTS) {
  assert.equal(c.sentence.split('___').length,2);
  assert.ok(c.targets.length>=1);
 }
});
test('7-day evidence, honest score, idempotence and no change to FSRS or XP',async()=>{
 const valid=card(0), alt=card(1);
 card(2,{days:6}); card(3,{version:null}); card(4,{hint:1}); card(5,{dir:'recognize'}); card(6,{rating:1});
 const recent=card(7); review(recent,{days:2});
 assert.equal((await call('/available')).data.count,2);
 const q=(await call('/next',{})).data.question;
 assert.ok(q.sentence.includes('___'));
 assert.deepEqual(Object.keys(q).sort(),['id','sentence']);
 assert.deepEqual((await call('/next',{})).data.question,q);
 const row=db.prepare('SELECT * FROM context_checks WHERE id=?').get(q.id);
 assert.equal(row.card_id,valid);
 const beforeProgress=db.prepare('SELECT * FROM progress WHERE card_id=?').get(valid);
 const beforeXp=db.prepare('SELECT total_xp FROM user_stats WHERE id=1').get();
 const first=await call('/'+q.id+'/answer',{answer:'itinerary'});
 assert.equal(first.data.outcome,'target');
 assert.deepEqual(await call('/'+q.id+'/answer',{answer:'wrong'}),first);
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM review_log WHERE card_id=?').get(valid).n,1);
 assert.deepEqual(db.prepare('SELECT * FROM progress WHERE card_id=?').get(valid),beforeProgress);
 assert.deepEqual(db.prepare('SELECT total_xp FROM user_stats WHERE id=1').get(),beforeXp);
 const q2=(await call('/next',{})).data.question;
 assert.equal(db.prepare('SELECT card_id FROM context_checks WHERE id=?').get(q2.id).card_id,alt);
 assert.equal((await call('/'+q2.id+'/answer',{answer:'include'})).data.outcome,'alternate');
 assert.equal((await call('/available')).data.count,0);
 assert.deepEqual((await call('/summary')).data,{target:1,alternate:1,other:0,skipped:0});
 const later=card(8);
 const q3=(await call('/next',{})).data.question;review(later,{days:0});
 assert.equal((await call('/'+q3.id+'/answer',{answer:'fitness'})).status,409);
 assert.equal((await call('/available')).data.count,0);
});
