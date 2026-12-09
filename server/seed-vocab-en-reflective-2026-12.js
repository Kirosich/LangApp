// User-supplied English word list (2026-12-07), mostly reflective/literary
// vocabulary. "Perception" was skipped as already in the deck (абстракции).
// The user's inflected forms (perceiving, unfolding, distills, tributaries)
// are stored as dictionary forms, following the deck's "to <verb>" style;
// the original form appears in the example sentence where it reads
// naturally. Spread over existing themes rather than a new one.
//
// A specific list the primary user asked for, so it goes straight to
// 'active' in app.db (same as the homework batches); in extra users' DBs
// (run via scripts/for-each-db.js) it lands in the backlog like any other
// shared content, since they didn't ask for it.
import path from 'node:path';
import { db } from './db/index.js';

const EN_CARDS = [
  // точные глаголы
  { term: 'to perceive', translation_ru: 'воспринимать, замечать', transcription: '/pərˈsiːv/', theme: 'точные глаголы', example_sentence: 'Viewers perceive the stream as more honest without a script.', level: 'B2' },
  { term: 'to unfold', translation_ru: 'разворачиваться, раскрываться (о событиях)', transcription: null, theme: 'точные глаголы', example_sentence: 'We watched the campaign results unfolding in real time.', level: 'B2' },
  { term: 'to distill', translation_ru: 'сжато передать суть, выжать главное', transcription: '/dɪˈstɪl/; брит. distil', theme: 'точные глаголы', example_sentence: 'The report distills a month of data into one slide.', level: 'C1' },
  // эмоциональный интеллект и психология отношений
  { term: 'attuned (to)', translation_ru: 'чуткий (к), настроенный на', transcription: '/əˈtuːnd/', theme: 'эмоциональный интеллект и психология отношений', example_sentence: 'A good host is attuned to the mood of the chat.', level: 'C1' },
  { term: 'jaded', translation_ru: 'пресыщенный, уставший и разочарованный', transcription: '/ˈdʒeɪdɪd/', theme: 'эмоциональный интеллект и психология отношений', example_sentence: 'After years in advertising, she felt jaded by flashy promises.', level: 'C1' },
  // устойчивые метафоры и образные выражения
  { term: 'to blossom', translation_ru: 'расцветать (и буквально, и о людях/идеях)', transcription: null, theme: 'устойчивые метафоры и образные выражения', example_sentence: 'Their small side project blossomed into a real business.', level: 'B2' },
  { term: 'vessel', translation_ru: 'сосуд, судно; переносно — проводник, носитель', transcription: '/ˈvesəl/', theme: 'устойчивые метафоры и образные выражения', example_sentence: 'A good story is a vessel for the brand message.', level: 'B2' },
  // природа
  { term: 'tributary', translation_ru: 'приток (реки)', transcription: '/ˈtrɪbjəteri/; мн. tributaries', theme: 'природа', example_sentence: 'Several small tributaries feed the main river.', level: 'C1' },
  // абстракции
  { term: 'faint', translation_ru: 'слабый, едва заметный / упасть в обморок', transcription: null, theme: 'абстракции', example_sentence: 'There was a faint hope that the sponsor would reply.', level: 'B2' },
  // карьера
  { term: 'doer', translation_ru: 'человек дела, тот, кто делает, а не говорит', transcription: '/ˈduːər/', theme: 'карьера', example_sentence: "He's a doer: he launches first and polishes later.", level: 'B2' },
  // устойчивые сочетания
  { term: 'faithfully', translation_ru: 'верно, точно (передать, следовать)', transcription: null, theme: 'устойчивые сочетания', example_sentence: 'The translation faithfully keeps the tone of the original.', level: 'B2' },
];

const isPrimary = path.basename(process.env.DB_PATH || 'app.db') === 'app.db';

function seed() {
  const existsStmt = db.prepare('SELECT id FROM cards WHERE language = ? AND term = ?');
  const insertActive = db.prepare(
    `INSERT INTO cards (language, term, translation_ru, transcription, theme, example_sentence, level, status, activated_at)
     VALUES ('en', @term, @translation_ru, @transcription, @theme, @example_sentence, @level, 'active', datetime('now'))`
  );
  const insertBacklog = db.prepare(
    `INSERT INTO cards (language, term, translation_ru, transcription, theme, example_sentence, level, status)
     VALUES ('en', @term, @translation_ru, @transcription, @theme, @example_sentence, @level, 'backlog')`
  );
  const insertProgress = db.prepare('INSERT INTO progress (card_id) VALUES (?)');

  const skipped = [];
  let inserted = 0;
  const insertAll = db.transaction((items) => {
    for (const card of items) {
      if (existsStmt.get('en', card.term)) {
        skipped.push(card.term);
        continue;
      }
      if (isPrimary) {
        const info = insertActive.run(card);
        insertProgress.run(info.lastInsertRowid);
      } else {
        insertBacklog.run(card);
      }
      inserted += 1;
    }
  });

  insertAll(EN_CARDS);
  console.log(
    `Inserted ${inserted} new ${isPrimary ? 'active' : 'backlog'} English cards (${EN_CARDS.length} candidates, ${skipped.length} already existed).`
  );
  if (skipped.length > 0) console.log('Skipped (already in DB):', skipped);
}

seed();
