// Reading, English: 20 texts (2026-12-13) at the user's request ("больше
// текстов для чтения с новыми словами"). Until now English had only 4 texts,
// all B2-C1. Mix: 4 x A2 (for the beginner tester), 10 x B1 (the primary
// user's next level after finishing the A2 placement test), 6 x B2. Topics
// follow the user's goals -- the US music market, marketing and sales,
// calm conversation -- plus everyday life, travel and two reflective texts
// that reuse words from the user's own lists (mundane, glorious, seemingly,
// self-doubt, apprehension, vulnerable). Several A2 words the user missed in
// the placement test (wardrobe, drawer, curtain, although, unless, crowded,
// generous...) are woven in for reinforcement.
//
// Every text: original writing (never copied), a full Russian translation
// (shown behind "Показать перевод"), 3-6 new words that are NOT in the card
// deck (the "Новые слова" block; words the deck already has, even as part
// of a phrase, stay in the text but out of that block), and 3
// comprehension questions.
//
// Content seed -- run in every DB via scripts/for-each-db.js; dedup by slug.
import { db } from './db/index.js';

const w = (term, translation_ru) => ({ term, translation_ru });
const q = (prompt, correct_answer, distractors) => ({ prompt, correct_answer, distractors });

const TEXTS = [
  // ------------------------------------------------------------------ A2
  {
    slug: 'en-a2-a-new-flat', title: 'A New Flat', theme: 'повседневное', level: 'A2', style: 'textbook',
    body: `Last month I moved into a new flat. It is small, but it has a big window and a lot of light. The landlord is a friendly old man. He gave me the keys and said, "Call me if something breaks."

On the first day I didn't unpack anything. I just sat on the floor and drank tea. On the second day I opened all the boxes. I put my clothes in the wardrobe and my socks in the top drawer. The kitchen cupboard was too high, so I needed a chair.

There was one problem: the kitchen sink was leaky. I called the landlord, and he came the same evening to fix it. Now I have new curtains, a plant and a soft carpet. The flat feels cozy, and I am happy here.`,
    translation_ru: `В прошлом месяце я переехал в новую квартиру. Она маленькая, но в ней большое окно и много света. Хозяин квартиры — дружелюбный пожилой человек. Он отдал мне ключи и сказал: «Звони, если что-то сломается».

В первый день я ничего не распаковывал. Я просто сидел на полу и пил чай. На второй день я открыл все коробки. Я положил одежду в шкаф, а носки — в верхний ящик. Кухонный шкафчик висел слишком высоко, так что мне понадобился стул.

Была одна проблема: кухонная раковина протекала. Я позвонил хозяину, и он пришёл в тот же вечер, чтобы её починить. Теперь у меня новые шторы, растение и мягкий ковёр. В квартире уютно, и я здесь счастлив.`,
    new_words: [w('landlord', 'хозяин сдаваемого жилья, арендодатель'), w('to unpack', 'распаковывать (вещи)'), w('leaky', 'протекающий'), w('to fix', 'чинить'), w('cozy', 'уютный')],
    exercises: [
      q('What did the writer do on the first day?', 'Sat on the floor and drank tea', ['Opened all the boxes', 'Bought new curtains', 'Called the landlord']),
      q('Why did the writer need a chair?', 'The kitchen cupboard was too high', ['The sofa was broken', 'The landlord was tired', 'The window was dirty']),
      q('What was wrong in the kitchen?', 'The sink was leaky', ['The fridge was empty', 'The light was broken', 'The door was closed'])
    ]
  },
  {
    slug: 'en-a2-coffee-with-a-colleague', title: 'Coffee with a Colleague', theme: 'разговорное', level: 'A2', style: 'textbook',
    body: `On Monday morning Anna met her colleague Tom at the coffee machine.

"Hi, Tom! How was your weekend?"
"Great, thanks. I went to my sister's wedding. It was very crowded, but the food was amazing. And you?"
"Quiet. I stayed at home and finally cleaned my flat. Boring, but I feel better now."

They laughed. Small talk like this is easy, but it is important. It helps people catch up and feel like a team. Tom asked about Anna's new project, and she told him about the deadline on Friday.

"Do you need help?" Tom asked.
"Maybe on Thursday. Thanks for asking!"

Then they took their cups and went back to their desks. The whole talk was only five minutes, but it made the morning nicer.`,
    translation_ru: `В понедельник утром Анна встретила своего коллегу Тома у кофемашины.

«Привет, Том! Как прошли выходные?»
«Отлично, спасибо. Я был на свадьбе сестры. Было очень людно, но еда была потрясающая. А у тебя?»
«Спокойно. Я сидела дома и наконец убрала квартиру. Скучно, но теперь мне лучше».

Они засмеялись. Такой лёгкий разговор — это просто, но важно. Он помогает людям узнать новости друг друга и чувствовать себя командой. Том спросил про новый проект Анны, и она рассказала ему про дедлайн в пятницу.

«Тебе нужна помощь?» — спросил Том.
«Может, в четверг. Спасибо, что спросил!»

Потом они взяли свои чашки и вернулись за столы. Весь разговор занял всего пять минут, но утро стало приятнее.`,
    new_words: [w('small talk', 'лёгкий светский разговор'), w('to catch up', 'обменяться новостями; наверстать'), w('deadline', 'крайний срок, дедлайн'), w('coffee machine', 'кофемашина')],
    exercises: [
      q('Where was Tom at the weekend?', "At his sister's wedding", ['At home', 'At the office', 'In the mountains']),
      q('What does the text say small talk helps people do?', 'Catch up and feel like a team', ['Finish projects faster', 'Learn new languages', 'Get a higher salary']),
      q('When might Anna need help?', 'On Thursday', ['On Monday', 'On Friday', 'At the weekend'])
    ]
  },
  {
    slug: 'en-a2-a-weekend-in-the-mountains', title: 'A Weekend in the Mountains', theme: 'путешествия', level: 'A2', style: 'textbook',
    body: `Every summer my friends and I go hiking in the mountains near Almaty. This year we started early, at six in the morning, because the afternoons are very hot.

The trail was long and steep. After two hours we stopped at a small lake. The water was so cold that only Dan jumped in. We ate sandwiches and watched the sunrise colors on the snow.

On the way back we got lost. The map on my phone didn't work because there was no signal. Luckily, we met a local farmer with his horse. He pointed at a path and said, "Follow the river." We followed it and got back to the car before dark.

It was a tiring day, but it was also one of the best days of the summer.`,
    translation_ru: `Каждое лето мы с друзьями ходим в походы в горы рядом с Алматы. В этом году мы вышли рано, в шесть утра, потому что днём очень жарко.

Тропа была длинной и крутой. Через два часа мы остановились у маленького озера. Вода была такой холодной, что прыгнул в неё только Дэн. Мы ели бутерброды и смотрели на рассветные краски на снегу.

На обратном пути мы заблудились. Карта в телефоне не работала, потому что не было связи. К счастью, мы встретили местного фермера с лошадью. Он показал на тропинку и сказал: «Идите вдоль реки». Мы пошли вдоль неё и вернулись к машине до темноты.

День был утомительный, но это был и один из лучших дней лета.`,
    new_words: [w('to go hiking', 'ходить в поход (пешком)'), w('trail', 'тропа'), w('steep', 'крутой (о склоне)'), w('to get lost', 'заблудиться'), w('signal', 'сигнал, связь (мобильная)'), w('tiring', 'утомительный')],
    exercises: [
      q('Why did they start so early?', 'Because the afternoons are very hot', ['Because the lake closes at noon', 'Because Dan had to work', 'Because it was going to rain']),
      q("Why didn't the phone map work?", 'There was no signal', ['The battery was dead', 'Dan dropped the phone', 'The app was too old']),
      q('Who helped them find the way?', 'A local farmer', ['A police officer', 'Another group of tourists', 'Their guide'])
    ]
  },
  {
    slug: 'en-a2-my-first-stream', title: 'My First Stream', theme: 'соцсети и стримы', level: 'A2', style: 'textbook',
    body: `Yesterday I went live on TikTok for the first time. I was so nervous that my hands were cold.

At first nobody came. I talked to an empty chat for three minutes and felt silly. Then one viewer joined, then five, then twenty. Someone wrote, "Where are you from?" and I answered, "Kazakhstan!" People started asking about our food and our mountains.

I made a lot of mistakes in English, but nobody cared. One girl gave me a shout-out on her own stream, and more people came. After forty minutes I said goodbye and turned off the camera.

I only had thirty viewers, but for me it felt like a concert. Next week I am going to stream again, and this time I will prepare some topics first.`,
    translation_ru: `Вчера я впервые вышел в прямой эфир в TikTok. Я так нервничал, что у меня похолодели руки.

Сначала никто не приходил. Три минуты я говорил с пустым чатом и чувствовал себя глупо. Потом зашёл один зритель, потом пять, потом двадцать. Кто-то написал: «Ты откуда?», и я ответил: «Из Казахстана!» Люди начали спрашивать про нашу еду и наши горы.

Я делал много ошибок в английском, но всем было всё равно. Одна девушка упомянула меня у себя на стриме, и пришло больше людей. Через сорок минут я попрощался и выключил камеру.

У меня было всего тридцать зрителей, но для меня это было как концерт. На следующей неделе я снова выйду в эфир, и на этот раз заранее подготовлю темы.`,
    new_words: [w('to go live', 'выйти в прямой эфир'), w('viewer', 'зритель'), w('shout-out', 'упоминание, «привет» в эфире')],
    exercises: [
      q('How did the writer feel at the start?', 'Very nervous', ['Bored', 'Angry', 'Tired']),
      q('Why did more people come to the stream?', 'A girl gave him a shout-out on her stream', ['He bought ads', 'He invited his family', 'He played music']),
      q('What will he do differently next time?', 'Prepare some topics first', ['Speak only Russian', 'Stream for five hours', 'Turn off the chat'])
    ]
  },

  // ------------------------------------------------------------------ B1
  {
    slug: 'en-b1-how-a-song-gets-on-a-playlist', title: 'How a Song Gets on a Playlist', theme: 'музыкальная индустрия', level: 'B1', style: 'genre',
    body: `Many new artists think that a great song will find its audience by itself. Unfortunately, it almost never works like that. On streaming platforms, thousands of tracks come out every day, and playlists decide which ones people actually hear.

Some playlists belong to the platforms, and editors choose the songs. Others belong to independent curators: people who love a certain genre and have built a following around it. Independent curators are usually the best place to start.

To get your track in front of them, you need to pitch it. A good pitch is short. Say what genre it is, which artists it sounds like, and why it fits this particular playlist. Send it two or three weeks before the release date, not after.

Most curators will say no, and many won't answer at all. That's normal. One small playlist with loyal listeners can bring more real fans than a huge one where nobody listens to the end.`,
    translation_ru: `Многие начинающие артисты думают, что отличная песня сама найдёт свою аудиторию. К сожалению, так почти никогда не бывает. На стриминговых платформах каждый день выходят тысячи треков, и именно плейлисты решают, какие из них люди действительно услышат.

Одни плейлисты принадлежат самим платформам, и песни там выбирают редакторы. Другие принадлежат независимым кураторам — людям, которые любят определённый жанр и собрали вокруг него аудиторию. С независимых кураторов обычно лучше всего начинать.

Чтобы твой трек попал к ним, его нужно предложить — сделать питч. Хороший питч короткий. Скажи, какой это жанр, на каких артистов он похож и почему он подходит именно этому плейлисту. Отправляй его за две-три недели до даты релиза, а не после.

Большинство кураторов откажут, а многие вообще не ответят. Это нормально. Один небольшой плейлист с преданными слушателями может принести больше настоящих фанатов, чем огромный, где никто не дослушивает до конца.`,
    new_words: [w('streaming platform', 'стриминговая платформа'), w('curator', 'куратор (плейлиста)'), w('genre', 'жанр'), w('release date', 'дата релиза'), w('loyal', 'преданный, верный')],
    exercises: [
      q('According to the text, who is usually the best place to start?', 'Independent curators', ['Platform editors', 'Radio stations', 'Record labels']),
      q('When should you send your pitch?', 'Two or three weeks before the release date', ['On the release day', 'A month after the release', 'Only after the song is popular']),
      q('What is the main idea of the last paragraph?', 'A small playlist with loyal listeners can be worth more than a huge one', ['Curators always answer quickly', 'Big playlists are the only way to grow', 'You should never pitch to curators'])
    ]
  },
  {
    slug: 'en-b1-the-day-the-server-went-down', title: 'The Day the Server Went Down', theme: 'работа', level: 'B1', style: 'textbook',
    body: `It happened on a Friday afternoon, of course. Our client's online shop stopped working twenty minutes before a big sale was supposed to start.

At first everyone panicked. The client called three times in five minutes, and our manager kept asking, "When will it be back?" Nobody knew. Then Lena, our developer, said calmly, "Give me ten minutes. I need to check one thing."

It turned out that the outage was caused by a tiny mistake in an update we had made that morning. Luckily, we had a backup from the night before. Lena restored it, and the shop was online again in eighteen minutes.

On Monday we wrote the client a short apology and explained what we were going to change. Although the sale started late, they were not angry. "You told us the truth and you fixed it fast," the owner said. "That's what matters."`,
    translation_ru: `Это случилось в пятницу днём — конечно же. Интернет-магазин нашего клиента перестал работать за двадцать минут до начала большой распродажи.

Сначала все запаниковали. Клиент позвонил трижды за пять минут, а наш менеджер всё спрашивал: «Когда заработает?» Никто не знал. Тогда Лена, наш разработчик, спокойно сказала: «Дайте мне десять минут. Мне нужно проверить одну вещь».

Оказалось, что сбой вызвала крошечная ошибка в обновлении, которое мы сделали утром. К счастью, у нас была резервная копия с прошлой ночи. Лена восстановила её, и через восемнадцать минут магазин снова работал.

В понедельник мы написали клиенту короткое извинение и объяснили, что собираемся изменить. Хотя распродажа началась с опозданием, они не злились. «Вы сказали нам правду и быстро всё исправили, — сказал владелец. — Вот что важно».`,
    new_words: [w('to panic', 'паниковать'), w('outage', 'сбой, отключение (сервиса)'), w('update', 'обновление'), w('backup', 'резервная копия'), w('to restore', 'восстанавливать'), w('apology', 'извинение')],
    exercises: [
      q('What caused the problem?', 'A tiny mistake in a morning update', ['A hacker attack', 'The client deleted the shop', 'A power cut in the office']),
      q('How long did it take to get the shop online again?', 'Eighteen minutes', ['Ten minutes', 'Two hours', 'Until Monday']),
      q('Why was the client not angry in the end?', 'The team told the truth and fixed it fast', ['The sale was cancelled', 'They got the service for free', 'They never noticed the problem'])
    ]
  },
  {
    slug: 'en-b1-why-habits-beat-motivation', title: 'Why Habits Beat Motivation', theme: 'саморазвитие', level: 'B1', style: 'genre',
    body: `Motivation feels great, but it doesn't last. On Monday you promise yourself to study English every day. By Thursday you are tired, and the promise disappears. This is not because you are lazy. It's because motivation is a feeling, and feelings change.

Habits work differently. A habit is something you do almost automatically, like brushing your teeth. You don't need willpower for it, because it's part of your routine.

The trick is to make a new habit very small at first. Not "one hour of English a day", but "five cards while my coffee is ready." Small habits are easy to stick to, and once they become automatic, you can make them bigger.

You will also have setbacks: a busy week, an illness, a trip. That's fine. The rule is simple: never miss twice. One missed day is an accident; two missed days is the start of a new habit — the wrong one.`,
    translation_ru: `Мотивация — приятное чувство, но она проходит. В понедельник ты обещаешь себе заниматься английским каждый день. К четвергу ты устал, и обещание исчезает. Это не потому, что ты ленивый. Это потому, что мотивация — это чувство, а чувства меняются.

Привычки работают иначе. Привычка — это то, что ты делаешь почти автоматически, как чистишь зубы. Для неё не нужна сила воли, потому что она — часть твоего распорядка.

Секрет в том, чтобы сначала сделать новую привычку совсем маленькой. Не «час английского в день», а «пять карточек, пока готовится кофе». Маленьких привычек легко придерживаться, а когда они становятся автоматическими, их можно увеличивать.

У тебя будут и срывы: загруженная неделя, болезнь, поездка. Это нормально. Правило простое: никогда не пропускай дважды. Один пропущенный день — случайность, два — начало новой привычки, только неправильной.`,
    new_words: [w('motivation', 'мотивация'), w('habit', 'привычка'), w('willpower', 'сила воли'), w('routine', 'распорядок, рутина'), w('to stick to', 'придерживаться'), w('setback', 'неудача, срыв, откат')],
    exercises: [
      q('Why does the promise "disappear" by Thursday?', 'Because motivation is a feeling, and feelings change', ['Because the person is lazy', 'Because English is too difficult', 'Because Thursday is a busy day']),
      q('How should you start a new habit?', 'Make it very small at first', ['Do it for one hour every day', 'Wait until you feel motivated', 'Start several habits at once']),
      q('What does "never miss twice" mean?', 'One missed day is OK, but two in a row starts a bad pattern', ['You must never miss a single day', 'You should study twice a day', 'You can miss any two days a week'])
    ]
  },
  {
    slug: 'en-b1-a-calm-voice-in-a-meeting', title: 'A Calm Voice in a Meeting', theme: 'спокойный разговор', level: 'B1', style: 'genre',
    body: `Some people sound confident in English not because they know more words, but because they are not in a hurry. If you want to sound calm in a meeting, here are four simple things to practise.

First, pause. A short pause before you answer makes you look thoughtful, not lost. Native speakers do it all the time.

Second, cut the filler words. "Um", "like" and "you know" are normal in small amounts, but too many of them make you sound nervous. A silent pause is better than "um".

Third, if you don't know a word, rephrase. Instead of stopping, say it another way: "the person who rents the flat to you" works fine if you forget "landlord".

Finally, if someone interrupts you, don't speed up. Smile, wait, and say, "Can I just finish my point?" Polite, clear and calm — that's the voice people listen to.`,
    translation_ru: `Некоторые люди звучат уверенно на английском не потому, что знают больше слов, а потому, что никуда не спешат. Если хочешь звучать спокойно на встрече, вот четыре простые вещи, которые стоит тренировать.

Во-первых, делай паузы. Короткая пауза перед ответом делает тебя вдумчивым, а не растерянным. Носители языка делают так постоянно.

Во-вторых, убирай слова-паразиты. «Эм», «типа» и «ну, знаешь» нормальны в малых количествах, но когда их слишком много, ты звучишь нервно. Тихая пауза лучше, чем «эм».

В-третьих, если не знаешь слова, перефразируй. Вместо того чтобы замолкать, скажи по-другому: «человек, который сдаёт тебе квартиру» вполне подойдёт, если ты забыл «landlord».

И наконец, если тебя перебивают, не ускоряйся. Улыбнись, подожди и скажи: «Можно я закончу мысль?» Вежливо, ясно и спокойно — вот голос, который слушают.`,
    new_words: [w('confident', 'уверенный'), w('in a hurry', 'в спешке, торопясь'), w('thoughtful', 'вдумчивый'), w('filler words', 'слова-паразиты'), w('to rephrase', 'перефразировать'), w('to interrupt', 'перебивать')],
    exercises: [
      q('What does a short pause before answering show, according to the text?', 'That you are thoughtful, not lost', ['That you did not hear the question', 'That you are nervous', 'That you disagree']),
      q('What should you do if you forget a word?', 'Say it another way', ['Stop and look it up', 'Switch to Russian', 'Say "um" until you remember']),
      q('What should you do if someone interrupts you?', 'Stay calm and ask to finish your point', ['Speak faster and louder', 'Stop talking for the rest of the meeting', 'Interrupt them back'])
    ]
  },
  {
    slug: 'en-b1-selling-without-being-pushy', title: 'Selling Without Being Pushy', theme: 'маркетинг и продажи', level: 'B1', style: 'textbook',
    body: `Nobody likes a pushy salesperson. You know the type: they talk all the time, they don't hear your questions, and they want you to sign today. Good sales work the opposite way.

The best salespeople listen more than they talk. On the first call, they ask about the client's business and try to find the real pain point. A roofer might say he needs "more marketing", but the real problem could be that nobody answers the phone on Saturdays.

When you understand the problem, you can offer something that actually helps. Be honest about what you can and cannot do. If your service is not right for this client, say so. It sounds strange, but it builds trust, and people remember it.

Then follow up — politely and not too often. One short message a week later is enough. Unless the client says no, keep the door open. Many deals close on the third or fourth contact, not the first.`,
    translation_ru: `Никто не любит навязчивых продавцов. Ты знаешь этот тип: они всё время говорят, не слышат твоих вопросов и хотят, чтобы ты подписал договор сегодня же. Хорошие продажи работают наоборот.

Лучшие продавцы больше слушают, чем говорят. На первом звонке они расспрашивают о бизнесе клиента и пытаются найти настоящую «боль». Кровельщик может сказать, что ему нужно «больше маркетинга», а настоящая проблема может быть в том, что по субботам никто не берёт трубку.

Когда понимаешь проблему, можешь предложить то, что реально поможет. Будь честен в том, что ты можешь, а что нет. Если твоя услуга не подходит этому клиенту — скажи это. Звучит странно, но это строит доверие, и люди это запоминают.

Потом напомни о себе — вежливо и не слишком часто. Одного короткого сообщения через неделю достаточно. Если клиент не сказал «нет», держи дверь открытой. Многие сделки закрываются на третьем или четвёртом контакте, а не на первом.`,
    new_words: [w('pushy', 'навязчивый, напористый'), w('salesperson', 'продавец'), w('trust', 'доверие'), w('to follow up', 'напомнить о себе, связаться повторно'), w('to keep the door open', 'оставлять возможность (для продолжения)')],
    exercises: [
      q('What do the best salespeople do on the first call?', 'Listen and look for the real pain point', ['Ask the client to sign immediately', 'Talk about their own company for an hour', 'Send a long price list']),
      q("What was the roofer's real problem in the example?", 'Nobody answered the phone on Saturdays', ['His website was too expensive', 'He had too many clients', 'His prices were too low']),
      q('According to the text, when do many deals close?', 'On the third or fourth contact', ['On the first call', 'Only after a discount', 'Never without a meeting'])
    ]
  },
  {
    slug: 'en-b1-a-night-in-austin', title: 'A Night in Austin', theme: 'музыкальная индустрия', level: 'B1', style: 'genre',
    body: `Austin, Texas, calls itself the live music capital of the world, and after one night there it's easy to see why. On a single street you can hear blues, country, punk and hip-hop, sometimes in the same building.

We went to a small venue that held maybe two hundred people. The show was sold out, so the room was crowded and hot. The opening act was a young singer with just a guitar. Nobody knew her, but by the third song the whole room was quiet and listening.

The main band came on at eleven. They played for almost two hours, and when they finished, the crowd shouted until they came back for an encore. After the show, the musicians stood at the merch table themselves, selling T-shirts and talking to fans.

That's the thing about American live music: the big stars are on the radio, but the real culture lives in rooms like this one.`,
    translation_ru: `Остин в Техасе называет себя мировой столицей живой музыки, и после одной ночи там легко понять почему. На одной улице можно услышать блюз, кантри, панк и хип-хоп — иногда в одном здании.

Мы пошли в небольшой клуб, вмещавший человек двести. Все билеты были распроданы, так что в зале было тесно и жарко. На разогреве выступала молодая певица с одной гитарой. Её никто не знал, но к третьей песне весь зал затих и слушал.

Основная группа вышла в одиннадцать. Они играли почти два часа, а когда закончили, публика кричала, пока они не вернулись на бис. После концерта музыканты сами стояли у стола с мерчем, продавали футболки и болтали с фанатами.

В этом и суть американской живой музыки: большие звёзды звучат по радио, а настоящая культура живёт в таких вот залах.`,
    new_words: [w('capital', 'столица'), w('venue', 'площадка, место проведения (концерта)'), w('sold out', 'распроданный (о билетах)'), w('opening act', 'разогрев (на концерте)'), w('encore', 'выход на бис'), w('merch', 'мерч, атрибутика артиста')],
    exercises: [
      q('Why was the room crowded and hot?', 'The show was sold out', ['The air conditioning was broken', 'It was a free festival', 'The venue was outside']),
      q('What happened during the opening act?', 'By the third song the whole room was listening quietly', ['People left the room', 'The singer stopped after one song', 'The main band joined her']),
      q('What did the musicians do after the show?', 'Sold T-shirts and talked to fans themselves', ['Left through a back door', 'Gave a TV interview', 'Played another full concert'])
    ]
  },
  {
    slug: 'en-b1-learning-on-the-commute', title: 'Learning on the Commute', theme: 'изучение языка', level: 'B1', style: 'textbook',
    body: `My commute to work takes forty minutes each way. For years I spent that time scrolling through my phone. Then a friend asked me, "How many hours a week do you spend on the bus?" I counted: almost seven. That was enough time for a whole language course.

So I changed one thing. Instead of social media, I opened my flashcards. At first I tried to memorize ten new words every trip, but it was too much and I forgot most of them. Now I do something simpler: I review the cards that are due and learn three new ones.

When I meet a word I don't know in a song or a video, I look it up and add it to my deck. Words that come from my own life are much easier to remember than words from a list.

After six months I noticed the progress. I can follow podcasts without pausing every minute, and last week I understood a whole film without subtitles.`,
    translation_ru: `Дорога на работу занимает у меня сорок минут в одну сторону. Годами я тратил это время на то, чтобы листать ленту в телефоне. Потом друг спросил меня: «Сколько часов в неделю ты проводишь в автобусе?» Я посчитал: почти семь. Этого времени хватило бы на целый языковой курс.

Поэтому я изменил одну вещь. Вместо соцсетей я открыл свои карточки. Сначала я пытался заучивать по десять новых слов за поездку, но это было слишком много, и большинство я забывал. Теперь я делаю проще: повторяю карточки, которым пришёл срок, и учу три новые.

Когда я встречаю незнакомое слово в песне или видео, я ищу его значение и добавляю в свою колоду. Слова из моей собственной жизни запоминаются гораздо легче, чем слова из списка.

Через полгода я заметил прогресс. Я могу слушать подкасты, не останавливая их каждую минуту, а на прошлой неделе понял целый фильм без субтитров.`,
    new_words: [w('commute', 'дорога на работу и обратно'), w('to scroll', 'листать (ленту, экран)'), w('flashcard', 'карточка (для заучивания)'), w('to memorize', 'заучивать наизусть'), w('to look up', 'искать (значение слова, информацию)'), w('subtitles', 'субтитры')],
    exercises: [
      q('How much time does the writer spend on the bus each week?', 'Almost seven hours', ['Forty minutes', 'Two hours', 'Ten hours']),
      q('Why did learning ten new words per trip not work?', 'It was too much and he forgot most of them', ['The bus was too noisy', 'The app was too expensive', 'He had no internet']),
      q('Which words are easier to remember, according to the writer?', 'Words that come from his own life', ['Words from a printed list', 'Very long words', 'Words his teacher chooses'])
    ]
  },
  {
    slug: 'en-b1-one-review-changed-everything', title: 'One Review Changed Everything', theme: 'маркетинг и продажи', level: 'B1', style: 'genre',
    body: `Daniel owns a small window cleaning company. For three years he had a good business and only twelve online reviews. Then one morning he found a one-star review: "They were late and left water on my floor. Never again."

His first reaction was anger. He wanted to write a long reply explaining that the customer was difficult. Instead, he waited until the evening and wrote something short: "You're right — we were late, and we should have cleaned up properly. I'd like to come back and fix it for free."

The customer accepted. A week later she changed her review to four stars and added, "The owner really cares."

Something interesting happened next. New customers started mentioning that reply when they called. Daniel realized that people don't expect a company to be perfect. They want to see how it behaves when something goes wrong. Now he asks every happy customer for a review, and he answers every single one, good or bad.`,
    translation_ru: `У Дэниела небольшая компания по мойке окон. Три года у него был хороший бизнес и всего двенадцать отзывов в интернете. А однажды утром он нашёл отзыв на одну звезду: «Опоздали и оставили воду на полу. Больше никогда».

Первой его реакцией была злость. Ему хотелось написать длинный ответ и объяснить, что клиентка сама тяжёлая. Вместо этого он дождался вечера и написал коротко: «Вы правы — мы опоздали, и нам следовало как следует убрать за собой. Я бы хотел приехать снова и исправить всё бесплатно».

Клиентка согласилась. Через неделю она поменяла отзыв на четыре звезды и добавила: «Владельцу действительно не всё равно».

Дальше случилось интересное. Новые клиенты стали упоминать этот ответ, когда звонили. Дэниел понял, что люди не ждут от компании идеальности. Они хотят видеть, как она ведёт себя, когда что-то идёт не так. Теперь он просит отзыв у каждого довольного клиента и отвечает на каждый — хороший или плохой.`,
    new_words: [w('review', 'отзыв'), w('reaction', 'реакция'), w('to clean up', 'убрать (за собой)'), w('to accept', 'принимать, соглашаться'), w('to behave', 'вести себя')],
    exercises: [
      q('What did Daniel want to do first after reading the review?', 'Write a long reply saying the customer was difficult', ['Delete the review', 'Close the company', 'Call the police']),
      q('What did Daniel actually offer the customer?', 'To come back and fix it for free', ['A discount on the next job', 'Money back and a gift', 'Nothing, just an apology']),
      q('What did Daniel learn from this?', "People care about how a company behaves when something goes wrong", ['Bad reviews should always be deleted', 'Customers expect perfect service', 'Reviews are not important for small companies'])
    ]
  },
  {
    slug: 'en-b1-moving-abroad', title: 'Moving Abroad: The First Three Months', theme: 'путешествия', level: 'B1', style: 'textbook',
    body: `People imagine that moving abroad is one big adventure. In reality, the first weeks are mostly paperwork. When I moved to Dubai for work, I spent my first month waiting in offices: the visa, a bank account, a phone number, a flat.

The second month was harder in a different way. The excitement was gone, and I felt homesick. I missed my mother's food, my friends, even the cold winters. Everything was a little bit different — how people greet each other, how they say no, how they plan a meeting. That's what culture shock really feels like: not one big shock, but a hundred small surprises.

In the third month I started to settle in. I found a favorite cafe, joined a running club and made two good friends. My English improved fast because I had to use it every day.

If you are planning to move, my advice is simple: be patient with yourself. The first three months are not the real experience. They are just the entrance.`,
    translation_ru: `Люди представляют переезд за границу как одно большое приключение. На самом деле первые недели — это в основном бумажная волокита. Когда я переехал в Дубай по работе, первый месяц я провёл в очередях в разных офисах: виза, банковский счёт, номер телефона, квартира.

Второй месяц был тяжёлым по-другому. Восторг прошёл, и я затосковал по дому. Я скучал по маминой еде, по друзьям, даже по холодным зимам. Всё было чуть-чуть по-другому — как люди здороваются, как говорят «нет», как планируют встречу. Вот что такое культурный шок на самом деле: не один большой шок, а сотня маленьких сюрпризов.

На третий месяц я начал обживаться. Я нашёл любимое кафе, записался в беговой клуб и завёл двух хороших друзей. Мой английский быстро улучшился, потому что мне приходилось пользоваться им каждый день.

Если ты планируешь переезд, мой совет прост: будь терпелив к себе. Первые три месяца — это ещё не настоящий опыт. Это только вход.`,
    new_words: [w('adventure', 'приключение'), w('paperwork', 'бумажная волокита, документы'), w('visa', 'виза'), w('homesick', 'тоскующий по дому'), w('culture shock', 'культурный шок'), w('to settle in', 'обжиться, освоиться')],
    exercises: [
      q('What did the writer mostly do in the first month?', 'Paperwork: visa, bank account, phone number, flat', ['Travel around the country', 'Go to parties every night', 'Study English in a school']),
      q('How does the writer describe culture shock?', 'A hundred small surprises', ['One big shock on the first day', 'A kind of illness', 'Something only tourists feel']),
      q('What is the main advice in the last paragraph?', 'Be patient with yourself', ['Never move abroad', 'Learn the language before you move', 'Go back home after three months'])
    ]
  },
  {
    slug: 'en-b1-how-a-trend-goes-viral', title: 'How a Trend Goes Viral', theme: 'соцсети и стримы', level: 'B1', style: 'genre',
    body: `Almost every viral trend starts in the same way: one person does something simple that others can easily copy. A dance, a sound, a question, a format. If it's too complicated, the trend dies.

Next, the algorithm notices that people watch the video to the end and share it. It shows the video to more people, and some of them make their own version. Each new version is a little bit different, which keeps the trend fresh.

For brands, this is both a chance and a trap. Joining a trend early can bring thousands of views for almost no money. But joining too late looks desperate, and joining a trend that doesn't fit your brand looks fake.

The best brands treat trends like conversations. They don't just copy the format; they add something only they can say. A short caption with your own point of view is often more important than the video itself.`,
    translation_ru: `Почти любой вирусный тренд начинается одинаково: один человек делает что-то простое, что другие легко могут повторить. Танец, звук, вопрос, формат. Если это слишком сложно, тренд умирает.

Дальше алгоритм замечает, что люди досматривают видео до конца и делятся им. Он показывает видео большему числу людей, и некоторые из них делают свою версию. Каждая новая версия немного отличается — так тренд остаётся свежим.

Для брендов это одновременно шанс и ловушка. Если подхватить тренд рано, можно получить тысячи просмотров почти бесплатно. Но если подхватить его слишком поздно, это выглядит отчаянно, а тренд, который не подходит бренду, выглядит фальшиво.

Лучшие бренды относятся к трендам как к разговору. Они не просто копируют формат, а добавляют то, что могут сказать только они. Короткая подпись со своей точкой зрения часто важнее самого видео.`,
    new_words: [w('trend', 'тренд'), w('trap', 'ловушка'), w('desperate', 'отчаянный'), w('caption', 'подпись (к посту)')],
    exercises: [
      q('Why does a trend die if it is too complicated?', 'Other people cannot easily copy it', ['The algorithm deletes it', 'Brands stop paying for it', 'It becomes too popular']),
      q('Why does joining a trend too late look bad?', 'It looks desperate', ['It costs too much money', 'It breaks the rules of the platform', 'Nobody can see the video']),
      q('What do the best brands add to a trend?', 'Their own point of view', ['A bigger budget', 'A famous actor', 'Longer videos'])
    ]
  },

  // ------------------------------------------------------------------ B2
  {
    slug: 'en-b2-royalties-explained', title: 'Royalties, Explained Without the Headache', theme: 'музыкальная индустрия', level: 'B2', style: 'genre',
    body: `Every time a song is streamed, played on the radio or used in an advert, someone gets paid. The tricky part is working out who — because one song actually contains two separate copyrights.

The first is the master recording: the specific recording you hear. It usually belongs to whoever paid for it — either the artist or the label. The second is the composition: the melody and the lyrics. That belongs to the songwriters and, often, their publisher.

Royalties flow through both sides. The master side earns from streams and sales; the publishing side earns from streams too, but also from radio, live performances and other artists covering the song.

When a label offers an advance, it's tempting to see it as free money. It isn't. An advance is essentially a loan that the label recovers from your future royalties, so you might not see another cent until it's paid back. Before signing anything, find out which rights you're giving away, for how long, and in which territories.`,
    translation_ru: `Каждый раз, когда песню включают на стриминге, ставят по радио или используют в рекламе, кто-то получает деньги. Сложность в том, чтобы понять кто, ведь в одной песне на самом деле два отдельных авторских права.

Первое — мастер-запись: та конкретная запись, которую ты слышишь. Обычно она принадлежит тому, кто за неё заплатил, — артисту или лейблу. Второе — сама композиция: мелодия и текст. Она принадлежит авторам песни и часто их издателю.

Отчисления идут по обеим линиям. Мастер приносит деньги со стримов и продаж; издательская сторона тоже получает со стримов, но ещё и с радио, концертов и с того, что другие артисты делают кавер на песню.

Когда лейбл предлагает аванс, хочется увидеть в нём бесплатные деньги. Это не так. Аванс — по сути заём, который лейбл возвращает себе из твоих будущих отчислений, так что ты можешь не увидеть ни цента, пока он не отбит. Прежде чем что-то подписывать, выясни, какие права ты отдаёшь, на какой срок и на каких территориях.`,
    new_words: [w('royalties', 'роялти, авторские отчисления'), w('copyright', 'авторское право'), w('master recording', 'мастер-запись'), w('publisher', 'издатель (музыкальный)'), w('advance', 'аванс'), w('territory', 'территория (действия прав)')],
    exercises: [
      q('What are the two copyrights in one song?', 'The master recording and the composition', ['The lyrics and the music video', 'The radio rights and the streaming rights', 'The artist name and the album cover']),
      q('Which side earns money when other artists cover the song?', 'The publishing side', ['The master side', 'Neither side', 'Only the label']),
      q('What is an advance, according to the text?', 'Essentially a loan recovered from future royalties', ['A free bonus for signing', 'A payment for live concerts', 'Money the label pays the publisher'])
    ]
  },
  {
    slug: 'en-b2-in-praise-of-mundane-days', title: 'In Praise of Mundane Days', theme: 'саморазвитие', level: 'B2', style: 'genre',
    body: `We tend to measure our lives by their glorious moments: the launch that went perfectly, the trip to the ocean, the night the crowd sang along. Everything in between gets filed under "ordinary", and quietly forgotten.

And yet most of a life is made of seemingly mundane days. Making breakfast. Answering emails. Walking the same street to the same office. If we only feel alive during the highlights, we are, in effect, absent for most of our own story.

There's a quiet skill in learning to savor the ordinary. It isn't about pretending every day is special. It's about noticing: the first sip of coffee, a colleague's joke, the light on the wall at five o'clock. Being mindful of these things doesn't make a dull day exciting, but it does make it yours.

Paradoxically, people who appreciate the ordinary often handle the extraordinary better. They aren't constantly chasing the next high, so the monotony between big moments doesn't feel like a punishment. It feels like life.`,
    translation_ru: `Мы склонны измерять свою жизнь её великолепными моментами: запуск, который прошёл идеально, поездка к океану, вечер, когда весь зал пел вместе с тобой. Всё, что между ними, откладывается в папку «обычное» и тихо забывается.

И всё же большая часть жизни состоит из казалось бы обыденных дней. Приготовить завтрак. Ответить на письма. Пройти по той же улице в тот же офис. Если мы чувствуем себя живыми только в яркие моменты, то по сути отсутствуем в большей части собственной истории.

Есть тихое умение — научиться смаковать обычное. Дело не в том, чтобы притворяться, будто каждый день особенный. Дело в том, чтобы замечать: первый глоток кофе, шутку коллеги, свет на стене в пять часов. Осознанность не делает скучный день захватывающим, но делает его твоим.

Как ни парадоксально, люди, которые ценят обычное, часто лучше справляются с необычным. Они не гонятся постоянно за следующим пиком, поэтому однообразие между большими моментами не ощущается наказанием. Оно ощущается жизнью.`,
    new_words: [w('to measure', 'измерять'), w('highlight', 'яркий момент, главное событие'), w('mindful', 'осознанный, внимательный'), w('monotony', 'однообразие, монотонность'), w('paradoxically', 'как ни парадоксально')],
    exercises: [
      q('What does the writer say most of a life is made of?', 'Seemingly mundane days', ['Glorious moments', 'Trips and holidays', 'Big career successes']),
      q('What does learning to savor the ordinary mean here?', 'Noticing small things, not pretending every day is special', ['Making every day as exciting as possible', 'Avoiding routine completely', 'Planning a big event every week']),
      q('Why do such people handle the extraordinary better?', "They aren't constantly chasing the next high", ['They have more money', 'They never feel bored', 'They avoid big moments'])
    ]
  },
  {
    slug: 'en-b2-negotiating-a-sponsorship', title: 'Negotiating a Sponsorship Deal', theme: 'маркетинг и продажи', level: 'B2', style: 'textbook',
    body: `When a brand wants to sponsor a streamer, the first message usually sounds generous: "We love your content and would like to work with you." The real negotiation begins when the details arrive.

Start by asking for the deliverables in writing. How many streams? How long should the product be on screen? Is there a link in the description, a discount code, a dedicated segment? Vague deliverables are where most disputes come from.

Next, know your numbers. A simple rate card — your average viewers, audience age, countries and engagement — makes you look professional and anchors the conversation around your value, not their budget.

Be careful with exclusivity. A clause that stops you from working with any competitor for twelve months might cost you more than the deal pays. If they insist, it should come with a higher fee.

Finally, don't be afraid to say, "Let me think about it." The person who is in a hurry usually accepts the worse terms.`,
    translation_ru: `Когда бренд хочет спонсировать стримера, первое сообщение обычно звучит щедро: «Нам нравится ваш контент, и мы хотели бы поработать с вами». Настоящие переговоры начинаются, когда приходят детали.

Начни с того, чтобы попросить перечень того, что от тебя ждут, в письменном виде. Сколько стримов? Сколько времени продукт должен быть на экране? Нужна ли ссылка в описании, промокод, отдельный сегмент? Размытые обязательства — главный источник споров.

Дальше — знай свои цифры. Простой прайс с показателями — средний онлайн, возраст аудитории, страны и вовлечённость — делает тебя профессиональным и привязывает разговор к твоей ценности, а не к их бюджету.

Осторожнее с эксклюзивностью. Пункт, который запрещает тебе работать с любым конкурентом двенадцать месяцев, может стоить тебе больше, чем приносит сделка. Если настаивают — это должно идти с более высоким гонораром.

И наконец, не бойся сказать: «Дайте мне подумать». Тот, кто спешит, обычно соглашается на худшие условия.`,
    new_words: [w('to sponsor', 'спонсировать'), w('negotiation', 'переговоры'), w('deliverables', 'результаты/объём работ по договору'), w('dispute', 'спор, разногласие'), w('rate card', 'прайс-лист (с показателями аудитории)'), w('exclusivity', 'эксклюзивность')],
    exercises: [
      q('Where do most disputes come from, according to the text?', 'Vague deliverables', ['Late payments', 'Bad stream quality', 'Too many viewers']),
      q('What does a rate card help you do?', 'Anchor the conversation around your value, not their budget', ['Hide your real numbers', 'Avoid talking about money', 'Get a longer contract']),
      q('What should happen if a brand insists on exclusivity?', 'It should come with a higher fee', ['You should always refuse the deal', 'You should accept it for free', 'You should ask for a shorter stream'])
    ]
  },
  {
    slug: 'en-b2-why-we-overthink', title: 'Why We Overthink, and How to Stop', theme: 'спокойный разговор', level: 'B2', style: 'genre',
    body: `You send a message to a client and get no reply for three hours. By the second hour your mind has already written the whole story: they hated the offer, they're talking to another agency, you've lost them. Then they answer: "Sorry, I was in a meeting. Sounds great."

This is overthinking, and it's especially common when we feel vulnerable — in a new job, a new country, or a second language. The brain fills every silence with the worst-case scenario, because uncertainty feels more dangerous than bad news.

Rumination rarely solves anything. It feels like work, but it's just the same thought going round in circles. A few things help. Name it: "I'm overthinking this." Set a time limit for worrying. Ask yourself what you actually know, as opposed to what you're imagining.

And notice that self-doubt and apprehension aren't signs that you're failing. Usually they mean you're doing something that matters to you. The goal isn't to never feel them, but to stop letting them make your decisions.`,
    translation_ru: `Ты отправляешь сообщение клиенту, и три часа нет ответа. Ко второму часу твоя голова уже написала всю историю: им не понравилось предложение, они общаются с другим агентством, ты их потерял. А потом приходит ответ: «Извини, был на встрече. Звучит отлично».

Это и есть «накручивание», и оно особенно часто бывает, когда мы чувствуем себя уязвимыми — на новой работе, в новой стране или на неродном языке. Мозг заполняет любую тишину худшим сценарием, потому что неизвестность кажется опаснее плохих новостей.

Пережёвывание мыслей редко что-то решает. Оно похоже на работу, но это просто одна и та же мысль, бегающая по кругу. Помогают несколько вещей. Назови это: «Я себя накручиваю». Выдели время на беспокойство. Спроси себя, что ты знаешь на самом деле, а что только воображаешь.

И заметь: неуверенность в себе и тревога — не признаки того, что у тебя не получается. Обычно они значат, что ты делаешь что-то важное для себя. Цель не в том, чтобы никогда их не чувствовать, а в том, чтобы перестать позволять им принимать решения за тебя.`,
    new_words: [w('worst-case scenario', 'худший сценарий'), w('uncertainty', 'неопределённость, неизвестность'), w('rumination', 'зацикливание на мыслях, «пережёвывание»'), w('going round in circles', 'ходить по кругу')],
    exercises: [
      q('Why does the brain fill silence with the worst-case scenario, according to the text?', 'Uncertainty feels more dangerous than bad news', ['Bad news is usually true', 'Clients usually reply quickly', 'People enjoy worrying']),
      q('Which of these is NOT one of the suggestions?', 'Send the client another message immediately', ['Name it: "I\'m overthinking this"', 'Set a time limit for worrying', 'Separate what you know from what you imagine']),
      q('What do self-doubt and apprehension usually mean, according to the writer?', "You're doing something that matters to you", ["You're failing at your job", 'You should change your plans', 'You need more rest'])
    ]
  },
  {
    slug: 'en-b2-entering-a-new-market', title: 'Entering a New Market Without Getting Lost in Translation', theme: 'маркетинг и продажи', level: 'B2', style: 'textbook',
    body: `A campaign that works brilliantly at home can fall completely flat abroad. The product hasn't changed; the context has. That's why entering a new market starts with research, not with translation.

First, find out who your target audience actually is in that country. The same product might be a luxury in one market and an everyday item in another, which changes everything from pricing to the tone of your ads.

Then think about localization, which is much broader than language. It covers humor, colors, holidays, payment methods, even how direct you can be. American audiences, for instance, often respond well to bold, confident claims, while in some other cultures the same message would sound arrogant.

Finally, adapt instead of copying. Keep the core of your brand — what you stand for — but let local people shape how it's expressed. The most successful international brands feel global and local at the same time, and that balance comes from listening, not from a dictionary.`,
    translation_ru: `Кампания, которая блестяще работает дома, за границей может полностью провалиться. Продукт не изменился — изменился контекст. Поэтому выход на новый рынок начинается с исследования, а не с перевода.

Сначала выясни, кто на самом деле твоя целевая аудитория в этой стране. Один и тот же продукт может быть роскошью на одном рынке и повседневной вещью на другом, а это меняет всё — от цен до тона рекламы.

Затем подумай о локализации, которая гораздо шире, чем язык. Это юмор, цвета, праздники, способы оплаты и даже то, насколько прямо можно говорить. Американская аудитория, например, часто хорошо реагирует на смелые, уверенные заявления, тогда как в некоторых других культурах то же самое прозвучало бы высокомерно.

И наконец, адаптируй, а не копируй. Сохрани ядро бренда — то, за что ты стоишь, — но позволь местным людям определить, как это выражается. Самые успешные международные бренды ощущаются одновременно глобальными и местными, и этот баланс берётся из умения слушать, а не из словаря.`,
    new_words: [w('to fall flat', 'провалиться, не произвести впечатления'), w('target audience', 'целевая аудитория'), w('luxury', 'роскошь, предмет роскоши'), w('localization', 'локализация'), w('arrogant', 'высокомерный'), w('to stand for', 'отстаивать, олицетворять (ценности)')],
    exercises: [
      q('According to the text, what should entering a new market start with?', 'Research', ['Translation', 'A bigger budget', 'Hiring a famous actor']),
      q('What does localization include besides language?', 'Humor, colors, holidays, payment methods and directness', ['Only the product name', 'Only the website design', 'Only the prices']),
      q('What is the main advice in the last paragraph?', 'Keep the core of the brand, but let local people shape how it is expressed', ['Copy the home campaign exactly', 'Change the brand completely for each country', 'Use only global English ads'])
    ]
  },
  {
    slug: 'en-b2-the-art-of-the-cold-email', title: 'The Art of the Cold Email', theme: 'маркетинг и продажи', level: 'B2', style: 'genre',
    body: `A cold email is a message to someone who doesn't know you and didn't ask to hear from you. Most of them end up in the bin within two seconds. The ones that survive have a few things in common.

The subject line does most of the work. It should be short, specific and slightly curious — "Quick question about your Google reviews" beats "Partnership opportunity" every time. Generic subject lines are a big reason for low open rates.

The first sentence must be about them, not about you. Show that you've actually looked at their business: mention a recent post, a new location, a review. Personalizing even one line can double your reply rate.

Keep the body to four or five sentences. Explain the problem you noticed, the result you can offer, and nothing else. Then finish with a single, easy call to action: not "let me know your thoughts", but "Would a 10-minute call on Thursday work?"

And if they don't answer, one polite follow-up is fine. Three is spam.`,
    translation_ru: `Холодное письмо — это сообщение человеку, который тебя не знает и не просил ему писать. Большинство таких писем отправляются в корзину за две секунды. У тех, что выживают, есть несколько общих черт.

Основную работу делает тема письма. Она должна быть короткой, конкретной и слегка интригующей: «Короткий вопрос про ваши отзывы в Google» каждый раз выигрывает у «Предложение о сотрудничестве». Безликие темы — одна из главных причин низкого процента открытий.

Первое предложение должно быть о них, а не о тебе. Покажи, что ты действительно посмотрел на их бизнес: упомяни недавний пост, новую точку, отзыв. Персонализация даже одной строки может удвоить процент ответов.

Ограничь основной текст четырьмя-пятью предложениями. Объясни проблему, которую ты заметил, результат, который можешь предложить, — и больше ничего. Затем закончи одним простым призывом к действию: не «дайте знать, что думаете», а «Удобно ли созвониться на 10 минут в четверг?»

И если не отвечают, одно вежливое напоминание — нормально. Три — это спам.`,
    new_words: [w('cold email', 'холодное письмо (незнакомому адресату)'), w('subject line', 'тема письма'), w('generic', 'шаблонный, безликий'), w('open rate', 'процент открытий (писем)'), w('to personalize', 'персонализировать'), w('call to action', 'призыв к действию')],
    exercises: [
      q('Which subject line does the text recommend as better?', '"Quick question about your Google reviews"', ['"Partnership opportunity"', '"Hello"', '"Our new prices for 2027"']),
      q('What should the first sentence of a cold email be about?', 'The recipient and their business', ['Your company history', 'Your prices', 'A joke to break the ice']),
      q('How many follow-ups does the writer consider acceptable?', 'One polite follow-up', ['Three follow-ups', 'None at all', 'One every day until they answer'])
    ]
  }
];

