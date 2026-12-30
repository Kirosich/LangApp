// Read-only, server-local, JSON output. No account names or free text.
import Database from 'better-sqlite3';
import path from 'node:path';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {getConsent,collectReportData,reportWindow,dayOffset} from '../analytics/report.js';
const defaultDB=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../data/app.db');
const file=process.env.DB_PATH||defaultDB;
const today=new Date().toISOString().slice(0,10);
const includeToday=process.argv.includes('--include-today');
const to=includeToday?dayOffset(today,1):today;
const from=dayOffset(to,-7);
const root=path.dirname(file);
const primary=new Database(file,{readonly:true,fileMustExist:true});
const users=[];
try{
 const ownerConsent=getConsent(primary,true);
 const owner=ownerConsent?reportWindow([collectReportData(primary,ownerConsent,from,to)],from,to):null;
 const files=primary.prepare('SELECT db_file FROM auth_users').all();
 for(const {db_file} of files){
  const candidate=path.resolve(root,db_file);
  if(!candidate.startsWith(root+path.sep)||!fs.existsSync(candidate))continue;
  let other;
  try{
   other=new Database(candidate,{readonly:true,fileMustExist:true});
   const consent=getConsent(other,false);
   if(consent)users.push(collectReportData(other,consent,from,to));
  }catch(e){console.error('Could not read one optional cohort database (no personal details).');}
  finally{other?.close();}
 }
 const aggregate=users.length>=3?reportWindow(users,from,to):null;
 const friends=aggregate?.current.people_with_activity>=3?{minimum:3,cohort_size:users.length,current:aggregate.current,previous:aggregate.previous.people_with_activity>=3?aggregate.previous:null}:{status:'insufficient_opted_in_active_cohort',minimum:3};
 console.log(JSON.stringify({schema_version:1,period:{from,to_exclusive:to,timezone:'UTC',includes_partial_today:includeToday},previous_period:{from:dayOffset(from,-7),to_exclusive:from},notes:['Session history is existing learning progress; flow events start at deployment/consent. Missing events are not proof of abandonment.','Answered continuation counts nonempty completed Study flows with matching round start and result containing at least one answer; missing result is unobserved, not confirmed abandonment.','Study scores are self-ratings, not independently graded recall. Context target and plausible alternatives are separate.','Friends: only explicit opt-in, aggregate only, minimum three consenting accounts; no names or texts.'],owner,friends},null,2));
}finally{primary.close();}
