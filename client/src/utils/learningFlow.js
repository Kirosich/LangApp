export const FLOW_STEPS = [
  { type:'choice', title:'Узнать перевод', duration:'5 слов', session:'quiz_choice' },
  { type:'typing', title:'Вспомнить без вариантов', duration:'5 слов', session:'quiz_typing_reverse' },
  { type:'sentence', title:'Собрать предложение', duration:'3–5 заданий', session:'quiz_sentence' },
  { type:'phrase', title:'Составить свою фразу', duration:'1 предложение', session:'practice_phrase' },
  { type:'listening', title:'Понять на слух', duration:'5 слов', session:'quiz_listening' },
  { type:'grammar', title:'Закрепить грамматику', duration:'4 задания', session:'theory_drill' }
];
export const CONTEXT_STEP = {type:'context',title:'Вспомнить в новом контексте',duration:'до 5 слов',session:'context_check'};
const known = event => event.cardId && event.term;
const weak = event => event.correct === false || (event.kind === 'study' && (event.hintUsed || event.quality < 4));

export function focusCardIds(events) {
  const ordered = [...events.filter(weak).reverse(),...events.slice().reverse()];
  return [...new Set(ordered.filter(known).map(e=>e.cardId))].slice(0,20);
}
export function excludedCardIds(events,type) {
  return [...new Set(events.filter(e=>e.kind===type && e.cardId).map(e=>e.cardId))].slice(-100);
}
export function phraseCandidate(events) {
  const written = new Set(events.filter(e=>e.kind==='phrase').map(e=>e.cardId));
  const candidates = [...events.filter(e=>e.kind==='typing' && e.correct).reverse(),
    ...events.filter(e=>e.kind==='study' && e.direction==='recall' && !e.hintUsed && e.quality>=4).reverse(),
    ...events.slice().reverse()];
  return candidates.find(e=>known(e) && e.answerKind!=='alternate' && !written.has(e.cardId)) || null;
}
export function summarize(events) {
  const study = events.filter(e=>e.kind==='study'||e.kind==='master');
  const reviews = study.filter(e=>e.kind==='study');
  const recall = new Set(reviews.filter(e=>e.direction==='recall'&&!e.hintUsed&&e.quality>=4).map(e=>e.cardId)).size;
  const hinted = new Set(reviews.filter(e=>e.direction==='recall'&&e.hintUsed).map(e=>e.cardId)).size;
  const recognized = new Set(reviews.filter(e=>e.direction==='recognize'&&e.quality>=4).map(e=>e.cardId)).size;
  const quiz = Object.fromEntries(FLOW_STEPS.filter(s=>s.type!=='phrase').map(s=>{
    const rows=events.filter(e=>e.kind===s.type);
    return [s.type,{correct:rows.filter(e=>e.correct).length,total:rows.length}];
  }));
  const contexts=events.filter(e=>e.kind==='context'&&e.outcome!=='skipped');
  return { reviewed:study.length, recall,hinted,recognized,quiz,typingAlternates:events.filter(e=>e.kind==='typing'&&e.answerKind==='alternate').length,
    contexts:{correct:contexts.filter(e=>e.outcome==='target').length,total:contexts.length},
    phrases:events.filter(e=>e.kind==='phrase').length,
    total:study.length+Object.values(quiz).reduce((n,q)=>n+q.total,0)+contexts.length+events.filter(e=>e.kind==='phrase').length };
}
