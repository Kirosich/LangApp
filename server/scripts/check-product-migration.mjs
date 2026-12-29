import Database from 'better-sqlite3';
import {runMigrations} from '../db/migrate.js';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
const source=process.argv[2];if(!source)throw new Error('Usage: <backup.db>');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'product-migration-'));
const copy=path.join(dir,'test.db');fs.copyFileSync(source,copy);
const db=new Database(copy);
try{
 const tables=['cards','progress','review_log','study_sessions','writing_entries','writing_focus','practice_phrases','context_checks'];
 const existing=tables.filter(t=>db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(t));
 const cols=Object.fromEntries(existing.map(t=>[t,db.prepare('PRAGMA table_info('+t+')').all().map(c=>'\"'+c.name+'\"').join(',')]));
 const records=Object.fromEntries(existing.map(t=>[t,JSON.stringify(db.prepare('SELECT '+cols[t]+' FROM '+t+' ORDER BY rowid').all())]));
 runMigrations(db);runMigrations(db);
 for(const t of existing)assert.ok(records[t]===JSON.stringify(db.prepare('SELECT '+cols[t]+' FROM '+t+' ORDER BY rowid').all()),t+' changed');
 for(const t of tables.filter(t=>!existing.includes(t)))assert.equal(db.prepare('SELECT COUNT(*) AS n FROM '+t).get().n,0);
 for(const t of ['product_events','product_analytics_settings'])assert.equal(db.prepare('SELECT COUNT(*) AS n FROM '+t).get().n,0);
 assert.equal(db.pragma('quick_check',{simple:true}),'ok');
 console.log('Product migration: all pre-existing learning tables unchanged; analytics empty; quick_check OK.');
}finally{db.close();fs.rmSync(dir,{recursive:true,force:true});}
