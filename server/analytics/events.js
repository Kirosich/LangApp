// Explicit event vocabulary: never accept arbitrary metadata, text, route IDs,
 // URLs, card IDs, device fingerprints or user names.
export const SURFACES=new Set(['home','learn','vocabulary','exams','study','guided_study','guided_flow','quiz','daily_challenge','theory','theory_topic','theory_plan','reading','dialogue','media','writing','progress','placement','leech','dictionary','friends','duel','settings','life_challenges','other']);
export const SOURCES=new Set(['home_study','quest','study_direct','quick_quiz','writing','direct']);
export const STEPS=new Set(['study','choice','typing','sentence','phrase','listening','grammar','context','writingFocus']);
const TYPES=new Set(['view','flow_start','study_done','offer','continue','round_start','round_end','unavailable','flow_stop','error']);
const ALLOWED=new Set(['event_id','event_type','language','surface','flow_id','step_index','step','outcome','answered','correct']);
const ID=/^[a-zA-Z0-9_-]{8,100}$/;
const integer=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
export function validateEvent(e){
 if(!e||typeof e!=='object'||Array.isArray(e)||Object.keys(e).some(k=>!ALLOWED.has(k)))return null;
 if(typeof e.event_id!=='string'||!ID.test(e.event_id)||!TYPES.has(e.event_type)||!['en','kz'].includes(e.language))return null;
 const type=e.event_type;
 if(type==='view'){
  if(!SURFACES.has(e.surface)||Object.keys(e).some(k=>!['event_id','event_type','language','surface'].includes(k)))return null;
 }else{
  if(typeof e.flow_id!=='string'||!ID.test(e.flow_id))return null;
  if(type==='flow_start'){if(!SOURCES.has(e.surface))return null;}
  else if(e.surface!==undefined)return null;
  if(['offer','continue','round_start','round_end','unavailable','error'].includes(type)){
   if(!STEPS.has(e.step)||!integer(e.step_index,0,1000))return null;
  }else if(e.step!==undefined||e.step_index!==undefined)return null;
  if(type==='study_done'||type==='round_end'){
   if(!integer(e.answered,0,10000)||!['complete','stop','skip','empty'].includes(e.outcome))return null;
   if(e.correct!==undefined&&e.correct!==null&&!integer(e.correct,0,e.answered))return null;
  }else if(type==='flow_stop'){
   if(!['checkpoint','round','study','loading','summary'].includes(e.outcome))return null;
  }else if(type==='error'){
   if(!['load','save'].includes(e.outcome))return null;
  }else if(e.outcome!==undefined||e.answered!==undefined||e.correct!==undefined)return null;
  if(!['study_done','round_end'].includes(type)&&(e.answered!==undefined||e.correct!==undefined))return null;
 }
 return {event_id:e.event_id,event_type:type,language:e.language,surface:e.surface??null,flow_id:e.flow_id??null,step_index:e.step_index??null,step:e.step??null,outcome:e.outcome??null,answered:e.answered??null,correct:e.correct??null};
}
export function analyticsPreference(db,primary=false){
 const row=db.prepare('SELECT enabled,consent_at FROM product_analytics_settings WHERE id=1').get();
 return {enabled:row?!!row.enabled:primary,consent_at:row?.consent_at??null};
}
export function setAnalyticsPreference(db,enabled){
 return db.transaction(()=>{
  const row=db.prepare('SELECT enabled,consent_at FROM product_analytics_settings WHERE id=1').get();
  const consent=enabled?(row?.enabled&&row.consent_at?row.consent_at:new Date().toISOString().slice(0,19).replace('T',' ')):null;
  db.prepare(`INSERT INTO product_analytics_settings(id,enabled,consent_at) VALUES (1,?,?)
    ON CONFLICT(id) DO UPDATE SET enabled=excluded.enabled,consent_at=excluded.consent_at`).run(+enabled,consent);
  if(!enabled)db.prepare('DELETE FROM product_events').run();
  return {enabled,consent_at:consent};
 })();
}
export function recordProductEvent(db,event,primary=false){
 const e=validateEvent(event);if(!e)return {status:400};
 if(!analyticsPreference(db,primary).enabled)return {status:204};
 return db.transaction(()=>{
  const today=new Date().toISOString().slice(0,10);
  const row=db.prepare('SELECT last_prune FROM product_analytics_settings WHERE id=1').get();
  if(row?.last_prune!==today){
   db.prepare("DELETE FROM product_events WHERE created_at < datetime('now','-90 days')").run();
   db.prepare(`INSERT INTO product_analytics_settings(id,enabled,last_prune) VALUES (1,1,?)
     ON CONFLICT(id) DO UPDATE SET last_prune=excluded.last_prune`).run(today);
  }
  const limit=db.prepare("SELECT COUNT(*) AS n FROM product_events WHERE created_at >= date('now')").get().n;
  if(limit>=3000)return {status:204};
  db.prepare(`INSERT OR IGNORE INTO product_events(event_id,event_type,language,surface,flow_id,step_index,step,outcome,answered,correct)
    VALUES (@event_id,@event_type,@language,@surface,@flow_id,@step_index,@step,@outcome,@answered,@correct)`).run(e);
  return {status:204};
 })();
}
