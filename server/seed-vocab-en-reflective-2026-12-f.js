// User-supplied English word list, batch 6 (2026-12-15) -- same pattern as
// seed-vocab-en-reflective-2026-12-c..e.js: dictionary forms, spread over
// existing themes, 'backlog' in every DB. Run via scripts/for-each-db.js.
// No duplicates in the deck. User forms -> dictionary forms: flourishing ->
// to flourish, prune -> to prune, vistas -> vista.
import { db } from './db/index.js';

const EN_CARDS = [
  { term: 'to foster', translation_ru: 'развивать, взращивать, поощрять; (foster child) приёмный ребёнок', transcription: '/ˈfɒstər/', theme: 'точные глаголы', example_sentence: 'Good managers foster trust in their team.', level: 'C1' },
  { term: 'to flourish', translation_ru: 'процветать, расцветать', transcription: '/ˈflʌrɪʃ/', theme: 'точные глаголы', example_sentence: 'Small businesses flourish when the community supports them.', level: 'C1' },
  { term: 'to prune', translation_ru: 'обрезать (ветки); сокращать лишнее', transcription: '/pruːn/', theme: 'устойчивые метафоры и образные выражения', example_sentence: 'We need to prune the list down to five ideas.', level: 'C1' },
  { term: 'prematurely', translation_ru: 'преждевременно', transcription: '/ˌpriːməˈtʃʊəli/', theme: 'академическая/научная лексика', example_sentence: 'Don\'t celebrate prematurely — the deal isn\'t signed yet.', level: 'C1' },
  { term: 'vista', translation_ru: 'вид, панорама; перспектива (новые горизонты)', transcription: '/ˈvɪstə/', theme: 'устойчивые метафоры и образные выражения', example_sentence: 'Learning English opened up a new vista of opportunities.', level: 'C1' },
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
