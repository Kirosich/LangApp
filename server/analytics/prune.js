import Database from 'better-sqlite3';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {primaryDb} from '../db/index.js';
const defaultDB=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../data/app.db');
function prune(db){
 if(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='product_events'").get())
  db.prepare("DELETE FROM product_events WHERE created_at < datetime('now','-90 days')").run();
}
export function pruneProductEvents(){
 const root=path.dirname(process.env.DB_PATH||defaultDB);
 try{
  prune(primaryDb);
  for(const {db_file} of primaryDb.prepare('SELECT db_file FROM auth_users').all()){
   const file=path.resolve(root,db_file);
   if(!file.startsWith(root+path.sep))continue;
   let connection;
   try{connection=new Database(file,{fileMustExist:true});prune(connection);}
   catch{console.warn('Analytics retention: could not prune one database');}
   finally{connection?.close();}
  }
 }catch{console.warn('Analytics retention: pruning failed');}
}
export function startProductRetention(){
 // Defer until startup; no new account DB is created or migrated here.
 setTimeout(pruneProductEvents,1000).unref();
 setInterval(pruneProductEvents,24*60*60*1000).unref();
}
