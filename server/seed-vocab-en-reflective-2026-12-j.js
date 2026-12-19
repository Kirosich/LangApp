// User-supplied English word list, batch 10 (2026-12-19) -- same pattern as
// seed-vocab-en-reflective-2026-12-i.js: new cards go to 'backlog' in every
// DB (scripts/for-each-db.js), each with usage material for the card back.
// None of the five was in the deck, alone or inside a phrase card.
import { db } from './db/index.js';

const EN_CARDS = [
  { term: 'wheelhouse', translation_ru: 'конёк, сфера, где ты силён (in my wheelhouse — по моей части); букв. рулевая рубка', transcription: '/ˈwiːlhaʊs/', theme: 'устойчивые метафоры и образные выражения', example_sentence: 'Paid ads for home service companies are right in our wheelhouse.', level: 'C1' },
  { term: 'vividly', translation_ru: 'ярко, живо, отчётливо (помнить, описывать)', transcription: '/ˈvɪvɪdli/', theme: 'прилагательные', example_sentence: 'I vividly remember my first live stream.', level: 'B2' },
  { term: 'widening', translation_ru: 'расширяющийся; расширение (от widen — расширять)', transcription: '/ˈwaɪdənɪŋ/', theme: 'абстракции', example_sentence: 'There is a widening gap between big brands and small local businesses.', level: 'B2' },
  { term: 'underlying', translation_ru: 'глубинный, лежащий в основе, скрытый (о причине, проблеме)', transcription: '/ˌʌndərˈlaɪɪŋ/', theme: 'аргументация', example_sentence: "Cheap ads won't fix the underlying problem.", level: 'B2' },
  { term: 'occasionally', translation_ru: 'иногда, время от времени (реже, чем sometimes)', transcription: '/əˈkeɪʒənəli/', theme: 'числа/время', example_sentence: 'I occasionally check the ad accounts on weekends.', level: 'B1' },
];

// [term, note, collocations, [[ctx, en, ru], ...]] -- ctx: work | music | stream | life
const USAGE = [
  ['wheelhouse', 'Почти всегда в выражении (right) in someone\'s wheelhouse — «по моей части, моя сильная сторона»; outside my wheelhouse — «не моё». Американское, разговорно-деловое. Буквально — рулевая рубка на судне.', ['right in my wheelhouse', 'outside my wheelhouse', 'in their wheelhouse'], [
    ['work', 'Lead generation for roofers is right in our wheelhouse.', 'Лидогенерация для кровельщиков — как раз наша специализация.'],
    ['music', "Country pop isn't really in my wheelhouse, but the hook is great.", 'Кантри-поп — не совсем моё, но хук отличный.'],
    ['stream', 'Horror games are in her wheelhouse — the chat loves her reactions.', 'Хорроры — её конёк: чат обожает её реакции.'],
    ['life', 'Fixing the car is outside my wheelhouse, so a friend had to help.', 'Чинить машину — не по моей части, так что пришлось звать друга.'],
  ]],
  ['vividly', 'Ярко, живо, в деталях: vividly remember / describe / illustrate. Прилагательное vivid — яркий (vivid colors, a vivid memory).', ['vividly remember', 'vividly describe', 'more vividly than'], [
    ['life', "I vividly remember the smell of my grandmother's kitchen.", 'До сих пор отчётливо помню запах бабушкиной кухни.'],
    ['music', 'The lyrics vividly describe a small town at night.', 'Текст песни ярко описывает маленький город ночью.'],
    ['work', 'One short case study shows our results more vividly than any slide.', 'Один короткий кейс показывает наши результаты нагляднее любого слайда.'],
    ['stream', 'Viewers still vividly remember the night the server crashed mid-tournament.', 'Зрители до сих пор живо помнят ночь, когда сервер упал посреди турнира.'],
  ]],
  ['widening', 'От widen — расширять(ся). Частые сочетания: a widening gap (растущий разрыв), widen the audience / your reach. Как существительное: road widening — расширение дороги.', ['a widening gap', 'widen the audience', 'widen your reach'], [
    ['work', "We're widening the targeting to include nearby suburbs.", 'Мы расширяем таргетинг на ближайшие пригороды.'],
    ['music', 'Streaming keeps widening the gap between top artists and everyone else.', 'Стриминг всё сильнее увеличивает разрыв между топовыми артистами и всеми остальными.'],
    ['stream', 'Collabs with other streamers help widen your audience.', 'Коллаборации с другими стримерами помогают расширить аудиторию.'],
    ['life', 'The city is widening the road outside our building, so traffic is terrible.', 'Город расширяет дорогу у нашего дома, поэтому пробки ужасные.'],
  ]],
  ['underlying', 'То, что лежит в основе и не видно сразу: the underlying cause / problem / reason. От underlie — лежать в основе. Не путай с underline — подчёркивать.', ['the underlying cause', 'the underlying problem', 'underlying assumptions'], [
    ['work', 'The high cost per lead was a symptom; the underlying problem was a slow website.', 'Дорогой лид был симптомом; настоящая проблема — медленный сайт.'],
    ['music', 'Under the upbeat production, the song has an underlying sadness.', 'Под бодрой аранжировкой в песне чувствуется скрытая грусть.'],
    ['stream', 'The underlying reason viewers leave is a quiet first five minutes.', 'Глубинная причина ухода зрителей — тихие первые пять минут.'],
    ['life', 'Arguments about dishes often have an underlying issue.', 'У ссор из-за посуды часто есть причина поглубже.'],
  ]],
  ['occasionally', 'Иногда, изредка — реже, чем sometimes. Обычно стоит перед смысловым глаголом: I occasionally check (как often, already). Прилагательное occasional — редкий, нерегулярный (an occasional post).', ['only occasionally', 'very occasionally', 'an occasional post'], [
    ['work', 'Clients occasionally ask for a report in the middle of the month.', 'Клиенты иногда просят отчёт посреди месяца.'],
    ['music', 'She occasionally plays acoustic sets in small cafés.', 'Она время от времени играет акустические сеты в небольших кафе.'],
    ['stream', 'The donation messages get read out loud only occasionally.', 'Сообщения к донатам зачитываются вслух лишь изредка.'],
    ['life', 'We occasionally go to the mountains on weekends.', 'Мы иногда ездим в горы на выходных.'],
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
