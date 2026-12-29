import { Router } from 'express';
import { db } from '../db/index.js';
export const practicePhrasesRouter = Router();

practicePhrasesRouter.get('/', (req,res) => {
  const language = req.query.language === 'kz' ? 'kz' : 'en';
  res.json(db.prepare(`SELECT p.id,p.text,p.created_at,p.feedback,p.feedback_at,c.term,c.translation_ru
    FROM practice_phrases p JOIN cards c ON c.id=p.card_id
    WHERE p.language=? ORDER BY p.id DESC LIMIT 20`).all(language));
});
practicePhrasesRouter.post('/', (req,res) => {
  const { card_id, request_id } = req.body ?? {};
  const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
  if (!Number.isSafeInteger(card_id) || card_id <= 0 || !text || text.length > 600 ||
      typeof request_id !== 'string' || !request_id.length || request_id.length > 64) {
    return res.status(400).json({error:'Введите короткую фразу'});
  }
  const result = db.transaction(() => {
    const seen = db.prepare('SELECT id,card_id FROM practice_phrases WHERE request_id=?').get(request_id);
    if (seen) return seen.card_id === card_id ? {id:seen.id} : {status:409,error:'Ключ уже использован'};
    const card = db.prepare(`SELECT language FROM cards WHERE id=? AND (status='active' OR mastered_at IS NOT NULL)`).get(card_id);
    if (!card) return {status:404,error:'Карточка не найдена'};
    const {lastInsertRowid} = db.prepare('INSERT INTO practice_phrases(card_id,language,text,request_id) VALUES (?,?,?,?)')
      .run(card_id,card.language,text,request_id);
    return {id:Number(lastInsertRowid)};
  })();
  if (result.error) return res.status(result.status).json({error:result.error});
  // Writing a phrase is a production attempt, not an automatic correctness grade.
  res.json(result);
});
