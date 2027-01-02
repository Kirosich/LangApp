import { levenshtein } from './levenshtein.js';
import { englishForwardAnswers } from './englishGloss.js';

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
  const englishForward=question.language==='en' && question.prompt_language==='en';
  const canonical = strictTarget || reverse ? normalizeTarget : englishForward ? text=>String(text).trim().toLowerCase().replace(/ё/g,'е').replace(/[.!?]+$/,'').replace(/\s+/g,' ') : text=>String(text).trim().toLowerCase();
  const englishReverse=question.language==='en' && reverse;
  const normalizeEnglishTerm=text=>normalizeTarget(String(text??'').replace(/\(([^()]*)\)/g,'$1'));
  const expected = (englishForward ? englishForwardAnswers(question.expected_answer) : englishReverse
    ? [...acceptableAnswers(question.expected_answer),String(question.expected_answer??'').replace(/\(([^()]*)\)/g,'$1')]
    : acceptableAnswers(question.expected_answer)).map(canonical);
  const canonicalInput=englishReverse?normalizeEnglishTerm:canonical;
  const input = canonicalInput(value);
  if (input && expected.includes(input)) return { outcome:'correct', correct:true };
  if (input && reverse) {
    const alternate = (question.accepted_answers??[]).find(item=>canonical(item.term)===input);
    if (alternate) return { outcome:'alternate', correct:true, alternate };
  }
  // An actual different dictionary word is not a spelling slip. Exact
  // accepted synonyms have already been handled above.
  if(question.language==='en' && reverse && (question.known_near_words??[]).some(w=>canonical(w)===input))
    return { outcome:'incorrect',correct:false };
  const bestDistance = Math.min(...expected.map(alt=>levenshtein(input,alt)));
  const allowTypo = (!strictTarget && question.language!=='en') || expected.some(alt=>alt.length>=4 && levenshtein(input,alt)===1);
  if (input && bestDistance===1 && allowTypo) return { outcome:'typo', correct:!strictTarget && question.language!=='en' };
  return { outcome:'incorrect',correct:false };
}
