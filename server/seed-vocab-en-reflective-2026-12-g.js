// User-supplied English word, batch 7 (2026-12-15) -- same pattern as
// seed-vocab-en-reflective-2026-12-c..f.js: 'backlog' in every DB, run via
// scripts/for-each-db.js. Not a duplicate: the deck has "far" (A1) and
// "furthermore", both different words.
import { db } from './db/index.js';

const EN_CARDS = [
  { term: 'furthest', translation_ru: 'самый дальний, дальше всего (far – further – furthest; также farthest); в переносном смысле — максимально', transcription: '/ˈfɜːðɪst/', theme: 'синонимы', example_sentence: 'This is the furthest I have ever travelled from home.', level: 'B1' },
];

function seed() {
  const existsStmt = db.prepare('SELECT id FROM cards WHERE language = ? AND lower(term) = lower(?)');
  const insertBacklog = db.prepare(
    `INSERT INTO cards (language, term, translation_ru, transcription, theme, example_sentence, level, status)
     VALUES ('en', @term, @translation_ru, @transcription, @theme, @example_sentence, @level, 'backlog')`
  );

  const skipped = [];
  let inserted = 0;
  db.transaction(() => {
    for (const card of EN_CARDS) {
      if (existsStmt.get('en', card.term)) {
        skipped.push(card.term);
        continue;
      }
      insertBacklog.run(card);
      inserted += 1;
    }
  })();

  console.log(`Inserted ${inserted} new backlog English cards (${EN_CARDS.length} candidates, ${skipped.length} already existed).`);
  if (skipped.length > 0) console.log('Skipped (already in DB):', skipped);
}

seed();
