import { test, after, before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import express from 'express';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'langapp-study-'));
process.env.DB_PATH = path.join(dir, 'synthetic.db');
process.env.TELEGRAM_BOT_TOKEN = '';
process.env.TELEGRAM_CHAT_ID = '';
const { primaryDb: db } = await import('../db/index.js');
const { cardsRouter } = await import('../routes/cards.js');
const app = express();
app.use(express.json());
app.use('/cards', cardsRouter);
let server, base;
before(async () => {
  await new Promise(resolve => { server = app.listen(0, '127.0.0.1', resolve); });
  base = 'http://127.0.0.1:' + server.address().port;
});
after(async () => {
  await new Promise(resolve => server.close(resolve));
  db.close();
  fs.rmSync(dir, { recursive: true, force: true });
});
function createCard(direction) {
  const id = Number(db.prepare("INSERT INTO cards(language,term,translation_ru,theme,status,direction) VALUES ('en','sample','example','test','active',?)").run(direction).lastInsertRowid);
  db.prepare('INSERT INTO progress(card_id) VALUES (?)').run(id);
  return id;
}
async function send(id, route, body) {
  const res = await fetch(base + '/cards/' + id + '/' + route, { method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify(body) });
  return {status:res.status, json: await res.json()};
}
function logs(id) {
  return db.prepare('SELECT rating,direction,hint_used,prompt_version FROM review_log WHERE card_id = ?').all(id);
}
test('recognize -> next recall cannot masquerade as independent recall', async () => {
  const id=createCard('recognize');
  assert.equal((await send(id,'direction',{direction:'recall'})).status,200);
  const body={quality:4,request_id:'first-press',asked_direction:'recognize',hint_used:false};
  const first=await send(id,'review',body);
  assert.equal(first.status,200);
  assert.deepEqual(logs(id),[{rating:3,direction:'recognize',hint_used:0,prompt_version:1}]);
  const progress=db.prepare('SELECT * FROM progress WHERE card_id=?').get(id);
  const xp=db.prepare('SELECT total_xp FROM user_stats WHERE id=1').get().total_xp;
  assert.deepEqual(await send(id,'review',body),first);
  assert.deepEqual(db.prepare('SELECT * FROM progress WHERE card_id=?').get(id),progress);
  assert.equal(db.prepare('SELECT total_xp FROM user_stats WHERE id=1').get().total_xp,xp);
  assert.equal(logs(id).length,1);
  assert.equal(db.prepare('SELECT direction FROM cards WHERE id=?').get(id).direction,'recall');
  const another=createCard('recall');
  assert.equal((await send(another,'review',body)).status,409);
  assert.equal(logs(another).length,0);
});
test('recall with a hint stays a hinted recall even after direction changed for next time', async()=>{
  const id=createCard('recall');
  assert.equal((await send(id,'direction',{direction:'recognize'})).status,200);
  assert.equal((await send(id,'review',{quality:5,request_id:'hinted-press',asked_direction:'recall',hint_used:true})).status,200);
  assert.deepEqual(logs(id),[{rating:3,direction:'recall',hint_used:1,prompt_version:1}]);
});
test('legacy request is not eligible evidence; malformed direction fails', async()=>{
  const id=createCard('recall');
  assert.equal((await send(id,'review',{quality:4,request_id:'bad',asked_direction:'other',hint_used:false})).status,400);
  assert.equal((await send(id,'review',{quality:4,request_id:'legacy',hint_used:false})).status,200);
  assert.deepEqual(logs(id),[{rating:3,direction:'recall',hint_used:0,prompt_version:null}]);
});
