// Real-life challenges (2026-12-09): each one is a direct instruction to
// do something outside the app, in English, tied to the primary user's
// goals (international marketing/sales, the US music market, calm
// conversation). The app can't verify the real-world part -- the user
// marks it done and leaves a short note. `prep` lists what helps to know
// first; it's guidance, never a gate. Prep progress is read from existing
// tables (see server/routes/lifeChallenges.js), so nothing here is
// per-user and this file needs no seeding into user DBs.
//
// prep item types:
//   words    { theme, target }  -- known words in a card theme
//   topic    { slug }           -- grammar reference topic read
//   reading  { slug }           -- reading text, best score >= 80%
//   dialogue { slug }           -- dialogue opened
//
// All texts are original.

// Real-life challenges switched off for now at the user's request
// (2026-12-29): the tile, the Dashboard reminder and every bot mention are
// hidden; routes, config and personal state stay so it can come back.
export const LIFE_CHALLENGES_ENABLED = false;

export const GOALS = [
  { key: 'marketing', label: 'Маркетинг и продажи', icon: '💼' },
  { key: 'music', label: 'Музыкальный рынок США', icon: '🎧' },
  { key: 'talk', label: 'Спокойный разговор', icon: '🗣️' }
];

const SALES = 'продажи клиентам (маркетинг/IT)';
const SOCIAL = 'лексика соцсетей и цифровой коммуникации';

