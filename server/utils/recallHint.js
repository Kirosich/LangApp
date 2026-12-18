import { levenshtein } from './levenshtein.js';

// Shared by the placement test and Study's recall direction (RU -> EN):
// the prompt shows the translation plus the English word's shape, so a
// synonym (big/large) can't be mistaken for "not remembered".

export function normalize(text) {
  return String(text ?? '')
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .replace(/[.!?,;:]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^to /, '');
}

export function isCorrect(answer, term) {
  const given = normalize(answer);
  const expected = normalize(term);
  if (!given) return false;
  if (given === expected) return true;
  // One-letter typo tolerance only for longer words, so cat/cut or
  // bad/bed don't pass for each other.
  return expected.length >= 4 && levenshtein(given, expected) <= 1;
}

// "b__" / "t____ y__": first letter of every word plus its length.
export function hintFor(term) {
  return normalize(term)
    .split(' ')
    .map((w) => w[0] + '_'.repeat(Math.max(w.length - 1, 0)))
    .join(' ');
}

// The example with the term blanked out; null if the base form isn't
// literally in the sentence (showing it would give the answer away).
export function blankedSentence(term, sentence) {
  if (!sentence) return null;
  const base = normalize(term).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`(?<![A-Za-z])${base}(?![A-Za-z])`, 'gi');
  return re.test(sentence) ? sentence.replace(re, '___') : null;
}
