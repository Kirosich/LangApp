import { Router } from 'express';
import { db } from '../db/index.js';
import { addWritingFocus,listWritingFocus,startWritingFocus,submitWritingFocus } from '../writingFocus.js';
export const writingFocusRouter=Router();
const send=(res,result)=>result.error?res.status(result.status).json({error:result.error}):res.json(result);
writingFocusRouter.get('/',(req,res)=>res.json(listWritingFocus(req.query.language==='kz'?'kz':'en')));
writingFocusRouter.post('/',(req,res)=>send(res,addWritingFocus(req.body?.source_type,req.body?.source_id,req.body?.topic_slug)));
writingFocusRouter.post('/:id/start',(req,res)=>send(res,startWritingFocus(Number(req.params.id))));
writingFocusRouter.post('/:id/submit',(req,res)=>send(res,submitWritingFocus(Number(req.params.id),req.body?.stage,req.body?.answers)));
writingFocusRouter.delete('/:id',(req,res)=>{
  db.prepare('DELETE FROM writing_focus WHERE id=?').run(Number(req.params.id));
  res.json({ok:true});
});
