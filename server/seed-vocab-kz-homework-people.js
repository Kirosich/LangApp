// Homework vocabulary (2026-09-14): 4 of the 10 words in the assignment's
// word list already exist in the deck (көрші, әріптес, туыс, маман -- all
// active) and were skipped. Added straight to 'active', not backlog: this
// is a specific homework assignment with a 24-hour deadline, not a bulk
// import, matching the same "study this now" logic the manual add-card
// form uses (see cards.js POST /).
import { db } from './db/index.js';

const KZ_CARDS = [
  { term: 'жау', translation_ru: 'враг', transcription: null, theme: 'человек и общение', example_sentence: 'Ол менің жауым емес, ол — менің көршім.', level: 'B1' },
  { term: 'қонақ', translation_ru: 'гость', transcription: 'қ — твёрдое, из глубины горла', theme: 'человек и общение', example_sentence: 'Бүгін бізге қонақ келеді.', level: 'A2' },
  { term: 'таныс', translation_ru: 'знакомый', transcription: null, theme: 'человек и общение', example_sentence: 'Ол — менің ескі танысым.', level: 'A2' },
  { term: 'қазақ', translation_ru: 'казах', transcription: 'қ — твёрдое "к" из глубины горла', theme: 'общество и идентичность', example_sentence: 'Менің досым — қазақ.', level: 'A2' },
  { term: 'орыс', translation_ru: 'русский', transcription: null, theme: 'общество и идентичность', example_sentence: 'Ол орыс, бірақ қазақша жақсы сөйлейді.', level: 'A2' },
  { term: 'семіз', translation_ru: 'толстый', transcription: null, theme: 'качества', example_sentence: 'Мысығым өте семіз.', level: 'A2' },
];

function seed() {
  const existsStmt = db.prepare('SELECT id FROM cards WHERE language = ? AND term = ?');
  const insertCard = db.prepare(
    `INSERT INTO cards (language, term, translation_ru, transcription, theme, example_sentence, level, status, activated_at)
     VALUES ('kz', @term, @translation_ru, @transcription, @theme, @example_sentence, @level, 'active', datetime('now'))`
  );
  const insertProgress = db.prepare('INSERT INTO progress (card_id) VALUES (?)');

  const skipped = [];
  let inserted = 0;
  const insertAll = db.transaction((items) => {
    for (const card of items) {
      if (existsStmt.get('kz', card.term)) {
        skipped.push(card.term);
        continue;
      }
      const info = insertCard.run(card);
      insertProgress.run(info.lastInsertRowid);
      inserted += 1;
    }
  });

  insertAll(KZ_CARDS);
  console.log(`Inserted ${inserted} new active Kazakh cards (${KZ_CARDS.length} candidates, ${skipped.length} already existed).`);
  if (skipped.length > 0) console.log('Skipped (already in DB):', skipped);
}

seed();
