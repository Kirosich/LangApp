import { db } from './db/index.js';
import { shuffle } from './utils/shuffle.js';

const tables={writing:'writing_entries',phrase:'practice_phrases'};
const safeId=n=>Number.isSafeInteger(n)&&n>0;
const failure=(status,error)=>({status,error});
const readJson=s=>s?JSON.parse(s):null;
const nowSql=()=>new Date().toISOString().slice(0,19).replace('T',' ');

export function addWritingFocus(sourceType, sourceId, slug) {
  if(!Object.hasOwn(tables,sourceType)||!safeId(sourceId)||typeof slug!=='string'||!slug.length||slug.length>100) return failure(400,'Выбери тему');
  return db.transaction(()=>{
    const source=db.prepare(`SELECT language,feedback FROM ${tables[sourceType]} WHERE id=?`).get(sourceId);
    if(!source||!source.feedback)return failure(404,'Сначала нужен разбор текста');
    const topic=db.prepare('SELECT id,title,slug FROM theory_topics WHERE slug=? AND language=?').get(slug,source.language);
    if(!topic)return failure(404,'Тема не найдена');
    const existing=db.prepare('SELECT id FROM writing_focus WHERE source_type=? AND source_id=? AND topic_slug=?').get(sourceType,sourceId,slug);
    if(existing)return {id:existing.id};
    const rows=db.prepare('SELECT id,prompt,correct_answer,distractors,explanation FROM theory_drills WHERE topic_id=?').all(topic.id);
    const seen=new Set(), usable=[];
    for(const row of shuffle(rows)){
      const prompt=row.prompt.trim().toLowerCase().replace(/\s+/g,' ');
      let distractors;try{distractors=JSON.parse(row.distractors)}catch{continue;}
      if(!Array.isArray(distractors)||!row.correct_answer||!prompt||seen.has(prompt))continue;
      const options=[...new Set([row.correct_answer,...distractors.filter(x=>typeof x==='string'&&x.trim())])];
      if(options.length<2)continue;
      seen.add(prompt);
      usable.push({id:row.id,prompt:row.prompt,options:shuffle(options),correct_answer:row.correct_answer,explanation:row.explanation,topic_slug:slug,topic_title:topic.title});
    }
    const n=Math.min(3,Math.floor(usable.length/2));
    if(n<2)return failure(409,'Для этой темы пока недостаточно разных упражнений');
    const {lastInsertRowid}=db.prepare(`INSERT INTO writing_focus(source_type,source_id,language,topic_slug,first_questions,recheck_questions)
      VALUES (?,?,?,?,?,?)`).run(sourceType,sourceId,source.language,slug,JSON.stringify(usable.slice(0,n)),JSON.stringify(usable.slice(n,n*2)));
    return {id:Number(lastInsertRowid)};
  })();
}
function statusFor(row) {
  if(row.recheck_at)return 'checked';
  if(!row.first_at)return 'practice';
  return row.due_at<=nowSql()?'recheck':'waiting';
}
const select=`SELECT f.*,t.title,datetime(f.first_at,'+7 days') AS due_at FROM writing_focus f
  LEFT JOIN theory_topics t ON t.slug=f.topic_slug AND t.language=f.language`;
export function listWritingFocus(language) {
  return db.prepare(select+' WHERE f.language=? ORDER BY f.id DESC').all(language).map(row=>({
    id:row.id,source_type:row.source_type,source_id:row.source_id,topic_slug:row.topic_slug,title:row.title||row.topic_slug,
    stage:statusFor(row),due_at:row.due_at,first_result:readJson(row.first_result),recheck_result:readJson(row.recheck_result)
  }));
}
export function startWritingFocus(id) {
  const row=db.prepare(select+' WHERE f.id=?').get(id);
  if(!row)return failure(404,'Задание не найдено');
  const stage=statusFor(row);
  if(stage!=='practice'&&stage!=='recheck')return failure(409,'Проверка пока недоступна');
  return {id:row.id,stage,title:row.title||row.topic_slug,drills:readJson(stage==='practice'?row.first_questions:row.recheck_questions)};
}
export function submitWritingFocus(id,stage,answers) {
  if(!['practice','recheck'].includes(stage)||!Array.isArray(answers))return failure(400,'Неверная сдача');
  return db.transaction(()=>{
    const row=db.prepare(select+' WHERE f.id=?').get(id);
    if(!row)return failure(404,'Задание не найдено');
    const first=stage==='practice';
    const previous=readJson(first?row.first_result:row.recheck_result);
    if(previous)return previous;
    if(statusFor(row)!==stage)return failure(409,'Проверка пока недоступна');
    const drills=readJson(first?row.first_questions:row.recheck_questions);
    if(answers.length!==drills.length)return failure(400,'Ответь на все вопросы');
    const map=new Map(answers.map(a=>[a?.id,a?.answer]));
    if(map.size!==drills.length||drills.some(d=>!d.options.includes(map.get(d.id))))return failure(400,'Неверный набор ответов');
    const result={correct:drills.filter(d=>map.get(d.id)===d.correct_answer).length,total:drills.length};
    if(first)db.prepare("UPDATE writing_focus SET first_result=?,first_at=datetime('now') WHERE id=?").run(JSON.stringify(result),id);
    else db.prepare("UPDATE writing_focus SET recheck_result=?,recheck_at=datetime('now') WHERE id=?").run(JSON.stringify(result),id);
    return result;
  })();
}
