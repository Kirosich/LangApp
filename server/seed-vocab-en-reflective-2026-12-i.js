// User-supplied English word list, batch 9 (2026-12-17) -- same pattern as
// seed-vocab-en-reflective-2026-12-c..h.js: new cards go to 'backlog' in
// every DB, run via scripts/for-each-db.js. boundaries, conversely and
// vulnerable were already in the deck, so no new cards for them (stakes is
// not covered by stakeholder -- different word). New since the card_usage
// table: every word of the list, old or new, also gets usage material
// (examples, collocations, note) for the back of the card.
import { db } from './db/index.js';

const EN_CARDS = [
  { term: 'stakes', translation_ru: 'ставки, то, что на кону (можно выиграть или потерять)', transcription: '/steɪks/', theme: 'абстракции', example_sentence: 'The stakes are high: this pitch decides the whole year.', level: 'B2' },
  { term: 'devotional', translation_ru: 'духовный, молитвенный; полный преданного поклонения', transcription: '/dɪˈvoʊʃənəl/', theme: 'абстракции', example_sentence: 'Gospel grew out of devotional songs.', level: 'C1' },
  { term: 'permutation', translation_ru: 'перестановка; один из вариантов комбинации', transcription: '/ˌpɜːrmjʊˈteɪʃən/', theme: 'академическая/научная лексика', example_sentence: 'We tested every permutation of headline and image.', level: 'C1' },
  { term: 'to coax', translation_ru: 'мягко уговорить; осторожно выманить, добиться', transcription: '/koʊks/', theme: 'точные глаголы', example_sentence: 'She coaxed a shy viewer into joining the voice chat.', level: 'C1' },
];

// [term, note, collocations, [[ctx, en, ru], ...]] -- ctx: work | music | stream | life
const USAGE = [
  ['stakes', 'Почти всегда во множественном: the stakes are high/low — «многое/немногое на кону». at stake — на кону; raise the stakes — поднять ставки. Не путай со stakeholder — заинтересованная сторона.', ['the stakes are high', 'at stake', 'raise the stakes'], [
    ['work', 'With the stakes this high, we tested the landing page twice.', 'Раз на кону так много, мы протестировали лендинг дважды.'],
    ['stream', 'Charity streams raise the stakes: every lag costs real donations.', 'Благотворительные стримы повышают ставки: каждый лаг стоит реальных донатов.'],
    ['music', 'For an unsigned artist, the stakes at a first US showcase are enormous.', 'Для артиста без лейбла на первом шоукейсе в США на кону очень многое.'],
    ['life', "It's just a board game — the stakes are low, so relax.", 'Это просто настолка — ставки невысоки, расслабься.'],
  ]],
  ['devotional', 'Связанный с религиозным поклонением или преданностью: devotional music/songs/practice. От devotion — преданность, набожность (а devoted — преданный: a devoted fan). Как сущ. a devotional — короткое духовное чтение.', ['devotional music', 'devotional songs', 'almost devotional'], [
    ['music', 'Gospel grew out of devotional songs sung in Black churches in the American South.', 'Госпел вырос из духовных песен, которые пели в чёрных церквях американского Юга.'],
    ['work', "The brand's fans are almost devotional — they buy every drop.", 'Фанаты бренда преданы ему почти религиозно — покупают каждый дроп.'],
    ['stream', 'Some viewers treat the streamer with almost devotional loyalty.', 'Некоторые зрители относятся к стримеру с почти религиозной преданностью.'],
    ['life', 'Every morning she reads a short devotional with her coffee.', 'Каждое утро она читает за кофе короткий духовный текст.'],
  ]],
  ['permutation', 'Перестановка, вариант порядка или сочетания элементов. В быту — «вариант, комбинация» (every possible permutation). В математике permutation — порядок важен, combination — нет.', ['every possible permutation', 'in various permutations', 'permutations and combinations'], [
    ['work', 'We tested every permutation of headline, image and button colour.', 'Мы протестировали все комбинации заголовка, картинки и цвета кнопки.'],
    ['music', 'Guitarists practise all 24 permutations of the 1-2-3-4 finger pattern.', 'Гитаристы отрабатывают все 24 перестановки пальцев 1-2-3-4.'],
    ['stream', 'The tournament has so many permutations that nobody can predict the final.', 'В турнире столько вариантов раскладов, что финал никто не угадает.'],
    ['life', 'Three kids, two cars, one weekend — we tried every permutation of who drives whom.', 'Трое детей, две машины, одни выходные — мы перебрали все варианты, кто кого везёт.'],
  ]],
  ['to coax', 'Добиться мягко и терпеливо — уговорами, лаской, осторожностью, а не давлением: coax someone into doing / to do; coax something out of someone/something — выманить, вытянуть. Бывает и про вещи: coax a sound out of an old guitar.', ['coax someone into doing', 'coax something out of', 'coax a smile'], [
    ['work', 'It took three calls to coax a decision out of the client.', 'Понадобилось три звонка, чтобы вытянуть из клиента решение.'],
    ['stream', 'She coaxed a shy viewer into joining the voice chat.', 'Она уговорила стеснительного зрителя зайти в голосовой чат.'],
    ['music', 'He coaxed a warm, soft tone out of a cheap guitar.', 'Он сумел извлечь из дешёвой гитары тёплый мягкий звук.'],
    ['life', 'We coaxed the cat out from under the sofa with some ham.', 'Мы выманили кота из-под дивана кусочком ветчины.'],
  ]],
  ['boundaries', 'Личные границы — что с тобой можно, а что нет: set/have/respect boundaries; cross a boundary — перейти черту. В прямом смысле — границы территории или области (push the boundaries — раздвигать границы). Ед. число — boundary.', ['set boundaries', 'respect someone’s boundaries', 'push the boundaries'], [
    ['work', 'The boundaries are clear now: no client calls after eight.', 'Границы теперь чёткие: никаких звонков клиентов после восьми.'],
    ['stream', "Good streamers protect their boundaries and don't share everything on air.", 'Хорошие стримеры берегут свои границы и не выносят всё в эфир.'],
    ['music', 'The album pushes the boundaries of country music.', 'Альбом раздвигает границы кантри.'],
    ['life', "Respecting each other's boundaries made living together much easier.", 'Уважение к границам друг друга сильно упростило совместную жизнь.'],
  ]],
  ['conversely', 'Наоборот, и наоборот — второе утверждение зеркально первому. Формальное, письменное; в разговоре чаще on the other hand или the other way round.', ['and conversely', '; conversely,'], [
    ['work', "Big budgets don't guarantee results; conversely, small ones can surprise you.", 'Большой бюджет не гарантирует результата; и наоборот, маленький может удивить.'],
    ['stream', 'Short streams get more viewers per minute; conversely, long ones earn more donations.', 'Короткие стримы собирают больше зрителей в минуту; длинные, наоборот, приносят больше донатов.'],
    ['music', 'A hit can save a weak album; conversely, a great album can fail without one.', 'Хит может вытянуть слабый альбом; и наоборот, отличный альбом может провалиться без хита.'],
    ['life', 'Some people work best in the morning; conversely, others come alive at midnight.', 'Кто-то лучше всего работает утром; другие, наоборот, оживают к полуночи.'],
  ]],
  ['vulnerable', 'Уязвимый, незащищённый — физически, эмоционально или перед рисками: vulnerable to something (to attacks, to criticism). feel vulnerable — чувствовать себя беззащитным, открытым. Существительное — vulnerability.', ['vulnerable to', 'feel vulnerable', 'a vulnerable moment'], [
    ['work', 'A brand that depends on one platform is vulnerable to any algorithm change.', 'Бренд, который зависит от одной платформы, уязвим к любой смене алгоритма.'],
    ['stream', 'Talking about burnout on stream felt vulnerable, but the chat was kind.', 'Говорить в эфире о выгорании было страшновато, но чат отнёсся по-доброму.'],
    ['music', 'The quietest song on the album is also the most vulnerable.', 'Самая тихая песня альбома — и самая откровенная.'],
    ['life', 'Old passwords leave your accounts vulnerable to hackers.', 'Старые пароли делают аккаунты уязвимыми для хакеров.'],
  ]],
];

