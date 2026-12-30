import {test,after} from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import express from 'express';
import assert from 'node:assert/strict';
import Database from 'better-sqlite3';
import {runMigrations} from '../db/migrate.js';
import {validateEvent,recordProductEvent,setAnalyticsPreference,analyticsPreference} from '../analytics/events.js';
import {getConsent,collectReportData,reportWindow,summarizeCohort} from '../analytics/report.js';
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'product-route-'));
process.env.DB_PATH=path.join(dir,'primary.db');
const {primaryDb,runWithDb}=await import('../db/index.js');
const {productAnalyticsRouter}=await import('../routes/productAnalytics.js');
const {scrubToContent}=await import('../users/createUser.js');
after(()=>{primaryDb.close();fs.rmSync(dir,{recursive:true,force:true});});
const mk=()=>{const db=new Database(':memory:');runMigrations(db);return db;};
const event=(type,id,fields={})=>({event_id:'event_'+String(id).padStart(8,'0'),event_type:type,language:'en',...fields});
test('allowlist, default off for friends, consent, dedupe, opt-out deletes event history',()=>{
 const owner=mk(),friend=mk();
 const view=event('view',1,{surface:'home'});
 assert.equal(analyticsPreference(owner,true).enabled,true);
 assert.equal(analyticsPreference(friend,false).enabled,false);
 assert.equal(recordProductEvent(friend,view,false).status,204);
 assert.equal(friend.prepare('SELECT COUNT(*) AS n FROM product_events').get().n,0);
 assert.equal(recordProductEvent(owner,{...view,text:'private'},true).status,400);
 assert.equal(recordProductEvent(owner,{...view,surface:'/friends/private'},true).status,400);
 assert.equal(validateEvent(event('round_end',2,{flow_id:'flow_12345678',step:'choice',step_index:1,answered:1,correct:2,outcome:'complete'})),null);
 assert.equal(recordProductEvent(owner,view,true).status,204);
 assert.equal(recordProductEvent(owner,view,true).status,204);
 assert.equal(owner.prepare('SELECT COUNT(*) AS n FROM product_events').get().n,1);
 const consent=setAnalyticsPreference(friend,true);assert.ok(consent.consent_at);
 recordProductEvent(friend,view,false);assert.equal(friend.prepare('SELECT COUNT(*) AS n FROM product_events').get().n,1);
 assert.equal(getConsent(friend,false).enabled,true);
 setAnalyticsPreference(friend,false);recordProductEvent(friend,view,false);
 assert.equal(friend.prepare('SELECT COUNT(*) AS n FROM product_events').get().n,0);
 assert.equal(getConsent(friend,false),null);
 assert.equal(owner.prepare('SELECT COUNT(*) AS n FROM product_events').get().n,1);
 owner.close();friend.close();
});
test('report counts actual continuation, explicit exits, knowledge evidence and mature retention without raw content',()=>{
 const db=mk();
 const flow='flow_12345678';
 const sample=[
  event('flow_start',1,{surface:'home_study',flow_id:flow}),
  event('study_done',2,{flow_id:flow,answered:2,outcome:'complete'}),
  event('offer',3,{flow_id:flow,step:'typing',step_index:1}),
  event('continue',4,{flow_id:flow,step:'typing',step_index:1}),
  event('round_start',5,{flow_id:flow,step:'typing',step_index:1}),
  event('round_end',6,{flow_id:flow,step:'typing',step_index:1,outcome:'complete',answered:3,correct:2}),
  event('offer',7,{flow_id:flow,step:'phrase',step_index:2}),
  event('flow_stop',8,{flow_id:flow,outcome:'checkpoint'}),
  event('view',9,{surface:'study'}),
  event('flow_start',10,{surface:'quick_quiz',flow_id:'flow_87654321'}),
  event('round_start',11,{flow_id:'flow_87654321',step:'choice',step_index:1})
 ];
 for(const e of sample){recordProductEvent(db,e,true);db.prepare("UPDATE product_events SET created_at='2026-12-25 12:00:00' WHERE event_id=?").run(e.event_id);}
 db.prepare("INSERT INTO cards(language,term,translation_ru,theme) VALUES ('en','private term','private translation','demo')").run();
 const card=db.prepare('SELECT id FROM cards').get().id;
 db.prepare("INSERT INTO review_log(card_id,rating,reviewed_at,direction,hint_used,prompt_version) VALUES (?,3,'2026-12-25 12:00:00','recall',0,1),(?,3,'2026-12-25 12:00:00','recall',1,1),(?,3,'2026-12-25 12:00:00','recall',0,NULL)").run(card,card,card);
 const sess=db.prepare("INSERT INTO study_sessions(session_type,language,started_at,ended_at,cards_reviewed,correct_count) VALUES ('quiz_choice','en',?,?,?,?)");
 sess.run('2026-12-25 11:00:00','2026-12-25 11:05:00',3,2);
 sess.run('2026-12-26 11:00:00','2026-12-26 11:01:00',0,null);
 sess.run('2026-12-27 11:00:00','2026-12-27 11:04:00',1,1);
 const data=collectReportData(db,getConsent(db,true),'2026-12-23','2026-12-30');
 const report=reportWindow([data],'2026-12-23','2026-12-30','2026-12-30 12:00:00').current;
 assert.equal(report.flow.entries,2);assert.equal(report.flow.study_completed_nonempty,1);assert.equal(report.flow.continued_after_study,1);
 assert.deepEqual(report.flow.answered_continuation_after_nonempty_study,{numerator:1,denominator:1,rate:100});
 assert.equal(report.flow.explicit_exit,1);assert.equal(report.flow.no_exit_observed,1);
 assert.equal(report.flow.steps.phrase.exit_at_offer,1);assert.equal(report.flow.steps.choice.started_without_end_observed,1);
 assert.equal(report.flow.steps.typing.correct,2);
 assert.equal(report.sessions.sessions,2);assert.equal(report.sessions.minutes,9);assert.equal(report.active_person_days,2);
 assert.equal(report.learning.en.recall_without_hint.good_or_easy,1);assert.equal(report.learning.en.recall_with_hint.attempts,1);assert.equal(report.learning.en.unclassified_legacy,1);
 assert.ok(!JSON.stringify(report).includes('private term'));assert.ok(!JSON.stringify(report).includes(flow));
 db.close();
});

