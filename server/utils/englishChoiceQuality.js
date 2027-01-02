import { ENGLISH_CHOICE_PILOT } from './englishChoicePilot.js';
import { EN_FAMILIES, EN_FAMILY_SIZES } from './englishSemanticFamilies.js';
import {unsafeBarePair} from './englishDistractorRisks.js';
import { normalize } from './recallHint.js';
import { shuffle } from './shuffle.js';

// For distractor EXCLUSION only, not evidence that any two senses are equivalent.
// An uncertain overlapping meaning is safer to omit than label wrong.
export function conservativeGlossKeys(text) {
  return [...new Set(String(text??'').toLowerCase().replace(/ё/g,'е')
    .replace(/([а-я]+)\((ся|сь)\)/g,'$1 / $1$2')
    .replace(/\([^)]*\)/g,'').split(/[,/;]/)
    .map(s=>s.trim().replace(/\s+/g,' ').replace(/[.!?;:]+$/,'')).filter(Boolean))];
}
const intersect=(a,b)=>a.some(x=>b.includes(x));
function familyTags(card){
 const entry=EN_FAMILIES[card.term.trim().toLowerCase().replace(/’/g,"'")];
 return entry?.[0]===card.translation_ru?entry[1]:[];
}
function familyScore(a,b){
 const common=a.filter(id=>b.includes(id));
 return common.length?Math.max(...common.map(id=>10+Math.max(0,20-(EN_FAMILY_SIZES[id]??20)))):0;
}
const rankLevel=l=>['A1','A2','B1','B2','C1','C2'].indexOf(l);
function grammaticalClass(card){
  if(/^to\s/i.test(card.term))return 'verb';
  if(/^(a|an)\s/i.test(card.term))return 'noun';
  if(card.theme==='прилагательные')return 'adjective';
  if(card.theme==='глаголы'||card.theme==='точные глаголы')return 'verb';
  if(card.theme==='служебные слова')return 'function';
  const first=conservativeGlossKeys(card.translation_ru)[0]??'';
  if(/^[а-я]+(?:ться|тись|чься|ть|ти|чь)(?:\s|$)/i.test(first))return 'verb';
  if(/^[а-я]+(?:ый|ий|ой|ая|яя|ое|ее|ые|ие)$/i.test(first))return 'adjective';
  if(/^[a-z]+ly$/i.test(card.term.trim()))return 'adverb';
  if(/^[a-z][a-z0-9'-]*(?:\s+[a-z][a-z'-]*)*$/i.test(card.term.trim()) && !/^(?:in|as|by|on|at|with|for|of|if|more|less|so|that|not|how)\s/i.test(card.term))return 'noun';
  return null;
}
export function makeEnglishChoice(card, dictionary, contextual=true, randomize=shuffle) {
  const profile=ENGLISH_CHOICE_PILOT[card.term.trim().toLowerCase()];
  if(contextual&&profile&&profile.sourceGloss===card.translation_ru){
    return {card_id:card.id,language:'en',term:card.term,theme:card.theme,
      context_sentence:profile.sentence,contrast_note:profile.note,
      options:randomize([profile.sense,...profile.distractors]),correct_answer:profile.sense,
      quality_kind:'reviewed_context'};
  }
  const original=conservativeGlossKeys(card.translation_ru), pos=grammaticalClass(card), level=rankLevel(card.level), families=familyTags(card);
  const seen=new Set([card.translation_ru.trim().toLowerCase()]);
  const eligible=dictionary.filter(c=>c.language==='en'&&c.id!==card.id
    &&normalize(c.term)!==normalize(card.term)&&c.translation_ru?.trim()
    &&!intersect(original,c.glossKeys??conservativeGlossKeys(c.translation_ru))&&!unsafeBarePair(card.term,c.term));
  const score=c=>{
    const theirPos=Object.hasOwn(c,"pos") ? c.pos : grammaticalClass(c), rank=rankLevel(c.level);
    const samePos=pos&&theirPos===pos, mismatch=pos&&theirPos&&theirPos!==pos;
    const lengthPenalty=Math.min(8,Math.abs(card.translation_ru.length-c.translation_ru.length)/8);
    const polyPenalty=card.translation_ru.includes(';')!==c.translation_ru.includes(';')?3:0;
    if(mismatch)return -100;
    return familyScore(families,c.families??familyTags(c))+(c.theme===card.theme?8:0)+(samePos?5:0)-(mismatch?20:0)+(level>=0&&rank>=0?Math.max(0,3-Math.abs(rank-level)):0)-lengthPenalty-polyPenalty;
  };
  const ranked=randomize(eligible).map(c=>({c,quality:score(c)})).sort((a,b)=>b.quality-a.quality);
  const distractors=[];
  const hasRelated=ranked.some(({c,quality})=>quality>=5&&familyScore(families,c.families??familyTags(c))>0);
  for (const {c,quality} of ranked){
    const k=c.translation_ru.trim().toLowerCase();
    if(seen.has(k))continue;
    // Do not let overlapping variants distract *from each other*, either.
    if(distractors.some(d=>intersect(d.glossKeys??conservativeGlossKeys(d.translation_ru),c.glossKeys??conservativeGlossKeys(c.translation_ru))||unsafeBarePair(d.term,c.term)))continue;
    // Prefer near-theme or same-class candidates; no unrelated padding if at least two options exist.
    if(quality<5 || (hasRelated && !familyScore(families,c.families??familyTags(c))))continue;
    distractors.push(c);seen.add(k);
    if(distractors.length===3)break;
  }
  return {card_id:card.id,language:'en',term:card.term,theme:card.theme,
    options:randomize([card.translation_ru,...distractors.map(c=>c.translation_ru)]),correct_answer:card.translation_ru,
    quality_kind:distractors.length&&distractors.every(c=>familyScore(families,c.families??familyTags(c))>0)?'semantic_family':'theme_fallback'};
}
export function prepareEnglishChoiceDictionary(cards){
 return cards.map(c=>({...c,glossKeys:conservativeGlossKeys(c.translation_ru),pos:grammaticalClass(c),families:familyTags(c)}));
}