function seed() {
  const existsStmt = db.prepare('SELECT id FROM reading_texts WHERE slug = ?');
  const maxOrder = db.prepare('SELECT COALESCE(MAX(order_index), -1) AS m FROM reading_texts');
  const insertText = db.prepare(
    `INSERT INTO reading_texts (language, slug, title, theme, level, style, body, order_index, translation_ru)
     VALUES ('en', @slug, @title, @theme, @level, @style, @body, @order_index, @translation_ru)`
  );
  const insertWord = db.prepare('INSERT INTO reading_new_words (text_id, term, translation_ru, position) VALUES (?, ?, ?, ?)');
  const insertExercise = db.prepare(
    'INSERT INTO reading_exercises (text_id, prompt, correct_answer, distractors, position) VALUES (?, ?, ?, ?, ?)'
  );

  let inserted = 0;
  const skipped = [];
  db.transaction(() => {
    let order = maxOrder.get().m;
    for (const text of TEXTS) {
      if (existsStmt.get(text.slug)) {
        skipped.push(text.slug);
        continue;
      }
      order += 1;
      const { lastInsertRowid: id } = insertText.run({ ...text, order_index: order });
      text.new_words.forEach((nw, i) => insertWord.run(id, nw.term, nw.translation_ru, i));
      text.exercises.forEach((e, i) => insertExercise.run(id, e.prompt, e.correct_answer, JSON.stringify(e.distractors), i));
      inserted += 1;
    }
  })();

  console.log(`Inserted ${inserted} English reading texts (${TEXTS.length} candidates, ${skipped.length} already existed).`);
  if (skipped.length > 0) console.log('Skipped:', skipped);
}

seed();
