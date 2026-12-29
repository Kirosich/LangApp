import { Router } from 'express';
import { db } from '../db/index.js';
import { normalize } from '../utils/recallHint.js';
import { CONTEXTS } from '../contextCheck/contexts.js';

export const contextCheckRouter = Router();
const byKey = new Map(CONTEXTS.map(c => [c.key, c]));
const bySense = new Map(CONTEXTS.map(c => [c.term + '\0' + c.translation, c]));

function eligible() {
  // The latest Study review must be 7+ days old, successful and independently
  // recalled. We cannot prove no intervening choice quiz: the measure is since
  // the latest recorded Study review, not a claim about zero exposure.
  const rows = db.prepare(`
    SELECT c.id AS card_id, c.term, c.translation_ru, r.id AS review_id
    FROM cards c JOIN review_log r ON r.id = (
      SELECT id FROM review_log WHERE card_id = c.id
      ORDER BY julianday(reviewed_at) DESC, id DESC LIMIT 1
    )
    WHERE c.language = 'en' AND r.prompt_version = 1
      AND r.direction = 'recall' AND r.hint_used = 0 AND r.rating IN (3,4)
      AND julianday(r.reviewed_at) <= julianday('now','-7 days')
    ORDER BY julianday(r.reviewed_at), r.id
  `).all();
  const attempts = new Map(db.prepare('SELECT * FROM context_checks').all().map(a => [a.context_key, a]));
  const seen = new Set();
  return rows.flatMap(row => {
    const context = bySense.get(row.term + '\0' + row.translation_ru);
    if (!context || seen.has(context.key)) return [];
    const a = attempts.get(context.key);
    // A previously displayed example is never recycled as a new context.
    if (a && (a.answered_at || a.review_id !== row.review_id || a.card_id !== row.card_id)) return [];
    seen.add(context.key);
    return [{ row, context, attempt:a }];
  });
}
function result(a) {
  const c = byKey.get(a.context_key);
  return { id:a.id, outcome:a.outcome, expected:c.targets[0], translation:c.translation,
    sentence:c.sentence.replace('___',c.targets[0]) };
}
contextCheckRouter.get('/available', (req,res) => res.json({ count:eligible().length }));
contextCheckRouter.get('/summary', (req,res) => {
  const counts = db.prepare(`SELECT outcome, COUNT(*) AS n FROM context_checks
    WHERE answered_at IS NOT NULL GROUP BY outcome`).all();
  const summary = {target:0, alternate:0, other:0, skipped:0};
  for (const {outcome,n} of counts) summary[outcome] = n;
  res.json(summary);
});
contextCheckRouter.post('/next', (req,res) => {
  const question = db.transaction(() => {
    const candidates = eligible();
    // An unfinished question is resumed rather than leaking new unseen examples
    // when the request is retried or the user leaves halfway through.
    const candidate = candidates.find(c => c.attempt) || candidates[0];
    if (!candidate) return null;
    const { row, context, attempt } = candidate;
    const id = attempt?.id ?? Number(db.prepare(
      'INSERT INTO context_checks(card_id,review_id,context_key) VALUES (?,?,?)'
    ).run(row.card_id,row.review_id,context.key).lastInsertRowid);
    return { id, sentence: context.sentence };
  })();
  res.json({ question });
});
contextCheckRouter.post('/:id/answer', (req,res) => {
  const id = Number(req.params.id);
  const answer = req.body?.answer;
  if (!Number.isInteger(id) || typeof answer !== 'string' || answer.length > 150) {
    return res.status(400).json({error:'Некорректный ответ'});
  }
  const output = db.transaction(() => {
    const a = db.prepare('SELECT * FROM context_checks WHERE id=?').get(id);
    if (!a || !byKey.has(a.context_key)) return {status:404,error:'Вопрос не найден'};
    if (a.answered_at) return {data:result(a)};
    if (!eligible().some(c => c.attempt?.id === a.id)) {
      return {status:409,error:'Слово уже повторялось после выдачи. Выбери следующее задание.'};
    }
    const c = byKey.get(a.context_key), given = normalize(answer);
    const outcome = !given ? 'skipped' : c.targets.some(t=>normalize(t)===given) ? 'target'
      : c.alternatives.some(t=>normalize(t)===given) ? 'alternate' : 'other';
    // Pilot is measurement only. A plausible synonym must never push FSRS back.
    db.prepare("UPDATE context_checks SET answer=?, outcome=?, answered_at=datetime('now') WHERE id=? AND answered_at IS NULL")
      .run(answer.trim(),outcome,id);
    return {data:result({...a,outcome})};
  })();
  if (output.error) return res.status(output.status).json({error:output.error});
  res.json(output.data);
});
