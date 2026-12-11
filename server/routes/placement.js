import { Router } from 'express';
import { db } from '../db/index.js';
import { levenshtein } from '../utils/levenshtein.js';

export const placementRouter = Router();

const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'];
const DEFAULT_BATCH = 50;

// Basic-vocabulary placement test (2026-12-09). Asks about placement
// cards (cards.placement = 1, e.g. seed-vocab-en-a1-core.js) one at a
// time, ru -> en. Since 2026-12-11 the client is a swipe deck (self-
// assessed "знаю"/"не знаю", the user asked for it over typing); a typed
// answer is still accepted and checked. Known marks the card mastered (known,
// counted in the vocabulary counter, never enters SRS); a wrong answer or
// "не знаю" leaves it in the backlog, where the drip -- easiest level
// first -- picks it up. Every card is asked once (placement_results).
// Mastering here deliberately gives no XP: it's knowledge the user already
// had, and hundreds of cards at once would inflate the level.

function normalize(text) {
  return String(text ?? '')
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .replace(/[.!?,;:]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^to /, '');
}

function isCorrect(answer, term) {
  const given = normalize(answer);
  const expected = normalize(term);
  if (!given) return false;
  if (given === expected) return true;
  // One-letter typo tolerance only for longer words, so cat/cut or
  // bad/bed don't pass for each other.
  return expected.length >= 4 && levenshtein(given, expected) <= 1;
}

// "b__" / "t____ y__": first letter of every word plus its length, so
// synonyms (big/large) can't be mistaken for a wrong answer.
function hintFor(term) {
  return normalize(term)
    .split(' ')
    .map((w) => w[0] + '_'.repeat(Math.max(w.length - 1, 0)))
    .join(' ');
}

// The example with the term blanked out; null if the base form isn't
// literally in the sentence (showing it would give the answer away).
function blankedSentence(term, sentence) {
  if (!sentence) return null;
  const base = normalize(term).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`(?<![A-Za-z])${base}(?![A-Za-z])`, 'gi');
  return re.test(sentence) ? sentence.replace(re, '___') : null;
}

placementRouter.get('/', (req, res) => {
  const { language } = req.query;
  if (!language) return res.status(400).json({ error: 'language is required' });
  const rows = db
    .prepare(
      `SELECT c.level,
              COUNT(*) AS total,
              SUM(CASE WHEN pr.card_id IS NOT NULL THEN 1 ELSE 0 END) AS tested,
              SUM(CASE WHEN pr.correct = 1 THEN 1 ELSE 0 END) AS known
       FROM cards c
       LEFT JOIN placement_results pr ON pr.card_id = c.id
       WHERE c.language = ? AND c.placement = 1
       GROUP BY c.level`
    )
    .all(language);
  const levels = LEVELS.map((level) => rows.find((r) => r.level === level))
    .filter(Boolean)
    .map((r) => ({ ...r, pending: r.total - r.tested }));
  res.json({ language, levels });
});

placementRouter.get('/batch', (req, res) => {
  const { language, level } = req.query;
  const size = Math.min(Math.max(Number(req.query.size) || DEFAULT_BATCH, 1), 100);
  if (!language || !level) return res.status(400).json({ error: 'language and level are required' });
  const cards = db
    .prepare(
      `SELECT c.id, c.term, c.translation_ru, c.theme, c.example_sentence FROM cards c
       WHERE c.language = ? AND c.level = ? AND c.placement = 1 AND c.mastered_at IS NULL
         AND NOT EXISTS (SELECT 1 FROM placement_results pr WHERE pr.card_id = c.id)
       ORDER BY RANDOM() LIMIT ?`
    )
    .all(language, level, size);
  res.json(
    cards.map((c) => ({
      id: c.id,
      prompt: c.translation_ru,
      theme: c.theme,
      hint: hintFor(c.term),
      sentence: blankedSentence(c.term, c.example_sentence)
    }))
  );
});

// { card_id, known } (swipe, self-assessed) or { card_id, answer } (typed;
// null/empty means "не знаю"). Returns the full card so a miss can be
// shown with its translation and example.
placementRouter.post('/answer', (req, res) => {
  const { card_id: cardId, answer, known } = req.body ?? {};
  const card = db
    .prepare('SELECT id, term, translation_ru, example_sentence, placement, mastered_at FROM cards WHERE id = ?')
    .get(cardId);
  if (!card || card.placement !== 1) return res.status(404).json({ error: 'Placement card not found' });
  if (db.prepare('SELECT 1 FROM placement_results WHERE card_id = ?').get(card.id)) {
    return res.status(409).json({ error: 'Already answered' });
  }

  const correct = typeof known === 'boolean' ? known : isCorrect(answer, card.term);
  db.transaction(() => {
    db.prepare('INSERT INTO placement_results (card_id, correct, answer) VALUES (?, ?, ?)').run(card.id, correct ? 1 : 0, answer ?? null);
    if (correct && !card.mastered_at) db.prepare(`UPDATE cards SET mastered_at = datetime('now') WHERE id = ?`).run(card.id);
  })();

  res.json({ correct, term: card.term, translation_ru: card.translation_ru, example_sentence: card.example_sentence });
});

// Undo the last swipe (a misfire): forget the result and, if it was
// "known", un-master the card -- the batch never includes cards that were
// mastered before the test, so mastered_at here always came from it.
placementRouter.post('/undo', (req, res) => {
  const { card_id: cardId } = req.body ?? {};
  const result = db.prepare('SELECT correct FROM placement_results WHERE card_id = ?').get(cardId);
  if (!result) return res.status(404).json({ error: 'No result to undo' });
  db.transaction(() => {
    db.prepare('DELETE FROM placement_results WHERE card_id = ?').run(cardId);
    if (result.correct) db.prepare('UPDATE cards SET mastered_at = NULL WHERE id = ?').run(cardId);
  })();
  res.json({ ok: true });
});
