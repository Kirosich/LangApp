import {Router} from 'express';
import {db,isPrimaryContext} from '../db/index.js';
import {analyticsPreference,setAnalyticsPreference,recordProductEvent} from '../analytics/events.js';
export const productAnalyticsRouter=Router();
productAnalyticsRouter.get('/settings',(req,res)=>res.json(analyticsPreference(db,isPrimaryContext())));
productAnalyticsRouter.put('/settings',(req,res)=>{
 if(typeof req.body?.enabled!=='boolean'||Object.keys(req.body).length!==1)return res.status(400).json({error:'Invalid setting'});
 res.json(setAnalyticsPreference(db,req.body.enabled));
});
productAnalyticsRouter.post('/event',(req,res)=>{
 const r=recordProductEvent(db,req.body,isPrimaryContext());
 res.sendStatus(r.status);
});
