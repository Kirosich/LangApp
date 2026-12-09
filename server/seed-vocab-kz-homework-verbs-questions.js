// Homework vocabulary (2026-09-24), three assignment word lists at once.
// Skipped as already in the deck:
//   - келу, кету, кіру, шығу, жұмыс істеу, көру -- exact duplicates, active
//   - аяқ, кім, не, қай, жоқ -- exact duplicates, active
//   - the whole family list (бала ... аю, менің/сенің/сіздің/оның) -- added
//     by seed-vocab-kz-homework-family.js on 2026-09-16
// "бар" (есть) goes into "бытовое" next to the existing "жоқ" card.
// Added straight to 'active' (not backlog), same as the previous homework
// batches: a specific assignment, not a bulk import.
import { db } from './db/index.js';

const KZ_CARDS = [
  // глаголы
  { term: 'іздеу', translation_ru: 'искать', transcription: null, theme: 'глаголы', example_sentence: 'Мен кілтімді іздеп жүрмін.', level: 'A1' },
  { term: 'табу', translation_ru: 'находить', transcription: null, theme: 'глаголы', example_sentence: 'Мен кілтімді таптым!', level: 'A1' },
  { term: 'асығу', translation_ru: 'торопиться', transcription: 'ғ — мягкое горловое "г"', theme: 'глаголы', example_sentence: 'Асықпа, уақыт көп.', level: 'A2' },
  { term: 'кешігу', translation_ru: 'опаздывать', transcription: null, theme: 'глаголы', example_sentence: 'Кешіріңіз, мен кешіктім.', level: 'A2' },
  { term: 'жазу', translation_ru: 'писать', transcription: null, theme: 'глаголы', example_sentence: 'Мен досыма хат жазамын.', level: 'A1' },
  { term: 'сөйлеу', translation_ru: 'говорить, разговаривать', transcription: null, theme: 'глаголы', example_sentence: 'Сен қазақша сөйлейсің бе?', level: 'A1' },
  { term: 'алу', translation_ru: 'брать', transcription: 'в разговоре часто = "покупать"', theme: 'глаголы', example_sentence: 'Мен дүкеннен нан алдым.', level: 'A1' },
  { term: 'беру', translation_ru: 'давать', transcription: null, theme: 'глаголы', example_sentence: 'Маған су беріңізші.', level: 'A1' },
  { term: 'қарау', translation_ru: 'смотреть', transcription: 'смотреть намеренно; "видеть" — көру', theme: 'глаголы', example_sentence: 'Біз кешке фильм қараймыз.', level: 'A1' },
  // знакомство
  { term: 'Атың кім?', translation_ru: 'Как тебя зовут?', transcription: 'на "ты"; вежливо — Атыңыз кім?', theme: 'человек и общение', example_sentence: '— Атың кім? — Менің атым Айгүл.', level: 'A1' },
  { term: 'Сенің ше?', translation_ru: 'А тебя? / А ты?', transcription: 'ше — частица "а ...?"', theme: 'человек и общение', example_sentence: '— Менің атым Нұрлан. Сенің ше?', level: 'A1' },
  { term: 'Танысқаныма қуаныштымын', translation_ru: 'Приятно познакомиться', transcription: 'букв. "рад, что познакомился"', theme: 'человек и общение', example_sentence: 'Танысқаныма қуаныштымын, Айгүл!', level: 'A1' },
  // учёба / семья / разное
  { term: 'сынып', translation_ru: 'класс', transcription: null, theme: 'работа и учёба', example_sentence: 'Біздің сыныпта жиырма бала оқиды.', level: 'A1' },
  { term: 'сыныптас', translation_ru: 'одноклассник', transcription: '-тас — "со-" (как в "жолдас")', theme: 'работа и учёба', example_sentence: 'Ол — менің сыныптасым.', level: 'A1' },
  { term: 'отбасы', translation_ru: 'семья', transcription: null, theme: 'семья', example_sentence: 'Менің отбасым үлкен.', level: 'A1' },
  { term: 'баба', translation_ru: 'предок', transcription: 'не путать с "ата" — дедушка; чаще во мн. ч. "бабалар"', theme: 'семья', example_sentence: 'Біздің бабаларымыз осы жерде өмір сүрген.', level: 'A2' },
  { term: 'іс', translation_ru: 'дело', transcription: null, theme: 'бытовое', example_sentence: 'Бүгін менің істерім көп.', level: 'A2' },
  { term: 'бар', translation_ru: 'есть (имеется)', transcription: 'противоположность — жоқ', theme: 'бытовое', example_sentence: 'Сенің көлігің бар ма?', level: 'A1' },
  // вопросительные слова
  { term: 'қандай', translation_ru: 'какой (характеристика)', transcription: 'о качестве; "какой из" — қай', theme: 'вопросительные слова', example_sentence: 'Бүгін ауа райы қандай?', level: 'A1' },
  { term: 'нешінші', translation_ru: 'какой (по счёту)', transcription: null, theme: 'вопросительные слова', example_sentence: 'Сен нешінші сыныпта оқисың?', level: 'A1' },
];

function seed() {
  const existsStmt = db.prepare('SELECT id FROM cards WHERE language = ? AND lower(term) = lower(?)');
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
