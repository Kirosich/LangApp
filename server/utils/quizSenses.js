import { maskedPrompt, normalize } from './recallHint.js';
import { levenshtein } from './levenshtein.js';
import { reviewedEnglishReverse } from './englishReverseReview.js';

// Glosses are an explicit local dictionary, not a thesaurus. Preserve Cyrillic
// qualifiers ("ключ (от двери)" is not "ключ (источник)"). Expand the compact
// reflexive notation actually used in the deck: "возвращать(ся)" names both
// "возвращать" and "возвращаться". Latin-only gloss notes do not add a meaning.
export function russianSenseKeys(text) {
  const expanded = String(text ?? '')
    .toLowerCase().replace(/ё/g, 'е')
    .replace(/([а-я]+)\((ся|сь)\)/g, '$1 / $1$2')
    .replace(/\([^)]*\)/g, part => /[а-я]/.test(part) ? part : '')
    .split(/[,/](?![^()]*\))/)
    .map(part => part.trim().replace(/\s+/g, ' ').replace(/[.!?;:]+$/, ''))
    .filter(part => /[а-я]/.test(part));
  return [...new Set(expanded)];
}
export function senseGroup(language, key) { return `${language ?? ''}\u0000${key}`; }
export function overlaps(left, right) {
  return left.some(key => right.includes(key));
}

export function buildReverseQuestions(cards, dictionary) {
  const index = new Map();
  for (const card of dictionary) {
    for (const key of russianSenseKeys(card.translation_ru)) {
      const group = senseGroup(card.language,key);
      const entries = index.get(group) ?? [];
      entries.push(card);
      index.set(group, entries);
    }
  }
  const seen = new Set();
  const output = [];
  const englishTerms = [...new Set(dictionary.filter(c=>c.language==='en').map(c=>normalize(c.term)).filter(Boolean))];
  function nearWords(card) {
    if(card.language!=='en') return {};
    const t=normalize(card.term);
    return {known_near_words:englishTerms.filter(s=>s!==t && Math.abs(s.length-t.length)<=1 && levenshtein(s,t)===1)};
  }
  for (const card of cards) {
    const reviewed = reviewedEnglishReverse(card);
    if (reviewed) {
      const group = senseGroup(card.language,'reviewed:'+reviewed.group);
      if (seen.has(group)) continue;
      seen.add(group);
      // Keep this explicit, not inferred from an overlapping translation fragment.
      const accepted = reviewed.aliases.filter(t=>normalize(t)!==normalize(card.term)).map(term=>{
        const match=dictionary.find(o=>o.language==='en'&&normalize(o.term)===normalize(term));
        return {term,card_id:match?.id??null};
      });
      output.push({card_id:card.id,language:card.language,term:reviewed.prompt,
        transcription:null,theme:card.theme,expected_answer:card.term,accepted_answers:accepted,prompt_language:'ru',...nearWords(card)});
      continue;
    }
    const rawPrompt = String(card.translation_ru ?? '').replace(/\([^)]*\)/g, part => /[а-яё]/i.test(part) ? part : '').trim();
    let prompt = maskedPrompt(rawPrompt,card.term);
    const keys = russianSenseKeys(card.translation_ru).map(key => senseGroup(card.language,key));
    const promptKey = senseGroup(card.language, `prompt:${prompt.toLowerCase().trim().replace(/\s+/g,' ')}`);
    if (seen.has(promptKey) || keys.some(key => seen.has(key))) continue;
    seen.add(promptKey);
    keys.forEach(key => seen.add(key));
    const accepted = new Map();
    const target = normalize(card.term);
    for (const key of keys) for (const other of index.get(key) ?? []) {
      const value = normalize(other.term);
      if (value && value !== target && !accepted.has(value)) accepted.set(value, { term: other.term, card_id: other.id });
    }
    for(const other of accepted.values()) prompt=maskedPrompt(prompt,other.term);
    output.push({
      card_id: card.id, language: card.language, term: prompt,
      transcription: null, theme: card.theme, expected_answer: card.term,
      accepted_answers: [...accepted.values()], prompt_language: 'ru', ...nearWords(card)
    });
  }
  return output;
}
