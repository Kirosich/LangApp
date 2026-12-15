// User-supplied English word list, batch 8 (2026-12-15) -- same pattern as
// seed-vocab-en-reflective-2026-12-c..g.js: 'backlog' in every DB, run via
// scripts/for-each-db.js. Related but different words already in the deck
// (to reveal, overwhelmed) are not duplicates: revelation is the noun, and
// underwhelming means the opposite of overwhelmed.
import { db } from './db/index.js';

const EN_CARDS = [
  { term: 'revelation', translation_ru: 'откровение, открытие (неожиданное понимание); разоблачение', transcription: '/ˌrevəˈleɪʃən/', theme: 'абстракции', example_sentence: 'Seeing the numbers was a revelation for the whole team.', level: 'C1' },
  { term: 'dormant', translation_ru: 'спящий, бездействующий (о вулкане, таланте, аккаунте)', transcription: '/ˈdɔːrmənt/', theme: 'академическая/научная лексика', example_sentence: 'His old channel had been dormant for two years.', level: 'C1' },
  { term: 'anticipation', translation_ru: 'предвкушение, ожидание', transcription: '/ænˌtɪsɪˈpeɪʃən/', theme: 'эмоции', example_sentence: 'The fans waited in anticipation for the new album.', level: 'B2' },
  { term: 'enthrallment', translation_ru: 'очарованность, полная захваченность (чем-то)', transcription: '/ɪnˈθrɔːlmənt/', theme: 'эмоции', example_sentence: 'The audience listened in complete enthrallment.', level: 'C1' },
  { term: 'underwhelming', translation_ru: 'разочаровывающий, не впечатляющий (ниже ожиданий)', transcription: '/ˌʌndərˈwelmɪŋ/', theme: 'синонимы', example_sentence: 'After all the hype, the launch was underwhelming.', level: 'B2' },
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