test('real route uses only the authenticated user DB; cloning removes analytics rows and consent',async()=>{
 const friend=mk();const app=express();app.use(express.json());
 app.use((req,res,next)=>req.get('x-test-user')==='friend'?runWithDb(friend,next):next());
 app.use('/analytics',productAnalyticsRouter);
 const server=await new Promise(r=>{const s=app.listen(0,'127.0.0.1',()=>r(s));});
 const base='http://127.0.0.1:'+server.address().port+'/analytics';
 async function call(url,user,method='GET',body){return fetch(base+url,{method,headers:{'x-test-user':user,'content-type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});}
 try{
  assert.equal((await (await call('/settings','friend')).json()).enabled,false);
  assert.equal((await (await call('/settings','owner')).json()).enabled,true);
  const v=event('view',101,{surface:'home'});
  assert.equal((await call('/event','friend','POST',v)).status,204);
  assert.equal(friend.prepare('SELECT COUNT(*) AS n FROM product_events').get().n,0);
  assert.equal((await call('/settings','friend','PUT',{enabled:true})).status,200);
  assert.equal((await call('/event','friend','POST',v)).status,204);
  assert.equal(friend.prepare('SELECT COUNT(*) AS n FROM product_events').get().n,1);
  assert.equal(primaryDb.prepare('SELECT COUNT(*) AS n FROM product_events').get().n,0);
  assert.equal((await call('/event','owner','POST',v)).status,204);
  assert.equal(primaryDb.prepare('SELECT COUNT(*) AS n FROM product_events').get().n,1);
  const cloneFile=path.join(dir,'clone.db');primaryDb.prepare('VACUUM INTO ?').run(cloneFile);
  const clone=new Database(cloneFile);clone.pragma('foreign_keys=OFF');scrubToContent(clone);
  assert.equal(clone.prepare('SELECT COUNT(*) AS n FROM product_events').get().n,0);
  assert.equal(clone.prepare('SELECT COUNT(*) AS n FROM product_analytics_settings').get().n,0);clone.close();
 }finally{await new Promise(r=>server.close(r));friend.close();}
});

test('answered continuation distinguishes actual rounds from starts, missing/mismatched ends and quick quiz',()=>{
 const row=(id,kind,fields={})=>({flow_id:id,event_type:kind,language:'en',surface:null,step:null,step_index:null,answered:null,correct:null,outcome:null,created_at:'2026-12-25 12:00:00',...fields});
 const entry=(id,lang='en')=>[row(id,'flow_start',{surface:'home_study',language:lang}),row(id,'study_done',{outcome:'complete',answered:4,language:lang})];
 const start=(id,index=1,lang='en')=>row(id,'round_start',{step:'choice',step_index:index,language:lang});
 const end=(id,index=1,n=2,lang='en')=>row(id,'round_end',{step:'choice',step_index:index,outcome:'stop',answered:n,correct:0,language:lang});
 const rows=[
  ...entry('yes'),end('yes'),start('yes'), // ordering of received events is immaterial
  ...entry('start-only'),start('start-only'),
  ...entry('zero'),start('zero'),end('zero',1,0),
  ...entry('mismatch'),start('mismatch'),end('mismatch',2),
  ...entry('orphan'),end('orphan'),
  ...entry('lang','kz'),start('lang',1,'kz'),end('lang',1,2,'en'),
  ...entry('yes-kz','kz'),start('yes-kz',1,'kz'),end('yes-kz',1,1,'kz'),
  row('quick','flow_start',{surface:'quick_quiz'}),start('quick'),end('quick'),
  row('empty','flow_start',{surface:'home_study'}),row('empty','study_done',{outcome:'empty',answered:0}),start('empty'),end('empty')
 ];
 const result=summarizeCohort([{sessions:[],writing:[],reviews:[],context:[],phrases:[],focus:[],events:rows}],'2026-12-23','2026-12-30','2026-12-30 12:00:00');
 assert.deepEqual(result.flow.continuation_after_nonempty_study,{numerator:6,denominator:7,rate:85.7});
 assert.deepEqual(result.flow.answered_continuation_after_nonempty_study,{numerator:2,denominator:7,rate:28.6});
 assert.deepEqual(result.languages.en.flow.answered_continuation_after_nonempty_study,{numerator:1,denominator:5,rate:20});
 assert.deepEqual(result.languages.kz.flow.answered_continuation_after_nonempty_study,{numerator:1,denominator:2,rate:50});
 assert.equal(result.flow.steps.choice.started_without_end_observed,2);
 const none=summarizeCohort([],'2026-12-23','2026-12-30');
 assert.deepEqual(none.flow.answered_continuation_after_nonempty_study,{numerator:0,denominator:0,rate:null});
});