export const LIFE_CHALLENGES = [
  // --- Маркетинг и продажи
  {
    slug: 'client-email',
    language: 'en',
    goal: 'marketing',
    difficulty: 2,
    title: 'Письмо-предложение клиенту',
    task: 'Отправь реальному клиенту или лиду письмо на английском: что предлагаешь, сколько стоит, в какие сроки и какой следующий шаг.',
    tip: 'Короткие предложения и один понятный призыв в конце, например: "Would Tuesday at 3 pm work for a quick call?"',
    prep: [
      { type: 'words', theme: SALES, target: 10 },
      { type: 'reading', slug: 'en-pitching-a-roofing-client' },
      { type: 'topic', slug: 'en-prepositions-work' },
      { type: 'topic', slug: 'en-articles-common-mistakes' }
    ]
  },
  {
    slug: 'english-post',
    language: 'en',
    goal: 'marketing',
    difficulty: 1,
    title: 'Пост на английском',
    task: 'Опубликуй пост или подпись к TikTok / Reels на английском — хотя бы три своих предложения, не перевод через переводчик.',
    tip: 'Пиши так, как сказал бы вслух другу. Одна мысль — одно предложение.',
    prep: [
      { type: 'words', theme: SOCIAL, target: 8 },
      { type: 'reading', slug: 'en-brand-digital-detox' },
      { type: 'topic', slug: 'en-present-perfect-vs-past-simple' }
    ]
  },
  {
    slug: 'contractor-brief',
    language: 'en',
    goal: 'marketing',
    difficulty: 2,
    title: 'Бриф англоязычному подрядчику',
    task: 'Напиши англоязычному фрилансеру (Upwork, Fiverr, знакомый дизайнер) бриф или конкретный вопрос по задаче и отправь его.',
    tip: 'Что нужно → к какому сроку → как поймёшь, что готово. Must / need to / should — для разной степени обязательности.',
    prep: [
      { type: 'dialogue', slug: 'en-dialogue-contractor-brief' },
      { type: 'topic', slug: 'en-modals-obligation' },
      { type: 'topic', slug: 'en-articles-basics' },
      { type: 'words', theme: 'деловая лексика', target: 5 }
    ]
  },
  {
    slug: 'case-study',
    language: 'en',
    goal: 'marketing',
    difficulty: 2,
    title: 'Мини-кейс с цифрами',
    task: 'Напиши и опубликуй (LinkedIn, сайт агентства) или отправь клиенту короткий кейс на английском: задача → что сделали → результат в цифрах.',
    tip: 'Здесь как раз нужен Past Perfect: "By the time we took over, they had already spent half the budget."',
    prep: [
      { type: 'reading', slug: 'en-gutter-cleaning-case-study' },
      { type: 'topic', slug: 'en-past-perfect' },
      { type: 'topic', slug: 'en-present-perfect-vs-past-simple' }
    ]
  },
  {
    slug: 'sales-call',
    language: 'en',
    goal: 'marketing',
    difficulty: 3,
    title: 'Звонок клиенту на английском',
    task: 'Проведи 5-минутный звонок (или запиши голосовое) клиенту или лиду на английском: представься, задай два вопроса о его бизнесе, предложи следующий шаг.',
    tip: 'Заранее выпиши 3 вопроса. Если потерял мысль — "Let me put it another way…" и спокойно дальше.',
    prep: [
      { type: 'dialogue', slug: 'en-dialogue-sales-call-roofing' },
      { type: 'dialogue', slug: 'en-dialogue-discovery-call' },
      { type: 'words', theme: SALES, target: 15 },
      { type: 'topic', slug: 'en-modals-deduction-politeness' }
    ]
  },

  // --- Музыкальный рынок США
  {
    slug: 'artist-comment',
    language: 'en',
    goal: 'music',
    difficulty: 1,
    title: 'Содержательный комментарий артисту',
    task: 'Оставь под постом американского артиста или лейбла комментарий на английском — не «fire 🔥», а что конкретно зацепило в треке или клипе.',
    tip: 'Одна деталь: звук, строчка, кадр. "The way the beat drops after the second chorus is unreal."',
    prep: [
      { type: 'words', theme: 'кино и медиа', target: 5 },
      { type: 'topic', slug: 'en-dependent-prepositions' }
    ]
  },
  {
    slug: 'playlist-pitch',
    language: 'en',
    goal: 'music',
    difficulty: 2,
    title: 'Питч трека куратору плейлиста',
    task: 'Найди независимого куратора плейлиста (SubmitHub, Instagram, почта) и отправь короткий питч трека на английском: жанр, на кого похоже, почему подходит именно этому плейлисту.',
    tip: 'Покажи, что слушал плейлист: назови один трек из него, рядом с которым твой будет звучать естественно.',
    prep: [
      { type: 'dialogue', slug: 'en-dialogue-playlist-curator' },
      { type: 'topic', slug: 'en-articles-common-mistakes' },
      { type: 'topic', slug: 'en-subject-verb-agreement' }
    ]
  },
  {
    slug: 'music-collab-dm',
    language: 'en',
    goal: 'music',
    difficulty: 3,
    title: 'DM артисту или менеджеру о сотрудничестве',
    task: 'Напиши американскому артисту или его менеджеру сообщение на английском с конкретным предложением (стрим, промо, коллаборация) — 4–5 предложений.',
    tip: 'Кто ты → что предлагаешь → что получит он → простой следующий шаг. Вежливые модальные: "Would you be open to…?"',
    prep: [
      { type: 'dialogue', slug: 'en-dialogue-artist-manager' },
      { type: 'topic', slug: 'en-modals-deduction-politeness' },
      { type: 'topic', slug: 'en-conditionals' }
    ]
  },

  // --- Спокойный разговор
  {
    slug: 'voice-diary',
    language: 'en',
    goal: 'talk',
    difficulty: 1,
    title: 'Голосовое о своём дне',
    task: 'Запиши 2-минутное голосовое на английском о своём дне — без остановок и перезаписи. Переслушай и запиши в заметку одну ошибку, которую услышал.',
    tip: 'Не ищи идеальное слово — опиши другими. Паузы нормальны, перезапись — нет.',
    prep: [
      { type: 'topic', slug: 'en-past-perfect' },
      { type: 'topic', slug: 'en-adverb-word-order' }
    ]
  },
  {
    slug: 'stream-english',
    language: 'en',
    goal: 'talk',
    difficulty: 3,
    title: '5 минут стрима на английском',
    task: 'На стриме поговори с чатом 5 минут только на английском — поздоровайся, расскажи, что сейчас делаешь, ответь на пару сообщений.',
    tip: 'Заготовь 3 фразы-опоры: "Welcome in!", "Let me read that again…", "Good question — give me a sec."',
    prep: [
      { type: 'words', theme: SOCIAL, target: 10 },
      { type: 'topic', slug: 'en-future-forms' }
    ]
  },
  {
    slug: 'native-talk',
    language: 'en',
    goal: 'talk',
    difficulty: 3,
    title: '10 минут разговора с носителем',
    task: 'Поговори 10 минут с носителем или свободно говорящим (iTalki, Tandem, Discord, знакомые). Цель — спокойно держать разговор, а не идеальная грамматика.',
    tip: 'Переспрашивать — нормально: "Sorry, could you say that again?" Хеджирование помогает звучать спокойно: "I guess", "kind of".',
    prep: [
      { type: 'words', theme: 'разговорные усилители и хеджирование', target: 8 },
      { type: 'topic', slug: 'en-phrasal-verbs-daily-life' }
    ]
  }
];

export function findLifeChallenge(slug) {
  return LIFE_CHALLENGES.find((c) => c.slug === slug) ?? null;
}
