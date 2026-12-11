// User-supplied English word list, batch 4 (2026-12-11) -- same pattern
// as seed-vocab-en-reflective-2026-12-c.js: dictionary forms, spread over
// existing themes, 'backlog' in every DB (the user asked for "на склад").
// Run via scripts/for-each-db.js.
//
// The user's inflected forms are stored as dictionary forms (laboring ->
// to labor, lures -> to lure, absolves -> to absolve); "sealed" is kept as
// the adjective/participle. "Assumption" was skipped in batch c as covered
// by "to make an assumption", but the user sent it again, so it gets its
// own card this time.
import { db } from './db/index.js';

const EN_CARDS = [
  { term: 'glorious', translation_ru: 'великолепный, славный', transcription: '/ˈɡlɔːriəs/', theme: 'синонимы', example_sentence: 'We had a glorious week by the sea.', level: 'B2' },
  { term: 'assumption', translation_ru: 'предположение, допущение', transcription: '/əˈsʌmpʃən/', theme: 'аргументация', example_sentence: 'Your plan is built on a wrong assumption.', level: 'B2' },
  { term: 'sealed', translation_ru: 'запечатанный, герметичный; окончательно решённый', transcription: null, theme: 'устойчивые сочетания', example_sentence: 'The deal is signed and sealed.', level: 'B2' },
  { term: 'consciousness', translation_ru: 'сознание; осознанность', transcription: '/ˈkɒnʃəsnəs/', theme: 'академическая/научная лексика', example_sentence: 'He lost consciousness for a few seconds.', level: 'C1' },
  { term: 'to labor', translation_ru: 'трудиться (тяжело); корпеть (брит. labour)', transcription: '/ˈleɪbər/', theme: 'точные глаголы', example_sentence: 'They labor for hours over every single frame.', level: 'C1' },
  { term: 'naivety', translation_ru: 'наивность (также naïveté)', transcription: '/naɪˈiːvəti/', theme: 'эмоциональный интеллект и психология отношений', example_sentence: 'His naivety made him easy to fool.', level: 'C1' },
  { term: 'to lure', translation_ru: 'заманивать; (lure) приманка', transcription: '/lʊr/', theme: 'точные глаголы', example_sentence: 'Free trials lure customers in.', level: 'C1' },
  { term: 'to absolve', translation_ru: 'снимать вину, освобождать (от ответственности)', transcription: '/əbˈzɒlv/', theme: 'точные глаголы', example_sentence: 'Saying sorry doesn\'t absolve you of responsibility.', level: 'C1' },
  { term: 'mundane', translation_ru: 'обыденный, скучно-повседневный', transcription: '/mʌnˈdeɪn/', theme: 'синонимы', example_sentence: 'Even mundane tasks can be fun with good music.', level: 'C1' },
  { term: 'seemingly', translation_ru: 'по-видимому, казалось бы', transcription: null, theme: 'разговорные усилители и хеджирование', example_sentence: 'It was a seemingly simple question.', level: 'B2' },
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
