// Read-only input backup, disposable output DB. No row content is printed.
import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
import {runMigrations} from '../db/migrate.js';
const backup=process.argv[2];
if(!backup)throw new Error('Usage: node scripts/check-guided-migration.mjs <backup.db>');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'guided-migration-'));
const file=path.join(dir,'test.db');
fs.copyFileSync(backup,file);
const db=new Database(file);
try {
 const tables=['cards','progress','review_log','study_sessions','writing_entries'];
 const snapshot=Object.fromEntries(tables.map(t=>[t,db.prepare('SELECT * FROM '+t+' ORDER BY rowid').all()]));
 const columns=Object.fromEntries(tables.map(t=>[t,db.prepare('PRAGMA table_info('+t+')').all().map(c=>'"'+c.name+'"').join(',')]));
 runMigrations(db);runMigrations(db);
 for(const t of tables){
   const after=db.prepare('SELECT '+columns[t]+' FROM '+t+' ORDER BY rowid').all();
   // Never include private row contents in an assertion failure.
   assert.ok(JSON.stringify(after)===JSON.stringify(snapshot[t]),t+' changed during migration');
 }
 assert.equal(db.pragma('quick_check',{simple:true}),'ok');
 for(const t of ['writing_focus','practice_phrases'])assert.equal(db.prepare('SELECT COUNT(*) AS n FROM '+t).get().n,0);
 console.log('Existing backup migration: all five data tables unchanged, new private tables empty, repeated migration and quick_check OK.');
} finally { db.close(); fs.rmSync(dir,{recursive:true,force:true}); }
