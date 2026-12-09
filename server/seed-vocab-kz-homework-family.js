// Homework vocabulary (2026-09-16), family/people list part 2. Of the 24
// words in the assignment, several were skipped as already covered:
//   - бала, әке, аға, жұмыс, мамандық, аю -- exact duplicates, already active
//   - ана -- already covered by the existing combined card "шеше / ана"
//   - қарындас, сіңлі -- already covered by "қарындас / сіңлі"
// "әже/апа" (grandmother) is added as one combined card, matching that same
// established house style for near-synonym pairs. "ат" (имя) is a genuine
// homonym with "ат" = "horse" -- flagged via transcription since "есім"
// (also "имя") is already in the deck. Possessive pronouns get a new
// "местоимения" theme -- no personal/possessive pronouns existed at all yet.
// Added straight to 'active' (not backlog), same as the previous homework
// batch: a specific assignment, not a bulk import.
import { db } from './db/index.js';

const KZ_CARDS = [
  // семья
  { term: 'әже / апа', translation_ru: 'бабушка', transcription: 'оба варианта используются', theme: 'семья', example_sentence: 'Әжем маған ертегі айтады.', level: 'A1' },
  { term: 'ата', translation_ru: 'дедушка', transcription: null, theme: 'семья', example_sentence: 'Атам бақшада гүл өсіреді.', level: 'A1' },
  { term: 'тәте', translation_ru: 'тётя', transcription: null, theme: 'семья', example_sentence: 'Тәтем қалада тұрады.', level: 'A1' },
  { term: 'іні', translation_ru: 'младший брат', transcription: null, theme: 'семья', example_sentence: 'Менің інім мектепте оқиды.', level: 'A1' },
  { term: 'әпке', translation_ru: 'старшая сестра', transcription: null, theme: 'семья', example_sentence: 'Әпкем дәрігер болып жұмыс істейді.', level: 'A1' },
  { term: 'егіз', translation_ru: 'близнец', transcription: null, theme: 'семья', example_sentence: 'Олар — егіз, бірақ мінездері әртүрлі.', level: 'A2' },
  // разное (быт/учёба/тело), не конфликтует с существующими темами
  { term: 'ат', translation_ru: 'имя (в конструкциях типа "аты кім?")', transcription: 'омоним: в других контекстах "ат" = лошадь; синоним для имени в деке — "есім"', theme: 'человек и общение', example_sentence: 'Менің атым — Нұрлан.', level: 'A2' },
  { term: 'мектеп', translation_ru: 'школа', transcription: null, theme: 'работа и учёба', example_sentence: 'Балам мектепке барады.', level: 'A1' },
  { term: 'көлік', translation_ru: 'машина', transcription: null, theme: 'транспорт', example_sentence: 'Менің көлігім жаңа.', level: 'A1' },
  { term: 'пәтер', translation_ru: 'квартира', transcription: null, theme: 'дом', example_sentence: 'Біз жаңа пәтерге көштік.', level: 'A1' },
  { term: 'қалам', translation_ru: 'ручка', transcription: null, theme: 'работа и учёба', example_sentence: 'Маған қалам керек.', level: 'A1' },
  { term: 'ми', translation_ru: 'мозг', transcription: null, theme: 'тело', example_sentence: 'Адамның миы өте күрделі.', level: 'A1' },
  // местоимения (новая тема -- в деке пока не было ни одного личного/притяжательного местоимения)
  { term: 'менің', translation_ru: 'мой', transcription: null, theme: 'местоимения', example_sentence: 'Менің атым — Ержан.', level: 'A1' },
  { term: 'сенің', translation_ru: 'твой', transcription: null, theme: 'местоимения', example_sentence: 'Сенің үйің қайда?', level: 'A1' },
  { term: 'сіздің', translation_ru: 'ваш (вежливая форма)', transcription: 'вежливая форма к "сенің"', theme: 'местоимения', example_sentence: 'Сіздің атыңыз кім?', level: 'A1' },
  { term: 'оның', translation_ru: 'его / её', transcription: null, theme: 'местоимения', example_sentence: 'Оның көлігі жаңа.', level: 'A1' },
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
