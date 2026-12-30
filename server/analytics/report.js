// Product report uses only narrow numeric/enum queries. No texts, answers,
// names, card IDs, private notes or credentials are included in the output.
const dayOffset=(d,n)=>new Date(Date.parse(d+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);
const dayOf=s=>s?.slice(0,10);
const inRange=(s,a,b)=>s>=a&&s<b;
const table=(db,name)=>!!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(name);
const bump=(map,key,n=1)=>{map[key]=(map[key]||0)+n;};
const blank=()=>({sessions:0,minutes:0,answers:0,graded:0,correct:0,long_sessions_excluded_from_minutes:0});
const focusBlank=()=>({rounds:0,correct:0,total:0});
const ratio=(a,b)=>({numerator:a,denominator:b,rate:b?Math.round(1000*a/b)/10:null});
const activeTypes=new Set(['reading','theory_read','dialogue','media_exam','proficiency_test','level_exam']);
function meaningful(r){return r.ended_at&&(r.cards_reviewed>0||activeTypes.has(r.session_type)&&r.ended_at>r.started_at);}
function duration(r){
 const n=(Date.parse(r.ended_at.replace(' ','T')+'Z')-Date.parse(r.started_at.replace(' ','T')+'Z'))/60000;
 return Number.isFinite(n)&&n>=0&&n<=120?n:null;
}
export function getConsent(db,primary=false){
 if(!table(db,'product_analytics_settings'))return primary?{enabled:true,consent_at:null}:null;
 const row=db.prepare('SELECT enabled,consent_at FROM product_analytics_settings WHERE id=1').get();
 if(!row)return primary?{enabled:true,consent_at:null}:null;
 return row.enabled&&(primary||row.consent_at)?{enabled:true,consent_at:row.consent_at}:null;
}
export function collectReportData(db,consent,from,to){
 const lower=consent.consent_at||'0000-01-01';
 const history=dayOffset(from,-28);
 const where=(col,a,b)=>`${col}>=? AND ${col}<? AND ${col}>=?`;
 const sessions=db.prepare(`SELECT session_type,language,started_at,ended_at,cards_reviewed,correct_count FROM study_sessions WHERE ${where('started_at')}`).all(history,to,lower);
 const writing=db.prepare(`SELECT language,created_at FROM writing_entries WHERE ${where('created_at')}`).all(history,to,lower);
 const start=dayOffset(from,-7);
 const reviews=db.prepare(`SELECT c.language,r.direction,r.hint_used,r.prompt_version,r.rating,r.reviewed_at FROM review_log r JOIN cards c ON c.id=r.card_id WHERE ${where('r.reviewed_at')}`).all(start,to,lower);
 const context=table(db,'context_checks')?db.prepare(`SELECT c.language,x.outcome,x.answered_at FROM context_checks x JOIN cards c ON c.id=x.card_id WHERE ${where('x.answered_at')}`).all(start,to,lower):[];
 const phrases=table(db,'practice_phrases')?db.prepare(`SELECT language,created_at FROM practice_phrases WHERE ${where('created_at')}`).all(start,to,lower):[];
 const focus=table(db,'writing_focus')?db.prepare(`SELECT language,first_at,first_result,recheck_at,recheck_result FROM writing_focus WHERE (first_at>=? AND first_at<? AND first_at>=?) OR (recheck_at>=? AND recheck_at<? AND recheck_at>=?)`).all(start,to,lower,start,to,lower):[];
 const events=table(db,'product_events')?db.prepare(`SELECT event_type,language,surface,flow_id,step_index,step,outcome,answered,correct,created_at FROM product_events WHERE ${where('created_at')}`).all(start,to,lower):[];
 return {sessions,writing,reviews,context,phrases,focus,events,consentFrom:consent.consent_at};
}
function learningBlank(){return {review_attempts:0,unclassified_legacy:0,recognize:{attempts:0,good_or_easy:0},recall_without_hint:{attempts:0,good_or_easy:0},recall_with_hint:{attempts:0,good_or_easy:0},context:{target:0,alternate:0,other:0,skipped:0},phrases_written_ungraded:0,writing_entries:0,grammar_first:focusBlank(),grammar_recheck:focusBlank()};}
function flowBlank(){return {entries:0,study_entries:0,study_completed_nonempty:0,study_empty:0,study_stopped:0,continued_after_study:0,answered_after_nonempty_study:0,any_round_started:0,any_round_answered:0,explicit_exit:0,no_exit_observed:0,recent_open:0,source:{},stop_reasons:{},steps:{}};}
function stepBlank(){return {offers:0,continues:0,starts:0,completed:0,stopped:0,skipped:0,started_without_end_observed:0,exit_at_offer:0,decision_samples:0,decision_seconds_sum:0,unavailable:0,errors:0,answered:0,graded:0,correct:0};}
function focusResult(dst,value){if(!value)return;try{const parsed=JSON.parse(value);if(Number.isInteger(parsed.correct)&&Number.isInteger(parsed.total)&&parsed.total>=parsed.correct&&parsed.correct>=0){dst.rounds++;dst.correct+=parsed.correct;dst.total+=parsed.total;}}catch{}}
export function summarizeCohort(data,from,to,now=new Date().toISOString().slice(0,19).replace('T',' ')){
 const out={people_with_activity:0,active_person_days:0,activity_by_day:{},sessions:blank(),session_types:{},sections:{},event_rows:0,retention:{},learning:{en:learningBlank(),kz:learningBlank()},flow:flowBlank(),languages:{en:{sessions:blank(),flow:flowBlank()},kz:{sessions:blank(),flow:flowBlank()}}};
 const retention={d1:[0,0],d7:[0,0]};
 const matureBefore=dayOf(to)<dayOf(now)?dayOf(to):dayOf(now);
 for(const d of data){
  const active=new Set(d.sessions.filter(meaningful).map(r=>dayOf(r.started_at)));
  for(const w of d.writing)active.add(dayOf(w.created_at));
  const period=[...active].filter(date=>inRange(date,from,to));
  if(period.length)out.people_with_activity++;
  out.active_person_days+=period.length;for(const date of period)bump(out.activity_by_day,date);
  // Matured active-day cohorts over the preceding 28 days; not new-account D1/D7.
  for(const date of active)if(inRange(date,dayOffset(from,-21),matureBefore)){
   for(const [n,days] of [['d1',1],['d7',7]]){const target=dayOffset(date,days);if(target<matureBefore){retention[n][1]++;if(active.has(target))retention[n][0]++;}}
  }
  for(const r of d.sessions.filter(r=>meaningful(r)&&inRange(r.started_at,from,to))){
   const t=out.session_types[r.session_type]||(out.session_types[r.session_type]=blank());
   const lang=out.languages[r.language]?.sessions;
   for(const bucket of [out.sessions,t,lang].filter(Boolean)){
    bucket.sessions++;const minutes=duration(r);if(minutes===null)bucket.long_sessions_excluded_from_minutes++;else bucket.minutes+=minutes;
    bucket.answers+=Math.max(0,r.cards_reviewed||0);
    if(Number.isInteger(r.correct_count)&&r.correct_count>=0&&r.correct_count<=r.cards_reviewed){bucket.graded+=r.cards_reviewed;bucket.correct+=r.correct_count;}
   }
  }
  for(const r of d.reviews.filter(r=>inRange(r.reviewed_at,from,to))){
   const x=out.learning[r.language];if(!x)continue;x.review_attempts++;
   if(r.prompt_version!==1||!['recognize','recall'].includes(r.direction)||![0,1].includes(r.hint_used)){x.unclassified_legacy++;continue;}
   const bin=r.direction==='recognize'?x.recognize:r.hint_used?x.recall_with_hint:x.recall_without_hint;
   bin.attempts++;if(r.rating>=3)bin.good_or_easy++;
  }
  for(const x of d.context.filter(r=>inRange(r.answered_at,from,to)))if(out.learning[x.language]&&Object.hasOwn(out.learning[x.language].context,x.outcome))out.learning[x.language].context[x.outcome]++;
  for(const x of d.phrases.filter(r=>inRange(r.created_at,from,to)))if(out.learning[x.language])out.learning[x.language].phrases_written_ungraded++;
  for(const x of d.writing.filter(r=>inRange(r.created_at,from,to)))if(out.learning[x.language])out.learning[x.language].writing_entries++;
  for(const x of d.focus){if(!out.learning[x.language])continue;if(x.first_at&&inRange(x.first_at,from,to))focusResult(out.learning[x.language].grammar_first,x.first_result);if(x.recheck_at&&inRange(x.recheck_at,from,to))focusResult(out.learning[x.language].grammar_recheck,x.recheck_result);}
  const periodEvents=d.events.filter(r=>inRange(r.created_at,from,to));
  out.event_rows+=periodEvents.length;
  for(const r of periodEvents.filter(x=>x.event_type==='view'))bump(out.sections,r.surface);
  // Count flows by their actual entry, never mix IDs between users, and
  // interpret a missing exit as missing evidence rather than churn.
  const byFlow=new Map();
  for(const r of d.events)if(r.flow_id){if(!byFlow.has(r.flow_id))byFlow.set(r.flow_id,[]);byFlow.get(r.flow_id).push(r);}
  for(const rows of byFlow.values()){
   const entry=rows.find(r=>r.event_type==='flow_start'&&inRange(r.created_at,from,to));if(!entry)continue;
   const resultRows=rows.filter(r=>r.created_at<to);
   const studyEntry=['home_study','quest','study_direct'].includes(entry.surface);
   const core=resultRows.find(r=>r.event_type==='study_done');
   const exit=resultRows.find(r=>r.event_type==='flow_stop');
   const starts=resultRows.filter(r=>r.event_type==='round_start');
   const ends=resultRows.filter(r=>r.event_type==='round_end');
   // Match round identity, not event arrival order (analytics is best effort).
   // A start without its result is not evidence that a learner answered.
   const answeredRound=ends.some(r=>r.answered>0&&r.language===entry.language&&
    starts.some(x=>x.language===r.language&&x.step===r.step&&x.step_index===r.step_index));
   const mature=Date.parse(now.replace(' ','T')+'Z')-Date.parse(entry.created_at.replace(' ','T')+'Z')>=1800000;
   for(const f of [out.flow,out.languages[entry.language]?.flow].filter(Boolean)){
    f.entries++;bump(f.source,entry.surface);
    if(studyEntry)f.study_entries++;
    if(studyEntry&&core?.language===entry.language&&core.outcome==='complete'&&core.answered>0){f.study_completed_nonempty++;if(starts.length)f.continued_after_study++;if(answeredRound)f.answered_after_nonempty_study++;}
    if(core?.outcome==='empty')f.study_empty++;
    if(core?.outcome==='stop')f.study_stopped++;
    if(starts.length)f.any_round_started++;
    if(ends.some(r=>r.answered>0))f.any_round_answered++;
    if(exit){f.explicit_exit++;bump(f.stop_reasons,exit.outcome);}else if(mature)f.no_exit_observed++;else f.recent_open++;
    const finalOffer=resultRows.filter(r=>r.event_type==='offer').sort((a,b)=>b.step_index-a.step_index||b.created_at.localeCompare(a.created_at))[0];
    for(const r of resultRows.filter(r=>r.step)){
     const b=f.steps[r.step]||(f.steps[r.step]=stepBlank());
     if(r.event_type==='offer'){b.offers++;if(exit?.outcome==='checkpoint'&&r===finalOffer&&!resultRows.some(x=>x.event_type==='continue'&&x.step_index===r.step_index))b.exit_at_offer++;}
     if(r.event_type==='continue'){
      b.continues++;
      const offer=resultRows.find(x=>x.event_type==='offer'&&x.step===r.step&&x.step_index===r.step_index);
      if(offer){const seconds=(Date.parse(r.created_at.replace(' ','T')+'Z')-Date.parse(offer.created_at.replace(' ','T')+'Z'))/1000;
       if(seconds>=0&&seconds<=300){b.decision_samples++;b.decision_seconds_sum+=seconds;}}
     }
     if(r.event_type==='round_start'){b.starts++;if(!ends.some(x=>x.step_index===r.step_index&&x.step===r.step))b.started_without_end_observed++;}
     if(r.event_type==='round_end'){
      if(r.outcome==='complete')b.completed++;if(r.outcome==='stop')b.stopped++;if(r.outcome==='skip')b.skipped++;
      b.answered+=r.answered||0;if(r.correct!==null){b.graded+=r.answered||0;b.correct+=r.correct||0;}
     }
     if(r.event_type==='unavailable')b.unavailable++;
     if(r.event_type==='error')b.errors++;
    }
   }
  }
 }
 out.retention={definition:'Return on exact day after a matured active person-day; rolling 28-day cohort, not registration retention.',d1:ratio(...retention.d1),d7:ratio(...retention.d7)};
 const roundMinutes=b=>{b.minutes=Math.round(b.minutes*10)/10;};roundMinutes(out.sessions);Object.values(out.session_types).forEach(roundMinutes);Object.values(out.languages).forEach(x=>roundMinutes(x.sessions));
 for(const f of [out.flow,...Object.values(out.languages).map(x=>x.flow)]){
  f.continuation_after_nonempty_study=ratio(f.continued_after_study,f.study_completed_nonempty);
  f.answered_continuation_after_nonempty_study=ratio(f.answered_after_nonempty_study,f.study_completed_nonempty);
  for(const b of Object.values(f.steps))b.mean_decision_seconds=b.decision_samples?Math.round(b.decision_seconds_sum/b.decision_samples*10)/10:null;
 }
 return out;
}
export function reportWindow(data,from,to,now){
 return {current:summarizeCohort(data,from,to,now),previous:summarizeCohort(data,dayOffset(from,-7),from,now)};
}
export {dayOffset};
