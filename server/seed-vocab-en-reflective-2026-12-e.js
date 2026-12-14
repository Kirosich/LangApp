// User-supplied English word list, batch 5 (2026-12-14) -- same pattern as
// seed-vocab-en-reflective-2026-12-c/d.js: dictionary forms, spread over
// existing themes, 'backlog' in every DB. Run via scripts/for-each-db.js.
//
// Skipped as already in the deck: "labor" (to labor, batch d) and "yearn"
// (to yearn for). "Precision" is kept -- the deck only has the adjective
// "precise", a different word. User forms -> dictionary forms: blooms ->
// to bloom, epiphanies -> epiphany, lack of -> lack (of). "Papancha" is a
// Pali term from Buddhist psychology, so it is glossed as such.
import { db } from './db/index.js';

const EN_CARDS = [
  { term: 'immaculate', translation_ru: 'безупречный, идеально чистый', transcription: '/ɪˈmækjələt/', theme: 'синонимы', example_sentence: 'His mix sounded immaculate on every speaker.', level: 'C1' },
  { term: 'divine', translation_ru: 'божественный; (разг.) восхитительный', transcription: '/dɪˈvaɪn/', theme: 'синонимы', example_sentence: 'The chocolate cake was absolutely divine.', level: 'B2' },
  { term: 'to bloom', translation_ru: 'цвести, расцветать (и о людях)', transcription: null, theme: 'устойчивые метафоры и образные выражения', example_sentence: 'She started to bloom once she found the right team.', level: 'B2' },
  { term: 'inhalation', translation_ru: 'вдох, вдыхание', transcription: '/ˌɪnhəˈleɪʃən/', theme: 'академическая/научная лексика', example_sentence: 'Focus on each slow inhalation and exhalation.', level: 'C1' },
  { term: 'absence', translation_ru: 'отсутствие', transcription: '/ˈæbsəns/', theme: 'абстракции', example_sentence: 'In the absence of feedback, we guessed.', level: 'B2' },
  { term: 'papancha', translation_ru: 'папанча (пали): разрастание мыслей, ментальное «размножение» концепций (буддийская психология)', transcription: '/pəˈpɑːntʃə/', theme: 'эмоциональный интеллект и психология отношений', example_sentence: 'One small worry can turn into papancha — an endless chain of stories in the mind.', level: 'C1' },
  { term: 'epiphany', translation_ru: 'озарение, прозрение', transcription: '/ɪˈpɪfəni/', theme: 'абстракции', example_sentence: 'I had an epiphany in the shower about the new campaign.', level: 'C1' },
  { term: 'lack (of)', translation_ru: 'нехватка, отсутствие (чего-то); не хватать', transcription: null, theme: 'абстракции', example_sentence: 'The project failed because of a lack of time.', level: 'B2' },
  { term: 'precision', translation_ru: 'точность', transcription: '/prɪˈsɪʒən/', theme: 'абстракции', example_sentence: 'Editing a video takes patience and precision.', level: 'B2' },
  { term: 'merely', translation_ru: 'просто, всего лишь', transcription: '/ˈmɪəli/', theme: 'разговорные усилители и хеджирование', example_sentence: 'It was merely a suggestion, not an order.', level: 'B2' },
  { term: 'awe', translation_ru: 'благоговение, трепет (in awe — в восхищении)', transcription: '/ɔː/', theme: 'эмоции', example_sentence: 'We stood in awe at the top of the mountain.', level: 'C1' },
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
