// Private read-only founder report. Guitarism progress markers and BPM logs
// are self-recorded; they do not establish actual minutes, accuracy or mastery.
import Database from 'better-sqlite3';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const DAY=/^\d{4}-\d{2}-\d{2}$/;
const parse=(value,fallback)=>{try{return JSON.parse(value??'null')??fallback;}catch{return fallback;}};
const array=value=>{const v=parse(value,[]);return Array.isArray(v)?v:[];};
const record=value=>{const v=parse(value,{});return v&&typeof v==='object'&&!Array.isArray(v)?v:{};};
const median=values=>{if(!values.length)return null;const sorted=[...values].sort((a,b)=>a-b),i=Math.floor(sorted.length/2);return sorted.length%2?sorted[i]:(sorted[i-1]+sorted[i])/2;};
const shift=(date,days)=>{const d=new Date(date+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10);};
function validDate(date){return typeof date==='string'&&DAY.test(date)&&Number.isFinite(Date.parse(date))&&new Date(date+'T00:00:00Z').toISOString().slice(0,10)===date;}
export function reportGuitarProgress(row,today=new Date().toISOString().slice(0,10)){
  if(!validDate(today))throw new Error('today must be YYYY-MM-DD');
  if(!row)return {available:false,today};
  const states=record(row.statuses),days=[...new Set(array(row.days).filter(validDate))],logs=array(row.hist).filter(x=>x&&typeof x.id==='string'&&/^[a-z0-9~_-]{1,80}$/i.test(x.id)&&validDate(x.d)&&Number.isFinite(x.b)&&x.b>=30&&x.b<=260),reviews=record(row.rv);
  const start=shift(today,-7),prev=shift(today,-14),inRange=(d,lo,hi)=>d>=lo&&d<hi;
  const recent=logs.filter(x=>inRange(x.d,start,today)),prior=logs.filter(x=>inRange(x.d,prev,start));
  const counts={exercises:{done:0,prog:0},pieces:{done:0,prog:0},steps:{done:0,prog:0}};
  for(const [id,status] of Object.entries(states)){
    if(status!=='done'&&status!=='prog')continue;
    const kind=id.startsWith('sng-')?(id.includes('~')?'steps':'pieces'):'exercises';counts[kind][status]++;
  }
  const grouped=new Map();for(const x of [...recent,...prior]){if(!grouped.has(x.id))grouped.set(x.id,{recent:[],prior:[]});grouped.get(x.id)[x.d>=start?'recent':'prior'].push(x);}
  const summarizeLogs=rows=>{const bpm=rows.map(x=>x.b);return {logs:rows.length,days:new Set(rows.map(x=>x.d)).size,best_bpm:bpm.length?Math.max(...bpm):null,median_bpm:median(bpm)};};
  const tempo=[...grouped].map(([exercise_id,s])=>{
    const a=summarizeLogs(s.recent),b=summarizeLogs(s.prior);
    return {exercise_id,recent_logs:a.logs,prior_logs:b.logs,recent_days:a.days,prior_days:b.days,recent_best_bpm:a.best_bpm,prior_best_bpm:b.best_bpm,recent_median_bpm:a.median_bpm,prior_median_bpm:b.median_bpm};
  }).sort((a,b)=>b.recent_logs-a.recent_logs||a.exercise_id.localeCompare(b.exercise_id)).slice(0,12);
  let due=0,scheduled=0,reviewsRecorded=0;for(const value of Object.values(reviews)){if(!value||typeof value!=='object')continue;if(Number.isInteger(value.c)&&value.c>=0)reviewsRecorded+=value.c;if(!value.off&&validDate(value.due)){scheduled++;if(value.due<=today)due++;}}
  return {available:true,today,updated_at:row.updated_at,window:{start,end_exclusive:today},previous_window:{start:prev,end_exclusive:start},recorded_days_7:days.filter(d=>inRange(d,start,today)).length,previous_recorded_days_7:days.filter(d=>inRange(d,prev,start)).length,today_recorded:days.includes(today),marked_status:counts,tempo_logs_7:recent.length,previous_tempo_logs_7:prior.length,tempo_by_exercise:tempo,review_schedule:{scheduled,due,all_time_recorded_reviews:reviewsRecorded,definition:'Raw dated schedule entries, not the in-app due queue: excluded/superseded exercises and older unscheduled skills can differ.'},limitations:'Self-recorded status markers, calendar days and tempo (not necessarily clean performances). Neither completed markers nor a higher median/maximum BPM establishes mastery, and marked days are not measured practice minutes. Dates use recorded local day strings.'};
}
function main(){
  const file=process.env.DB_PATH||path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../data/app.db');
  const today=process.argv.find(arg=>arg.startsWith('--today='))?.slice(8)||new Date().toISOString().slice(0,10);
  const db=new Database(file,{readonly:true,fileMustExist:true});
  try{
    const row=db.prepare(`SELECT updated_at,json_extract(data_json,'$.s') AS statuses,json_extract(data_json,'$.days') AS days,json_extract(data_json,'$.hist') AS hist,json_extract(data_json,'$.rv') AS rv FROM app_progress WHERE app='guitarism' AND doc='main'`).get();
    console.log(JSON.stringify(reportGuitarProgress(row,today),null,2));
  }finally{db.close();}
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) main();
