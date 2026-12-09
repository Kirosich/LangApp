// User-supplied English word list, batch 3 (2026-12-09) -- same card
// style as seed-vocab-en-reflective-2026-12*.js (dictionary forms, spread
// over existing themes), but this time the user asked for the words to go
// to the backlog ("на склад"), so they are 'backlog' in every DB and get
// introduced by the normal daily quota. Run via scripts/for-each-db.js.
//
// Skipped as already in the deck (backlog): subtle, to murmur, plausible.
// "Assumption" is covered by the existing "to make an assumption" card.
import { db } from './db/index.js';

const EN_CARDS = [
  // эмоциональный интеллект и психология отношений
  { term: 'vulnerable', translation_ru: 'уязвимый, незащищённый', transcription: '/ˈvʌlnərəbəl/', theme: 'эмоциональный интеллект и психология отношений', example_sentence: 'Sharing your demo with strangers can make you feel vulnerable.', level: 'B2' },
  { term: 'self-doubt', translation_ru: 'неуверенность в себе, сомнение в своих силах', transcription: null, theme: 'эмоциональный интеллект и психология отношений', example_sentence: 'Every artist fights self-doubt before a release.', level: 'B2' },
  { term: 'imperfect', translation_ru: 'несовершенный, с изъянами', transcription: null, theme: 'эмоциональный интеллект и психология отношений', example_sentence: 'Release the track even if it still feels imperfect.', level: 'B2' },
  { term: 'imperfection', translation_ru: 'несовершенство, изъян', transcription: null, theme: 'эмоциональный интеллект и психология отношений', example_sentence: 'Small imperfections make a voice sound human.', level: 'B2' },
  { term: 'hermit', translation_ru: 'отшельник', transcription: '/ˈhɜːrmɪt/', theme: 'эмоциональный интеллект и психология отношений', example_sentence: 'While writing the album, he lived like a hermit for three months.', level: 'C1' },
  // эмоции
  { term: 'spite', translation_ru: 'злоба, желание досадить (out of spite — назло; in spite of — вопреки)', transcription: null, theme: 'эмоции', example_sentence: 'He unfollowed the band out of spite.', level: 'B2' },
  { term: 'apprehension', translation_ru: 'тревога, опасение (перед тем, что будет)', transcription: '/ˌæprɪˈhenʃən/', theme: 'эмоции', example_sentence: 'I signed the contract with some apprehension.', level: 'C1' },
  { term: 'to cherish', translation_ru: 'дорожить, бережно хранить (в памяти)', transcription: null, theme: 'эмоции', example_sentence: 'I still cherish the memory of our first live show.', level: 'B2' },
  // синонимы
  { term: 'absorbing', translation_ru: 'захватывающий, поглощающий внимание', transcription: null, theme: 'синонимы', example_sentence: 'The documentary was so absorbing that I forgot about my phone.', level: 'C1' },
  { term: 'distinct', translation_ru: 'отчётливый; особый, отличный (от)', transcription: null, theme: 'синонимы', example_sentence: 'The band has a distinct sound you recognize in seconds.', level: 'B2' },
  { term: 'precise', translation_ru: 'точный, чёткий', transcription: '/prɪˈsaɪs/', theme: 'синонимы', example_sentence: 'Give me precise numbers, not rough estimates.', level: 'B2' },
  // аргументация
  { term: 'considered', translation_ru: 'обдуманный, взвешенный; (is considered) считается', transcription: null, theme: 'аргументация', example_sentence: 'She gave a considered answer after a long pause.', level: 'C1' },
  // абстракции
  { term: 'intention', translation_ru: 'намерение', transcription: null, theme: 'абстракции', example_sentence: 'My intention was to help, not to criticize.', level: 'B1' },
  { term: 'breadth', translation_ru: 'широта, охват', transcription: '/bredθ/', theme: 'абстракции', example_sentence: 'The breadth of her music knowledge impressed the label.', level: 'C1' },
  // академическая/научная лексика
  { term: 'inherently', translation_ru: 'по своей сути, изначально', transcription: '/ɪnˈhɪrəntli/', theme: 'академическая/научная лексика', example_sentence: 'Live streams are inherently unpredictable.', level: 'C1' },
  { term: 'to exacerbate', translation_ru: 'усугублять, обострять', transcription: '/ɪɡˈzæsərbeɪt/', theme: 'академическая/научная лексика', example_sentence: 'Cutting the ad budget only exacerbated the problem.', level: 'C1' },
  // точные глаголы
  { term: 'to cease', translation_ru: 'прекращать(ся) (формально; never ceases to — не перестаёт)', transcription: '/siːs/', theme: 'точные глаголы', example_sentence: 'The studio ceased operations last year.', level: 'C1' },
  // разговорные усилители и хеджирование
  { term: 'to be tempted (to)', translation_ru: 'испытывать соблазн, так и тянет (сделать)', transcription: null, theme: 'разговорные усилители и хеджирование', example_sentence: "I'm tempted to scrap the campaign and start over.", level: 'B1' },
  // устойчивые метафоры и образные выражения
  { term: 'undercurrent', translation_ru: 'подводное течение; скрытое настроение, подтекст', transcription: null, theme: 'устойчивые метафоры и образные выражения', example_sentence: 'There was an undercurrent of tension in the meeting.', level: 'C1' },
  // деловая лексика
  { term: 'impasse', translation_ru: 'тупик (в переговорах, споре)', transcription: '/ˈɪmpæs/', theme: 'деловая лексика', example_sentence: 'Talks with the label reached an impasse over royalties.', level: 'C1' },
  // кино и медиа
  { term: 'backdrop', translation_ru: 'фон, задник (сцены); обстановка (against the backdrop of — на фоне)', transcription: '/ˈbækdrɒp/', theme: 'кино и медиа', example_sentence: 'The video was shot against the backdrop of the city skyline.', level: 'B2' },
  // природа
  { term: 'extinct', translation_ru: 'вымерший, исчезнувший; потухший (вулкан)', transcription: '/ɪkˈstɪŋkt/', theme: 'природа', example_sentence: 'Some music formats are almost extinct now.', level: 'B2' },
  { term: 'ornamental (shell)', translation_ru: 'декоративный (декоративная ракушка)', transcription: null, theme: 'природа', example_sentence: 'The box was decorated with small ornamental shells.', level: 'B2' },
  // устойчивые сочетания
  { term: 'bead', translation_ru: 'бусина; капля (beads of sweat — капли пота)', transcription: null, theme: 'устойчивые сочетания', example_sentence: 'Beads of sweat ran down his face under the stage lights.', level: 'B2' },
];

function seed() {
  const existsStmt = db.prepare('SELECT id FROM cards WHERE language = ? AND term = ?');
  const insertBacklog = db.prepare(
    `INSERT INTO cards (language, term, translation_ru, transcription, theme, example_sentence, level, status)
     VALUES ('en', @term, @translation_ru, @transcription, @theme, @example_sentence, @level, 'backlog')`
  );

  const skipped = [];
  let inserted = 0;
  const run = db.transaction(() => {
    for (const card of EN_CARDS) {
      if (existsStmt.get('en', card.term)) {
        skipped.push(card.term);
        continue;
      }
      insertBacklog.run(card);
      inserted += 1;
    }
  });

  run();
  console.log(`Inserted ${inserted} new backlog English cards (${EN_CARDS.length} candidates, ${skipped.length} already existed).`);
  if (skipped.length > 0) console.log('Skipped (already in DB):', skipped);
}

seed();
