import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import Database from 'better-sqlite3';
import express from 'express';
import {ensureNotificationSchema} from '../notifications/schema.js';
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'notifications-'));
process.env.DB_PATH=path.join(dir,'test.db');process.env.AUTH_USER='owner-test';process.env.TELEGRAM_BOT_TOKEN='';
const {primaryDb}=await import('../db/index.js');
const {notificationsRouter}=await import('../routes/notifications.js');
const {notifyUser,notifyLevelUp,notifyBadges}=await import('../notifications/service.js');
const app=express();app.use(express.json());app.use((req,res,next)=>{req.authUser=req.headers['x-synthetic-user'];next();});app.use('/notifications',notificationsRouter);
let server,base;
before(async()=>{await new Promise(r=>{server=app.listen(0,'127.0.0.1',r)});base='http://127.0.0.1:'+server.address().port+'/notifications';});
after(async()=>{await new Promise(r=>server.close(r));primaryDb.close();fs.rmSync(dir,{recursive:true,force:true});});
const call=async(user,suffix='',body)=>{const r=await fetch(base+suffix,{headers:{'x-synthetic-user':user,'content-type':'application/json'},...(body!==undefined?{method:'POST',body:JSON.stringify(body)}:{})});return {status:r.status,data:await r.json()};};

test('legacy migration preserves rows and is idempotent, not a fresh unread flood',()=>{
 const db=new Database(':memory:');db.exec(`CREATE TABLE app_notifications(id INTEGER PRIMARY KEY,username TEXT,text TEXT,path TEXT,created_at TEXT DEFAULT (datetime('now')),seen_at TEXT);
 INSERT INTO app_notifications(id,username,text,path,seen_at) VALUES(1,'a','old','/room/1',datetime('now')),(2,'a','unseen','/friends',NULL);`);
 ensureNotificationSchema(db);const a=db.prepare('SELECT * FROM app_notifications ORDER BY id').all();
 assert.equal(a.length,2);assert.equal(a[0].kind,'duel');assert.equal(a[0].read_at,a[0].seen_at);assert.equal(a[1].read_at,null);
 db.prepare("UPDATE app_notifications SET seen_at=datetime('now') WHERE id=2").run();ensureNotificationSchema(db);
 assert.equal(db.prepare('SELECT read_at FROM app_notifications WHERE id=2').get().read_at,null);db.close();
});
test('delivery does not mark read, marks are user scoped, and new events survive read-all',async()=>{
 const a=Number(notifyUser('alice','Example duel','/room/1',{kind:'duel'}));
 const b=Number(notifyUser('bob','Private notification','/friends',{kind:'friend'}));
 assert.equal((await call('alice')).data[0].kind,'duel');assert.deepEqual((await call('alice')).data,[]);
 const inbox=(await call('alice','/inbox')).data;assert.equal(inbox.unread,1);assert.equal(inbox.items[0].read_at,null);assert.equal(inbox.items[0].id,a);
 assert.equal((await call('bob','/read',{id:a})).data.unread,1);assert.equal((await call('alice','/inbox?limit=0')).data.unread,1);
 const c=Number(notifyUser('alice','New after snapshot','/progress',{kind:'badge'}));
 assert.equal((await call('alice','/read',{through_id:a})).data.unread,1);
 const after=(await call('alice','/inbox')).data;assert.equal(after.items[0].id,c);assert.equal(after.items[0].read_at,null);assert.ok(after.items[1].read_at);
 assert.equal((await call('bob','/inbox')).data.items[0].id,b);assert.equal((await call('alice','/read',{id:b})).data.unread,1);
 assert.equal((await call('alice','/read',{id:c})).data.unread,0);
 assert.equal((await call('alice','/read',{id:c,through_id:c})).status,400);
});
test('level and badge notifications are queued even with no Telegram configured',async()=>{
 notifyLevelUp(4);notifyBadges(['streak_7','streak_7','unknown']);
 const owner=(await call('owner-test','/inbox')).data;
 assert.deepEqual(owner.items.map(n=>n.kind),['badge','level']);assert.ok(owner.items.every(n=>n.path==='/progress'));
 assert.equal((await call('alice','/inbox')).data.items.some(n=>n.text.includes('Новый уровень')),false);
});
