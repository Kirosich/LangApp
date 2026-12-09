// User-supplied English word list, batch 2 (2026-12-08) -- same pattern as
// seed-vocab-en-reflective-2026-12.js: dictionary forms ("to <verb>"),
// spread over existing themes, 'active' in app.db and 'backlog' in extra
// users' DBs (run via scripts/for-each-db.js).
//
// "Glimpses" is already in the deck as "to glimpse" (backlog), so instead
// of a near-duplicate card, the primary user's existing one is activated.
import path from 'node:path';
import { db } from './db/index.js';

const EN_CARDS = [
  // точные глаголы
  { term: 'to transcend', translation_ru: 'выходить за пределы, превосходить', transcription: '/trænˈsend/', theme: 'точные глаголы', example_sentence: 'Good music transcends language barriers.', level: 'C1' },
  { term: 'to harness', translation_ru: 'обуздать и использовать (энергию, ресурс, тренд)', transcription: null, theme: 'точные глаголы', example_sentence: 'We harnessed a viral trend to promote the stream.', level: 'C1' },
  { term: 'to tend (to)', translation_ru: 'иметь склонность, обычно (делать) / ухаживать за', transcription: null, theme: 'точные глаголы', example_sentence: 'Viewers tend to leave after the first minute.', level: 'B2' },
  { term: 'to submerge', translation_ru: 'погружать(ся) под воду; переносно — с головой уйти в', transcription: '/səbˈmɜːrdʒ/', theme: 'точные глаголы', example_sentence: 'The old bridge was submerged after the flood.', level: 'C1' },
  // эмоции
  { term: 'longing', translation_ru: 'тоска, сильное желание', transcription: null, theme: 'эмоции', example_sentence: 'She felt a quiet longing for home.', level: 'B2' },
  // синонимы
  { term: 'marvelous', translation_ru: 'чудесный, восхитительный', transcription: '/ˈmɑːrvələs/; брит. marvellous', theme: 'синонимы', example_sentence: 'The view from the hotel was marvelous.', level: 'B2' },
  // связки речи
  { term: 'nor', translation_ru: 'и не, ни (neither ... nor)', transcription: null, theme: 'связки речи', example_sentence: 'Neither the client nor the agency expected such reach.', level: 'B2' },
  // устойчивые метафоры и образные выражения
  { term: 'woven (into)', translation_ru: 'сотканный, вплетённый (weave – wove – woven)', transcription: '/ˈwoʊvən/', theme: 'устойчивые метафоры и образные выражения', example_sentence: 'Humor is woven into every video they make.', level: 'B2' },
  // деловая лексика
  { term: 'conveyor', translation_ru: 'конвейер, транспортёр (conveyor belt)', transcription: '/kənˈveɪər/', theme: 'деловая лексика', example_sentence: 'Content moves through the team like a conveyor belt.', level: 'B2' },
  // абстракции
  { term: 'hindrance', translation_ru: 'помеха, препятствие', transcription: '/ˈhɪndrəns/', theme: 'абстракции', example_sentence: 'Slow approvals are a hindrance to fast campaigns.', level: 'C1' },
  { term: 'significance', translation_ru: 'значимость, значение', transcription: null, theme: 'абстракции', example_sentence: 'Few people grasped the significance of the deal.', level: 'B2' },
  { term: 'greatness', translation_ru: 'величие', transcription: null, theme: 'абстракции', example_sentence: 'Greatness usually comes from years of boring practice.', level: 'B2' },
  { term: 'wisdom', translation_ru: 'мудрость', transcription: null, theme: 'абстракции', example_sentence: 'It takes wisdom to know when to stop.', level: 'B1' },
  // устойчивые сочетания
  { term: 'acutely (aware)', translation_ru: 'остро, очень ясно (осознавать)', transcription: '/əˈkjuːtli/', theme: 'устойчивые сочетания', example_sentence: 'We are acutely aware of how small the budget is.', level: 'C1' },
  { term: 'forth', translation_ru: 'вперёд, дальше (back and forth, and so forth)', transcription: null, theme: 'устойчивые сочетания', example_sentence: 'We went back and forth on the budget for a week.', level: 'B2' },
  // академическая/научная лексика
  { term: 'robust', translation_ru: 'надёжный, устойчивый, крепкий', transcription: '/roʊˈbʌst/', theme: 'академическая/научная лексика', example_sentence: 'We need a robust tracking setup before launch.', level: 'B2' },
];

// Existing backlog cards the primary user asked for in this list.
const ACTIVATE_EXISTING = ['to glimpse'];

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
  const activateStmt = db.prepare(
    `UPDATE cards SET status = 'active', activated_at = datetime('now')
     WHERE id = ? AND status = 'backlog' AND mastered_at IS NULL`
  );
  const hasProgress = db.prepare('SELECT 1 FROM progress WHERE card_id = ?');

  const skipped = [];
  const activated = [];
  let inserted = 0;
  const run = db.transaction(() => {
    for (const card of EN_CARDS) {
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
    if (!isPrimary) return;
    for (const term of ACTIVATE_EXISTING) {
      const row = existsStmt.get('en', term);
      if (row && activateStmt.run(row.id).changes > 0) {
        if (!hasProgress.get(row.id)) insertProgress.run(row.id);
        activated.push(term);
      }
    }
  });

  run();
  console.log(
    `Inserted ${inserted} new ${isPrimary ? 'active' : 'backlog'} English cards (${EN_CARDS.length} candidates, ${skipped.length} already existed).`
  );
  if (skipped.length > 0) console.log('Skipped (already in DB):', skipped);
  if (activated.length > 0) console.log('Activated from backlog:', activated);
}

seed();
