import {getStoredCredentials,newRequestId} from '../api/client';
// No persistence, third-party requests, raw URLs or answer text. Telemetry
// never blocks the learner or changes authentication on a failed request.
let permission;
export function updateAnalyticsPermission(enabled){
 permission={credentials:getStoredCredentials(),promise:Promise.resolve(enabled===true),expires:Date.now()+300000};
}
function canSend(credentials){
 if(!credentials)return Promise.resolve(false);
 if(permission?.credentials===credentials&&permission.expires>Date.now())return permission.promise;
 const promise=fetch('/api/product-analytics/settings',{headers:{Authorization:'Basic '+credentials}})
  .then(r=>r.ok?r.json():null).then(r=>r?.enabled===true).catch(()=>false);
 permission={credentials,promise,expires:Date.now()+60000};
 return promise;
}
export function trackProduct(event_type,language,fields={},eventId){
 const credentials=getStoredCredentials();
 if(!credentials)return;
 const payload={event_id:eventId||newRequestId(),event_type,language,...fields};
 void canSend(credentials).then(enabled=>{
  if(!enabled||getStoredCredentials()!==credentials)return;
  return fetch('/api/product-analytics/event',{method:'POST',headers:{Authorization:'Basic '+credentials,'Content-Type':'application/json'},body:JSON.stringify(payload),keepalive:true});
 }).catch(()=>{});
}
export function surfaceFor(path,search=''){
 const params=new URLSearchParams(search);
 if(path==='/')return 'home';
 if(path==='/study')return params.get('flow')==='1'?'guided_study':'study';
 if(path==='/flow')return 'guided_flow';
 const exact={'/learn':'learn','/learn/vocabulary':'vocabulary','/learn/exams':'exams','/learn/leech-drill':'leech','/quiz':'quiz','/daily-challenge':'daily_challenge','/theory':'theory','/writing':'writing','/progress':'progress','/placement':'placement','/browse':'dictionary','/known':'dictionary','/friends':'friends','/settings':'settings','/challenges':'life_challenges'};
 if(exact[path])return exact[path];
 if(path.startsWith('/theory/topics/'))return 'theory_topic';
 if(path.startsWith('/theory/reading/'))return 'reading';
 if(path.startsWith('/theory/dialogues/'))return 'dialogue';
 if(path.startsWith('/theory/courses/')||path.startsWith('/theory/blocks/')||path.startsWith('/theory/category/'))return 'theory_plan';
 if(path.startsWith('/media'))return 'media';
 if(path.startsWith('/proficiency-test'))return 'exams';
 if(path.startsWith('/duel/')||path.startsWith('/room/'))return 'duel';
 if(path.startsWith('/friends/'))return 'friends';
 if(path.startsWith('/challenges/'))return 'life_challenges';
 return 'other';
}
export function flowTrack(flowId,language,type,fields={},key){
 trackProduct(type,language,{flow_id:flowId,...fields},key?flowId+'_'+key:undefined);
}
