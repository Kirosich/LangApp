import { Router } from 'express';
import { db } from '../db/index.js';
export const appearanceRouter=Router();
const ACCENTS=new Set(['indigo','rose','ocean','mint','amber']);
function getAppearance(){
  const row=db.prepare("SELECT data_json FROM app_progress WHERE app='langapp' AND doc='appearance'").get();
  try{const accent=JSON.parse(row?.data_json??'{}').accent;return {accent:ACCENTS.has(accent)?accent:'indigo'};}catch{return {accent:'indigo'};}
}
// Fixed allowlisted appearance document, in the authenticated user's own DB.
// No username or arbitrary CSS accepted from clients.
appearanceRouter.get('/',(req,res)=>res.json(getAppearance()));
appearanceRouter.put('/',(req,res)=>{
  const accent=req.body?.accent;
  if(!ACCENTS.has(accent))return res.status(400).json({error:'Неизвестная цветовая тема'});
  db.prepare(`INSERT INTO app_progress(app,doc,data_json,rev) VALUES('langapp','appearance',?,1)
    ON CONFLICT(app,doc) DO UPDATE SET data_json=excluded.data_json,rev=app_progress.rev+1,updated_at=datetime('now')`).run(JSON.stringify({accent}));
  res.json({accent});
});