function seed() {
  const existsStmt = db.prepare('SELECT id FROM cards WHERE language = ? AND lower(term) = lower(?)');
  const insertBacklog = db.prepare(
    `INSERT INTO cards (language, term, translation_ru, transcription, theme, example_sentence, level, status)
     VALUES ('en', @term, @translation_ru, @transcription, @theme, @example_sentence, @level, 'backlog')`
  );
  const upsertUsage = db.prepare(
    `INSERT INTO card_usage (card_id, examples_json, collocations_json, note) VALUES (?, ?, ?, ?)
     ON CONFLICT(card_id) DO UPDATE SET examples_json = excluded.examples_json,
       collocations_json = excluded.collocations_json, note = excluded.note`
  );

  const skipped = [];
  const noCard = [];
  let inserted = 0;
  let usage = 0;
  db.transaction(() => {
    for (const card of EN_CARDS) {
      if (existsStmt.get('en', card.term)) {
        skipped.push(card.term);
        continue;
      }
      insertBacklog.run(card);
      inserted += 1;
    }
    for (const [term, note, collocations, examples] of USAGE) {
      const card = existsStmt.get('en', term);
      if (!card) {
        noCard.push(term);
        continue;
      }
      const ex = examples.map(([ctx, en, ru]) => ({ ctx, en, ru }));
      upsertUsage.run(card.id, JSON.stringify(ex), JSON.stringify(collocations), note);
      usage += 1;
    }
  })();

  console.log(`Inserted ${inserted} new backlog English cards (${EN_CARDS.length} candidates, ${skipped.length} already existed).`);
  if (skipped.length > 0) console.log('Skipped (already in DB):', skipped);
  console.log(`Usage material written for ${usage} of ${USAGE.length} words.`);
  if (noCard.length > 0) console.log('No card with this term in this DB:', noCard);
}

seed();
