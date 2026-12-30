import { levenshtein } from './levenshtein.js';

function acceptableAnswers(expected) {
  return String(expected ?? '').replace(/([а-яё]+)\((ся|сь)\)/gi,'$1 / $1$2').replace(/\([^)]*\)/g, '').split(/[,/]/).map(s=>s.trim()).filter(Boolean);
}
export function normalizeTarget(text) {
  return String(text ?? '').toLowerCase().trim().replace(/[’`]/g,"'")
    .replace(/[.!?,;:]+$/g,'').replace(/\s+/g,' ').replace(/^to /,'');
}
// In reverse translation, an exact documented synonym is a valid answer but
// not evidence that the particular target card was recalled. Typos remain
// distinct, and only the target gets fuzzy matching.
export function evaluateTypingAnswer(question,value,strictTarget=false) {
  const reverse = question.prompt_language === 'ru';
  const canonical = strictTarget || reverse ? normalizeTarget : text=>String(text).trim().toLowerCase();
  const expected = acceptableAnswers(question.expected_answer).map(canonical);
  const input = canonical(value);
  if (input && expected.includes(input)) return { outcome:'correct', correct:true };
  if (input && reverse) {
    const alternate = (question.accepted_answers??[]).find(item=>canonical(item.term)===input);
    if (alternate) return { outcome:'alternate', correct:true, alternate };
  }
  const bestDistance = Math.min(...expected.map(alt=>levenshtein(input,alt)));
  const allowTypo = !strictTarget || expected.some(alt=>alt.length>=4 && levenshtein(input,alt)===1);
  if (input && bestDistance===1 && allowTypo) return { outcome:'typo', correct:!strictTarget };
  return { outcome:'incorrect',correct:false };
}
