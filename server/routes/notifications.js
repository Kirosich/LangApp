import { Router } from 'express';
import { primaryDb } from '../db/index.js';

export const notificationsRouter=Router();
const columns='id,text,path,kind,created_at,read_at';
const prune=()=>primaryDb.prepare(`DELETE FROM app_notifications WHERE created_at < datetime('now','-30 days')`).run();
const unread=me=>primaryDb.prepare(`SELECT COUNT(*) AS n FROM app_notifications WHERE username=? AND read_at IS NULL AND created_at>=datetime('now','-30 days')`).get(me).n;
notificationsRouter.use((req,res,next)=>{
  if (!req.authUser) return res.status(401).json({error:'Unauthorized'});
  next();
});

// Old poll contract stays an array. Delivery is independent of reading:
// a popup that disappears or a lost HTTP response still leaves an unread inbox row.
notificationsRouter.get('/',(req,res)=>{
  const me=req.authUser;
  const rows=primaryDb.transaction(()=>{
    prune();
    const list=primaryDb.prepare(`SELECT ${columns} FROM app_notifications WHERE username=? AND seen_at IS NULL ORDER BY id LIMIT 10`).all(me);
    if(list.length) primaryDb.prepare(`UPDATE app_notifications SET seen_at=datetime('now') WHERE username=? AND id<=? AND seen_at IS NULL`).run(me,list.at(-1).id);
    return list;
  })();
  res.json(rows);
});
notificationsRouter.get('/inbox',(req,res)=>{
  const me=req.authUser;
  const limit=req.query.limit==='0'?0:Math.max(1,Math.min(50,parseInt(req.query.limit,10)||50));
  const items=limit?primaryDb.prepare(`SELECT ${columns} FROM app_notifications WHERE username=? AND created_at>=datetime('now','-30 days') ORDER BY id DESC LIMIT ?`).all(me,limit):[];
  res.json({items,unread:unread(me)});
});
notificationsRouter.post('/read',(req,res)=>{
  const me=req.authUser;
  const {id,through_id}=req.body??{};
  const valid=n=>Number.isSafeInteger(n)&&n>0;
  if ((valid(id)?1:0)+(valid(through_id)?1:0)!==1 || (id!=null&&!valid(id)) || (through_id!=null&&!valid(through_id))) return res.status(400).json({error:'Укажи одно уведомление или границу прочитанного'});
  const compare=valid(id)?'=':'<=';
  // Compare operator and fields are server constants; arbitrary user IDs
  // can never read/modify another person's rows, even in a mixed request.
  primaryDb.prepare(`UPDATE app_notifications SET read_at=COALESCE(read_at,datetime('now')),seen_at=COALESCE(seen_at,datetime('now')) WHERE username=? AND id${compare}?`).run(me,valid(id)?id:through_id);
  res.json({unread:unread(me)});
});
