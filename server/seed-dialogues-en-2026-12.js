// Dialogues, English, batch 2 (2026-12-17): 20 original dialogues -- until
// now the only English one was the roofing sales call, and Kazakh is
// switched off for the main user, so the tab showed a single dialogue.
// Themes follow the user's English goals: the US music market, marketing
// and sales, calm conversation, streams, plus travel basics. Levels 5×A2,
// 10×B1, 5×B2. Lines work in the diagnosed weak spots naturally (Past
// Perfect, "at a marketing agency", "free time" without an article,
// has/already word order, these). "You" lines are translated without
// grammatical gender. new_words lists only words and phrases not already in
// the English deck, alone or inside a phrase card (checked 2026-12-17).
// Content: run in every DB via scripts/for-each-db.js; idempotent by slug.
import { db } from './db/index.js';

const L = (speaker, text, translation_ru) => ({ speaker, text, translation_ru });
const W = (term, translation_ru) => ({ term, translation_ru });

const DIALOGUES = [
  {
    slug: 'en-dialogue-small-talk-before-meeting', title: 'Small Talk Before a Meeting', scenario: 'спокойный разговор, перед встречей', level: 'A2',
    lines: [
      L('Sam', "Hi! Come in, we're just waiting for Lisa.", 'Привет! Заходи, ждём только Лизу.'),
      L('You', 'No problem. How was your weekend?', 'Без проблем. Как прошли выходные?'),
      L('Sam', 'Really nice, thanks. We went to the lake with the kids. And you?', 'Очень хорошо, спасибо. Ездили с детьми на озеро. А у тебя?'),
      L('You', "Pretty quiet. I didn't have much free time, so I just stayed home and read.", 'Довольно спокойно. Свободного времени было немного, так что весь день дома с книжкой.'),
      L('Sam', "Sometimes that's the best kind of weekend.", 'Иногда это лучшие выходные.'),
      L('You', 'True. Is it always this cold here in December?', 'Правда. Здесь в декабре всегда так холодно?'),
      L('Sam', 'Usually it\'s worse! Do you know about the café on the second floor?', 'Обычно ещё хуже! Знаешь про кофейню на втором этаже?'),
      L('You', 'Not yet. Is it good?', 'Ещё нет. Хорошая?'),
      L('Sam', "The best in the building. Oh, here's Lisa. Let's start.", 'Лучшая в здании. О, вот и Лиза. Начинаем.'),
    ],
    new_words: [W('small talk', 'светская беседа, лёгкий разговор ни о чём')],
  },
  {
    slug: 'en-dialogue-cafe-abroad', title: 'Ordering Coffee Abroad', scenario: 'путешествия, кафе', level: 'A2',
    lines: [
      L('Barista', 'Hi there! What can I get you?', 'Здравствуйте! Что вам приготовить?'),
      L('You', 'Hi! Can I have a large latte with oat milk, please?', 'Здравствуйте! Можно большой латте на овсяном молоке?'),
      L('Barista', 'Sure. For here or to go?', 'Конечно. Здесь или с собой?'),
      L('You', 'For here. Do you have wifi?', 'Здесь. У вас есть вайфай?'),
      L('Barista', 'We do. The password is on the receipt.', 'Есть. Пароль на чеке.'),
      L('You', 'Great. How much is it?', 'Отлично. Сколько с меня?'),
      L('Barista', "That's five fifty. Card or cash?", 'Пять пятьдесят. Картой или наличными?'),
      L('You', 'Card, please.', 'Картой, пожалуйста.'),
      L('Barista', 'Perfect. Can I get a name for the order?', 'Отлично. На какое имя записать заказ?'),
      L('You', "Sure, it's Alex.", 'Конечно, Алекс.'),
      L('Barista', "Thanks, Alex. It'll be ready in a couple of minutes.", 'Спасибо, Алекс. Будет готово через пару минут.'),
    ],
    new_words: [W('for here or to go', 'здесь или с собой'), W('oat milk', 'овсяное молоко')],
  },
  {
    slug: 'en-dialogue-hotel-check-in', title: 'Checking In at a Hotel', scenario: 'путешествия, отель', level: 'A2',
    lines: [
      L('Receptionist', 'Good evening. Do you have a reservation?', 'Добрый вечер. У вас есть бронь?'),
      L('You', "Yes, it's under Alex Petrov, for three nights.", 'Да, на имя Алекс Петров, на три ночи.'),
      L('Receptionist', 'Let me check... Yes, here it is. Can I see your passport, please?', 'Сейчас посмотрю... Да, вот. Можно ваш паспорт?'),
      L('You', 'Here you go. Is breakfast included?', 'Вот, пожалуйста. Завтрак включён?'),
      L('Receptionist', 'It is. Breakfast is from seven to ten on the first floor.', 'Да. Завтрак с семи до десяти на первом этаже.'),
      L('You', 'Great. And what time is check-out?', 'Отлично. А во сколько выезд?'),
      L('Receptionist', 'At noon. Your room is 412, on the fourth floor.', 'В полдень. Ваш номер 412, на четвёртом этаже.'),
      L('You', "Hi, sorry to bother you. The air conditioner in my room doesn't work.", 'Здравствуйте, извините за беспокойство. В номере не работает кондиционер.'),
      L('Receptionist', "I'm so sorry about that. I'll send someone up right away.", 'Очень жаль. Сейчас же пришлю кого-нибудь.'),
      L('You', 'Thank you. Could they come in the next half hour? I have a call at nine.', 'Спасибо. Можно в ближайшие полчаса? В девять у меня созвон.'),
      L('Receptionist', "Of course. If it takes longer, we'll move you to another room.", 'Конечно. Если это затянется, переселим вас в другой номер.'),
    ],
    new_words: [W('check-out', 'выезд из отеля (время, когда нужно освободить номер)'), W('right away', 'сразу же, немедленно')],
  },
  {
    slug: 'en-dialogue-passport-control', title: 'Passport Control in the US', scenario: 'путешествия, аэропорт', level: 'A2',
    lines: [
      L('Officer', 'Next, please. Passport.', 'Следующий. Паспорт.'),
      L('You', 'Good afternoon. Here it is.', 'Добрый день. Вот.'),
      L('Officer', "What's the purpose of your visit?", 'Цель вашего визита?'),
      L('You', "Business. I'm going to a music industry conference in Nashville.", 'Деловая. Еду на конференцию музыкальной индустрии в Нэшвилл.'),
      L('Officer', 'How long are you staying?', 'Сколько вы здесь пробудете?'),
      L('You', 'Six days. My return flight is on the twentieth.', 'Шесть дней. Обратный рейс двадцатого.'),
      L('Officer', 'Where are you staying?', 'Где остановитесь?'),
      L('You', "At a hotel downtown. Here's the booking.", 'В отеле в центре. Вот бронь.'),
      L('Officer', 'Do you have anything to declare?', 'Есть что-нибудь для декларирования?'),
      L('You', 'No, just clothes and my laptop.', 'Нет, только одежда и ноутбук.'),
      L('Officer', 'All right. Enjoy your stay.', 'Хорошо. Приятного пребывания.'),
    ],
    new_words: [W('to declare', 'декларировать (на таможне)')],
  },
  {
    slug: 'en-dialogue-stream-chat', title: 'Talking to Your Chat on Stream', scenario: 'стримы, общение с чатом', level: 'A2',
    lines: [
      L('You', 'Hey everyone, welcome to the stream! I can see some new names in the chat.', 'Всем привет, добро пожаловать на стрим! Вижу в чате новые имена.'),
      L('Chat', 'First time here! Where are you from?', 'Я тут впервые! Ты откуда?'),
      L('You', "Welcome! I'm from Kazakhstan. Where are you watching from?", 'Добро пожаловать! Я из Казахстана. А ты откуда смотришь?'),
      L('Chat', "Texas! It's 6 a.m. here, haha.", 'Из Техаса! Тут шесть утра, ха-ха.'),
      L('You', 'Wow, thanks for staying up — or for getting up so early!', 'Ого, спасибо, что не спишь — или что встаёшь так рано!'),
      L('Chat', 'Just sent a small donation. Keep it up!', 'Небольшой донат от меня. Так держать!'),
      L('You', 'Thank you so much, that really means a lot.', 'Огромное спасибо, это правда очень приятно.'),
      L('Chat', 'What game are we playing today?', 'Во что сегодня играем?'),
      L('You', "We're starting with a puzzle game, and later we'll do a quiz with you guys.", 'Начнём с головоломки, а потом устроим с вами викторину.'),
      L('Chat', "Can't wait!", 'Жду не дождусь!'),
    ],
    new_words: [W('to stay up', 'не ложиться спать (допоздна)'), W('that means a lot', 'это очень ценно, очень приятно'), W('Keep it up!', 'Так держать!')],
  },
  {
    slug: 'en-dialogue-asking-to-repeat', title: "When You Didn't Catch That", scenario: 'спокойный разговор, переспросить и уточнить', level: 'B1',
    lines: [
      L('Jordan', "So we'll need the assets by EOD Thursday, and the copy should go through legal first.", 'Значит, материалы нужны к концу дня четверга, а тексты сначала должны пройти юристов.'),
      L('You', 'Sorry, could you say that again a bit more slowly? The connection is breaking up a little.', 'Извини, можешь повторить чуть медленнее? Связь немного прерывается.'),
      L('Jordan', 'Sure. We need the images and videos by the end of the day on Thursday.', 'Конечно. Картинки и видео нужны к концу дня в четверг.'),
      L('You', 'Got it, Thursday. And what did you mean by "go through legal"?', 'Понятно, четверг. А что значит «go through legal»?'),
      L('Jordan', 'Our lawyers have to check the texts before anything goes live.', 'Юристы должны проверить тексты, прежде чем что-то опубликуют.'),
      L('You', 'Okay, that makes sense. So should I send the copy to you or straight to them?', 'Хорошо, логично. Тексты отправлять тебе или сразу им?'),
      L('Jordan', "Send it to me, and I'll forward it.", 'Отправляй мне, я перешлю.'),
      L('You', 'Perfect. Just to make sure: images and videos by Thursday, texts to you first.', 'Отлично. Давай сверим: картинки и видео к четвергу, тексты сначала тебе.'),
      L('Jordan', 'Exactly. Thanks for checking.', 'Именно. Хорошо, что сверили.'),
    ],
    new_words: [W('EOD (end of day)', 'к концу рабочего дня'), W('to break up', 'прерываться (о связи)'), W('to go through legal', 'пройти проверку у юристов'), W('to go live', 'выйти в эфир, опубликоваться')],
  },
  {
    slug: 'en-dialogue-playlist-curator', title: 'Pitching a Track to a Playlist Curator', scenario: 'музыка, питч куратору плейлиста', level: 'B1',
    lines: [
      L('Curator', 'Hi! I listened to the track you sent. Tell me a bit about the artist.', 'Привет! Я послушала трек, который вы прислали. Расскажите немного об артисте.'),
      L('You', "Sure. She's an indie singer from Almaty. This is her third single, and it has already reached fifty thousand streams.", 'Конечно. Это инди-певица из Алматы. Это её третий сингл, и у него уже пятьдесят тысяч прослушиваний.'),
      L('Curator', "Nice. Who's her audience?", 'Неплохо. Кто её аудитория?'),
      L('You', 'Mostly people from eighteen to thirty who listen to chill pop and lo-fi.', 'В основном люди от восемнадцати до тридцати, которые слушают спокойный поп и лоу-фай.'),
      L('Curator', 'My playlist is more acoustic, though. Why do you think it fits?', 'Но мой плейлист скорее акустический. Почему вы думаете, что трек подходит?'),
      L('You', 'The verses are just guitar and voice, and the mood is very close to the songs you added last month.', 'Куплеты — только гитара и голос, а настроение очень близко к песням, которые вы добавили в прошлом месяце.'),
      L('Curator', 'True, the verses are lovely. The chorus is a bit loud for me, though.', 'Правда, куплеты прекрасные. Но припев для меня громковат.'),
      L('You', 'That makes sense. We actually have an acoustic version. Would that work better?', 'Понимаю. У нас как раз есть акустическая версия. Она подойдёт лучше?'),
      L('Curator', "Probably. Send it over and I'll listen this week.", 'Скорее всего. Пришлите, послушаю на этой неделе.'),
      L('You', "Thank you! I'll send it today, together with a short bio.", 'Спасибо! Отправлю сегодня вместе с короткой биографией.'),
    ],
    new_words: [W('verse', 'куплет'), W('chorus', 'припев'), W('bio', 'краткая биография (артиста)'), W('to send over', 'прислать, переслать')],
  },
  {
    slug: 'en-dialogue-artist-manager', title: "First Call with an Artist's Manager", scenario: 'музыка, сотрудничество с артистом', level: 'B1',
    lines: [
      L('Chris', "Thanks for reaching out. You said you'd like to work with Nova?", 'Спасибо, что написали. Вы говорили, что хотите поработать с Nova?'),
      L('You', "Yes. We run streams with sponsors, and we think Nova's music would be perfect for one of our live events.", 'Да. Мы проводим стримы со спонсорами и думаем, что музыка Nova идеально подойдёт для одного из наших эфиров.'),
      L('Chris', 'What exactly would she do?', 'Что конкретно ей нужно будет делать?'),
      L('You', 'A short live set — three or four songs — and a ten-minute chat with the audience.', 'Короткий живой сет — три-четыре песни — и десять минут общения с аудиторией.'),
      L('Chris', 'And how big is the audience usually?', 'А какая обычно аудитория?'),
      L('You', 'Our last event had about twelve thousand viewers. By the time it ended, we had raised more than our sponsor had expected.', 'На прошлом событии было около двенадцати тысяч зрителей. К концу мы собрали больше, чем рассчитывал спонсор.'),
      L('Chris', 'Impressive. What about the fee?', 'Впечатляет. А что с гонораром?'),
      L('You', 'We can offer a fixed fee plus a share of the donations during her set.', 'Можем предложить фиксированный гонорар плюс долю донатов во время её сета.'),
      L('Chris', "That could work. Can you put it all in an email? I'll need to check her schedule.", 'Может сработать. Изложите всё в письме? Мне нужно свериться с её графиком.'),
      L('You', "Of course. I'll send the details and a couple of possible dates tomorrow.", 'Конечно. Завтра пришлю детали и пару возможных дат.'),
    ],
    new_words: [W('to reach out', 'связаться, написать первым'), W('fee', 'гонорар, плата за работу'), W('live set', 'живое выступление, сет')],
  },
  {
    slug: 'en-dialogue-booking-a-gig', title: 'Booking a Show at a Small Venue', scenario: 'музыка, концертная площадка в США', level: 'B1',
    lines: [
      L('Dana', "So you're looking for a date in March?", 'Значит, вам нужна дата в марте?'),
      L('You', 'Yes, ideally a Thursday or Friday. The band is touring Texas that month.', 'Да, лучше в четверг или пятницу. Группа в этом месяце гастролирует по Техасу.'),
      L('Dana', 'Fridays are mostly booked. I can offer Thursday the fourteenth.', 'Пятницы почти все заняты. Могу предложить четверг, четырнадцатое.'),
      L('You', 'That works. How many people does the room hold?', 'Подходит. Сколько человек вмещает зал?'),
      L('Dana', 'About two hundred standing.', 'Около двухсот стоя.'),
      L('You', 'And how does the deal work — a guarantee or a door split?', 'А как устроена сделка — гарантированный гонорар или процент со входа?'),
      L('Dana', 'For new bands, we do a door split: seventy percent to you after costs.', 'С новыми группами делим вход: семьдесят процентов вам после расходов.'),
      L('You', 'Fair enough. Do you provide the sound engineer?', 'Справедливо. Звукорежиссёр ваш?'),
      L('Dana', 'Yes, and the backline — drums and amps. The band just brings guitars.', 'Да, и бэклайн — барабаны и усилители. Группе нужно привезти только гитары.'),
      L('You', 'Great. Could you send me the contract? I want to check it with the band.', 'Отлично. Пришлёте договор? Хочу свериться с группой.'),
    ],
    new_words: [W('venue', 'площадка (концертная)'), W('guarantee', 'гарантированный гонорар'), W('door split', 'раздел выручки со входа'), W('backline', 'бэклайн — барабаны и усилители площадки')],
  },
  {
    slug: 'en-dialogue-royalties-distributor', title: 'Asking a Distributor About Royalties', scenario: 'музыка, роялти и выплаты', level: 'B2',
    lines: [
      L('You', 'Hi Leo, I have a few questions about our statements. The numbers for October look lower than expected.', 'Привет, Лео, у меня несколько вопросов по отчётам. Цифры за октябрь ниже, чем ожидалось.'),
      L('Leo', 'Sure. Keep in mind that streaming platforms report with a delay of about two months.', 'Конечно. Учтите, что стриминговые платформы отчитываются с задержкой примерно в два месяца.'),
      L('You', 'So the October statement actually covers August?', 'То есть отчёт за октябрь на самом деле про август?'),
      L('Leo', "Exactly. And in August the track hadn't been added to the big playlists yet.", 'Именно. А в августе трек ещё не попал в крупные плейлисты.'),
      L('You', 'That explains it. Another question: do we receive publishing royalties through you as well?', 'Это всё объясняет. Ещё вопрос: издательские роялти мы тоже получаем через вас?'),
      L('Leo', "No, we only handle the master side. For publishing, you'll need a publishing administrator or a collecting society.", 'Нет, мы занимаемся только правами на запись. Для издательских нужен администратор или общество по сбору роялти.'),
      L('You', 'I see. Is that something we should set up before the album comes out?', 'Понятно. Это стоит оформить до выхода альбома?'),
      L('Leo', 'Definitely. Otherwise, some of that money may never reach you.', 'Обязательно. Иначе часть этих денег может до вас так и не дойти.'),
      L('You', 'Good to know. Could you recommend anyone who works with independent artists?', 'Полезно знать. Можете посоветовать кого-то, кто работает с независимыми артистами?'),
      L('Leo', "I'll send you a couple of names after the call.", 'Пришлю пару имён после звонка.'),
    ],
    new_words: [W('publishing royalties', 'издательские роялти (за песню как произведение)'), W('master', 'мастер-запись; права на запись'), W('collecting society', 'общество по сбору роялти')],
  },
  {
    slug: 'en-dialogue-discovery-call', title: 'Discovery Call with a New Client', scenario: 'продажи, первый созвон', level: 'B1',
    lines: [
      L('You', "Thanks for your time, Mark. Before I talk about us, I'd like to understand your business. Is that okay?", 'Спасибо, что нашли время, Марк. Прежде чем рассказывать о нас, хочу разобраться в вашем бизнесе. Можно?'),
      L('Mark', 'Sure, go ahead.', 'Конечно, давайте.'),
      L('You', 'How do most of your customers find you right now?', 'Как сейчас вас находит большинство клиентов?'),
      L('Mark', 'Word of mouth, mostly. And some come from Google.', 'В основном по сарафанному радио. И кто-то через Google.'),
      L('You', 'And what happens when someone fills out the form on your website?', 'А что происходит, когда кто-то заполняет форму на сайте?'),
      L('Mark', 'Honestly? Sometimes nobody calls them back for two or three days.', 'Честно? Иногда им никто не перезванивает два-три дня.'),
      L('You', "That's really common. By the time you call, many of them have already hired someone else.", 'Это очень частая история. Пока вы перезвоните, многие уже наняли кого-то другого.'),
      L('Mark', "Yeah, that's happened a few times this year.", 'Да, в этом году такое было несколько раз.'),
      L('You', 'What would a great season look like for you — in numbers?', 'Как выглядел бы для вас отличный сезон — в цифрах?'),
      L('Mark', 'Maybe thirty new projects instead of twenty.', 'Наверное, тридцать новых проектов вместо двадцати.'),
      L('You', "Got it. Let me put together a short plan and show you how we'd get there.", 'Понятно. Соберу короткий план и покажу, как мы к этому придём.'),
    ],
    new_words: [W('word of mouth', 'сарафанное радио'), W('to fill out', 'заполнить (форму, анкету)'), W('to call back', 'перезвонить')],
  },
  {
    slug: 'en-dialogue-price-objection', title: "Handling 'It's Too Expensive'", scenario: 'продажи, работа с возражением', level: 'B2',
    lines: [
      L('Rachel', "I've looked at the proposal. To be honest, it's more than we expected to spend.", 'Я посмотрела предложение. Честно говоря, это больше, чем мы рассчитывали потратить.'),
      L('You', 'Thanks for being upfront. Can I ask what you were comparing it to?', 'Спасибо за прямоту. Можно спросить, с чем вы сравниваете?'),
      L('Rachel', 'Another agency quoted us about half that.', 'Другое агентство назвало нам примерно половину этой суммы.'),
      L('You', "That's fair to look at. Do you know what's included in their price?", 'Сравнивать разумно. А вы знаете, что входит в их цену?'),
      L('Rachel', 'Ads setup and a monthly report, I think.', 'Настройка рекламы и ежемесячный отчёт, кажется.'),
      L('You', 'Ours also covers the landing page and call tracking, so we can see which ads actually bring customers, not just clicks.', 'У нас ещё лендинг и отслеживание звонков, так что видно, какая реклама приводит клиентов, а не просто клики.'),
      L('Rachel', 'I understand, but the budget is the budget.', 'Понимаю, но бюджет есть бюджет.'),
      L('You', "Of course. What if we started with the ads and tracking only, and added the landing page after the first month's results?", 'Конечно. А если начать только с рекламы и трекинга, а лендинг добавить после результатов первого месяца?'),
      L('Rachel', 'That sounds more manageable. What would that cost?', 'Так звучит реалистичнее. Сколько это будет стоить?'),
      L('You', "About forty percent less. I'll send an updated quote this afternoon.", 'Примерно на сорок процентов меньше. Пришлю обновлённую смету сегодня днём.'),
    ],
    new_words: [W('upfront', 'прямой, откровенный (говорить как есть)'), W('call tracking', 'отслеживание звонков (из какой рекламы звонят)'), W('manageable', 'посильный, реальный')],
  },
  {
    slug: 'en-dialogue-monthly-report', title: 'Presenting Monthly Results', scenario: 'маркетинг, отчёт клиенту', level: 'B1',
    lines: [
      L('You', "Let's go over November. The short version: leads are up, and the cost per lead is down.", 'Давайте пройдёмся по ноябрю. Если коротко: лидов больше, а цена лида ниже.'),
      L('Tom', 'Good to hear. How many leads did we get?', 'Приятно слышать. Сколько было лидов?'),
      L('You', 'Eighty-four, compared to fifty-one in October.', 'Восемьдесят четыре против пятидесяти одного в октябре.'),
      L('Tom', 'What made the difference?', 'Что сыграло роль?'),
      L('You', "Two things. We paused the ads that weren't converting, and we tested a new headline on the landing page.", 'Две вещи. Мы остановили рекламу, которая не приносила заявок, и протестировали новый заголовок на лендинге.'),
      L('Tom', 'Which headline won?', 'Какой заголовок победил?'),
      L('You', "The one about same-day quotes. These numbers are from the last three weeks only, so let's keep watching.", 'Тот, где про расчёт стоимости в день обращения. Эти цифры только за последние три недели, так что будем следить дальше.'),
      L('Tom', 'Fair. Anything we should change on our side?', 'Справедливо. Нам что-то поменять со своей стороны?'),
      L('You', 'Yes. Your team has already improved the response time, but calls after 6 p.m. still go to voicemail.', 'Да. Ваша команда уже ускорила ответы, но звонки после шести вечера всё ещё уходят на голосовую почту.'),
      L('Tom', "Okay, I'll talk to the office about an evening shift.", 'Хорошо, поговорю в офисе про вечернюю смену.'),
    ],
    new_words: [W('cost per lead', 'цена за лид (заявку)'), W('to pause', 'приостановить'), W('to convert', 'конвертировать, приносить заявки'), W('voicemail', 'голосовая почта, автоответчик')],
  },
  {
    slug: 'en-dialogue-contractor-brief', title: 'Briefing a Freelance Designer', scenario: 'работа, бриф подрядчику', level: 'B2',
    lines: [
      L('You', "Thanks for joining, Ana. I'll walk you through the brief, and then you can ask questions.", 'Спасибо, что подключилась, Ана. Сначала пройдусь по брифу, потом задашь вопросы.'),
      L('Ana', 'Sounds good.', 'Отлично.'),
      L('You', 'The client is a gutter cleaning company. They need three banner sizes for a winter campaign.', 'Клиент — компания по чистке водостоков. Нужны баннеры трёх размеров для зимней кампании.'),
      L('Ana', 'Do they have a brand book?', 'У них есть брендбук?'),
      L('You', "They do, but it's quite old. Use the logo and colors, but the fonts don't have to match.", 'Есть, но довольно старый. Логотип и цвета используй, а шрифты совпадать не обязаны.'),
      L('Ana', "What's the main message?", 'Какой главный посыл?'),
      L('You', 'Only one: "Clean your gutters before the first snow." Please keep it to one line of text.', 'Только один: «Почистите водостоки до первого снега». Пожалуйста, не больше одной строки текста.'),
      L('Ana', "Got it. What's the deadline?", 'Поняла. Какой дедлайн?'),
      L('You', 'First drafts by Wednesday, and the final files by Friday at noon.', 'Первые черновики к среде, финальные файлы — к полудню пятницы.'),
      L('Ana', 'And how many rounds of revisions?', 'А сколько кругов правок?'),
      L('You', "Two rounds are included. If the client wants more, we'll discuss it separately.", 'Два круга входят. Если клиент захочет больше, обсудим отдельно.'),
    ],
    new_words: [W('to walk someone through', 'подробно объяснить, провести по шагам'), W('gutter', 'водосток'), W('draft', 'черновик'), W('round of revisions', 'круг правок')],
  },
  {
    slug: 'en-dialogue-follow-up-call', title: 'Following Up When a Client Goes Quiet', scenario: 'продажи, повторный звонок', level: 'B1',
    lines: [
      L('You', "Hi Kevin, it's Alex from BrightPath. I'm just following up on the proposal I sent last week.", 'Привет, Кевин, это Алекс из BrightPath. Звоню насчёт предложения, отправленного на прошлой неделе.'),
      L('Kevin', "Oh, right. Sorry, it's been a crazy week.", 'А, точно. Извините, неделя была безумная.'),
      L('You', 'No worries at all. Have you had a chance to look at it?', 'Ничего страшного. Удалось посмотреть?'),
      L('Kevin', "Briefly. My partner had some questions, but I haven't answered them yet.", 'Мельком. У партнёра были вопросы, но я на них ещё не ответил.'),
      L('You', 'Would it help if I joined a short call with both of you?', 'Поможет, если я подключусь к короткому звонку с вами обоими?'),
      L('Kevin', 'Actually, yes. That would save me some time.', 'Вообще-то да. Это сэкономит мне время.'),
      L('You', 'Great. Does Thursday at ten work?', 'Отлично. Четверг в десять подойдёт?'),
      L('Kevin', "Let me check... Thursday's full. How about Friday morning?", 'Сейчас посмотрю... Четверг занят. Может, в пятницу утром?'),
      L('You', "Friday at ten is perfect. I'll send an invite with the proposal attached.", 'Пятница в десять — отлично. Пришлю приглашение, предложение будет во вложении.'),
      L('Kevin', 'Thanks for being patient with us.', 'Спасибо за терпение.'),
    ],
    new_words: [W('to follow up (on)', 'вернуться к вопросу, напомнить о себе'), W('No worries', 'ничего страшного, без проблем'), W('attached', 'во вложении (к письму)')],
  },
  {
    slug: 'en-dialogue-sponsor-integration', title: 'Planning a Sponsor Integration on Stream', scenario: 'стримы, интеграция спонсора', level: 'B2',
    lines: [
      L('Mia', "We loved the last charity stream. Now we'd like to sponsor a regular show.", 'Нам очень понравился прошлый благотворительный стрим. Теперь мы хотим спонсировать регулярное шоу.'),
      L('You', "That's great news. What would you like viewers to remember about your brand?", 'Отличная новость. Что зрители должны запомнить о вашем бренде?'),
      L('Mia', 'That our energy drink is for long gaming nights, not just for sport.', 'Что наш энергетик — для долгих игровых ночей, а не только для спорта.'),
      L('You', "Then I'd skip a classic ad break. The streamer can build it into the game itself — for example, a challenge the chat unlocks with donations.", 'Тогда лучше обойтись без классической рекламной паузы. Стример может встроить это прямо в игру — например, челлендж, который чат открывает донатами.'),
      L('Mia', 'I like that. But we need to make sure the brand is visible.', 'Нравится. Но нам важно, чтобы бренд было видно.'),
      L('You', 'Of course. The logo stays on screen during the challenge, and the streamer mentions you twice per show.', 'Конечно. Логотип на экране во время челленджа, и стример упоминает вас дважды за шоу.'),
      L('Mia', 'How will we know if it worked?', 'Как мы поймём, что это сработало?'),
      L('You', "We'll track a promo code and the chat activity during the challenge, and send you a report after every show.", 'Будем отслеживать промокод и активность чата во время челленджа и присылать отчёт после каждого шоу.'),
      L('Mia', 'And if the streamer says something off-brand?', 'А если стример скажет что-то не в духе бренда?'),
      L('You', "We'll agree on a short list of rules before the first show. Streamers keep their own voice — that's why audiences trust them.", 'Короткий список правил согласуем до первого шоу. Стримеры говорят своим голосом — поэтому аудитория им и доверяет.'),
    ],
    new_words: [W('ad break', 'рекламная пауза'), W('promo code', 'промокод'), W('off-brand', 'не в духе бренда')],
  },
  {
    slug: 'en-dialogue-polite-disagreement', title: 'Disagreeing Politely with a Colleague', scenario: 'спокойный разговор, несогласие', level: 'B1',
    lines: [
      L('Ben', 'I think we should post on TikTok every day this month.', 'Думаю, в этом месяце надо постить в TikTok каждый день.'),
      L('You', "I see where you're coming from — more posts, more chances. But I doubt we can keep the quality.", 'Понимаю, откуда эта мысль: больше постов — больше шансов. Но сомневаюсь, что получится сохранить качество.'),
      L('Ben', 'Quality matters less on TikTok, though.', 'Но в TikTok качество не так важно.'),
      L('You', 'Maybe. Last month we posted daily for a week, and the views actually dropped by the end.', 'Может быть. В прошлом месяце мы неделю постили каждый день, и к концу просмотры даже упали.'),
      L('Ben', "Hmm, I'd forgotten about that.", 'Хм, я об этом забыл.'),
      L('You', 'What if we tried three strong posts a week and compared the numbers after a month?', 'Может, попробуем три сильных поста в неделю и через месяц сравним цифры?'),
      L('Ben', "Okay, but if it doesn't work, we go back to daily.", 'Ладно, но если не сработает, возвращаемся к ежедневным.'),
      L('You', 'Deal. Let\'s write down what "working" means, so we don\'t argue later.', 'Договорились. Давай запишем, что значит «сработает», чтобы потом не спорить.'),
      L('Ben', 'Good idea. Views and follows?', 'Хорошая идея. Просмотры и подписки?'),
      L('You', 'Views, follows and saves. Saves tell us people actually want to come back.', 'Просмотры, подписки и сохранения. Сохранения показывают, что люди хотят вернуться к посту.'),
    ],
    new_words: [W("I see where you're coming from", 'понимаю, откуда эта мысль'), W('Deal.', 'Договорились.'), W('saves', 'сохранения (поста)')],
  },
  {
    slug: 'en-dialogue-upset-client', title: 'Calming Down an Upset Client', scenario: 'спокойный разговор, недовольный клиент', level: 'B2',
    lines: [
      L('Linda', "I'm really frustrated. The ad has been showing the wrong price since Monday!", 'Я очень расстроена. С понедельника в рекламе показывается неправильная цена!'),
      L('You', "I'm sorry, Linda. That's a real problem, and I understand why you're upset.", 'Мне жаль, Линда. Это серьёзная проблема, и понятно, почему вы расстроены.'),
      L('Linda', 'Customers are calling and asking for a discount we never offered.', 'Клиенты звонят и требуют скидку, которой мы никогда не предлагали.'),
      L('You', "Let me check right now... You're right. The old price was still in one of the ad versions. It's paused now.", 'Сейчас проверю... Вы правы. Старая цена осталась в одной из версий объявления. Она уже остановлена.'),
      L('Linda', 'How did this even happen?', 'Как это вообще произошло?'),
      L('You', 'When we updated the prices last week, we had missed one version that was running in a different campaign.', 'Когда мы обновляли цены на прошлой неделе, одну версию в другой кампании пропустили.'),
      L('Linda', 'So what do I tell the customers who already called?', 'И что мне говорить клиентам, которые уже позвонили?'),
      L('You', "We'll cover the difference for anyone who called this week. That's on us, not on you.", 'Мы покроем разницу всем, кто звонил на этой неделе. Это наша ошибка, не ваша.'),
      L('Linda', "Okay. That's fair.", 'Хорошо. Это честно.'),
      L('You', "And from now on, we'll check every active ad after a price change and send you a screenshot.", 'И с этого момента после любой смены цены проверяем все активные объявления и присылаем вам скриншот.'),
      L('Linda', 'Thank you. I appreciate you handling this so quickly.', 'Спасибо. Ценю, что вы так быстро с этим разобрались.'),
    ],
    new_words: [W('frustrated', 'раздосадованный, расстроенный (что не выходит)'), W("that's on us", 'это наша вина, наша ответственность'), W('from now on', 'с этого момента, впредь')],
  },
  {
    slug: 'en-dialogue-job-interview-agency', title: 'Interview at a Marketing Agency', scenario: 'карьера, собеседование', level: 'B1',
    lines: [
      L('Hannah', 'Tell me a little about yourself.', 'Расскажите немного о себе.'),
      L('You', 'I work at a marketing agency, where I manage ads for small local businesses. In my free time, I help with live streams for a gaming platform.', 'Работаю в маркетинговом агентстве, веду рекламу малого местного бизнеса. В свободное время помогаю со стримами для игровой платформы.'),
      L('Hannah', "Interesting. What's a result you're proud of?", 'Интересно. Каким результатом вы гордитесь?'),
      L('You', 'A roofing client had almost no leads from the website. In three months, we doubled them, and the cost per lead dropped by a third.', 'У кровельной компании почти не было заявок с сайта. За три месяца мы удвоили их, а цена заявки снизилась на треть.'),
      L('Hannah', 'What did you do differently?', 'Что вы делали иначе?'),
      L('You', 'Before I joined the project, the team had sent all the traffic to the home page. We built a separate landing page for each service.', 'До моего прихода в проект команда отправляла весь трафик на главную страницу. Мы сделали отдельный лендинг под каждую услугу.'),
      L('Hannah', 'Why do you want to work with international clients?', 'Почему вы хотите работать с иностранными клиентами?'),
      L('You', "I'm especially interested in the US music market. I've already worked with a few independent artists, and I'd like to do it at a bigger scale.", 'Мне особенно интересен музыкальный рынок США. С несколькими независимыми артистами уже доводилось работать, и хочется делать это в большем масштабе.'),
      L('Hannah', 'Great. Do you have any questions for us?', 'Отлично. У вас есть вопросы к нам?'),
      L('You', 'Yes — what does success look like in this role after the first six months?', 'Да: как выглядит успех на этой позиции через первые полгода?'),
    ],
    new_words: [W('at a bigger scale', 'в большем масштабе')],
  },
  {
    slug: 'en-dialogue-music-conference', title: 'Meeting Someone at a Music Conference', scenario: 'музыка, нетворкинг', level: 'B1',
    lines: [
      L('Jess', "Hi, I don't think we've met. I'm Jess, I do marketing for an indie label in Nashville.", 'Привет, кажется, мы не знакомы. Я Джесс, занимаюсь маркетингом в инди-лейбле в Нэшвилле.'),
      L('You', "Nice to meet you, Jess. I'm Alex. I work with streamers and artists in Central Asia.", 'Приятно познакомиться, Джесс. Я Алекс, работаю со стримерами и артистами в Центральной Азии.'),
      L('Jess', 'Oh, interesting! What brings you to Nashville?', 'О, интересно! Что привело вас в Нэшвилл?'),
      L('You', 'I want to understand how labels here find new artists — and how artists from abroad can get noticed.', 'Хочу понять, как здешние лейблы находят новых артистов и как артистам из-за рубежа стать заметнее.'),
      L('Jess', 'Honestly, these days a lot of it starts on TikTok. We watch which songs people use in their videos.', 'Честно говоря, сейчас многое начинается в TikTok. Мы смотрим, какие песни люди используют в своих видео.'),
      L('You', 'Does it matter where the artist is from?', 'Важно, откуда артист?'),
      L('Jess', 'Less than before. What matters is a clear story and fans who actually show up.', 'Меньше, чем раньше. Важны понятная история и фанаты, которые реально приходят.'),
      L('You', "That's helpful. Would you mind if I sent you a couple of artists we work with?", 'Это полезно. Вы не против, если я пришлю пару артистов, с которыми мы работаем?'),
      L('Jess', "Not at all. Here's my card. Just keep the email short — three links max.", 'Конечно, нет. Вот моя визитка. Только письмо покороче — максимум три ссылки.'),
      L('You', 'Will do. Thanks, Jess — enjoy the rest of the conference!', 'Обязательно. Спасибо, Джесс, хорошей конференции!'),
    ],
    new_words: [W('to get noticed', 'стать заметным, обратить на себя внимание'), W('to show up', 'прийти, появиться'), W('Would you mind if…?', 'Вы не против, если…?'), W('Will do.', 'Обязательно, сделаю.')],
  },
];

function seedDialogues() {
  const getBySlug = db.prepare('SELECT id FROM dialogues WHERE slug = ?');
  const maxOrder = db.prepare('SELECT COALESCE(MAX(order_index), -1) AS m FROM dialogues');
  const insertDialogue = db.prepare(
    `INSERT INTO dialogues (language, slug, title, scenario, level, order_index) VALUES ('en', @slug, @title, @scenario, @level, @order_index)`
  );
  const insertLine = db.prepare(
    `INSERT INTO dialogue_lines (dialogue_id, position, speaker, text, translation_ru) VALUES (?, ?, ?, ?, ?)`
  );
  const insertNewWord = db.prepare(
    `INSERT INTO dialogue_new_words (dialogue_id, term, translation_ru, position) VALUES (?, ?, ?, ?)`
  );

  let inserted = 0;
  db.transaction(() => {
    let order = maxOrder.get().m;
    for (const d of DIALOGUES) {
      if (getBySlug.get(d.slug)) continue; // idempotent
      order += 1;
      const id = insertDialogue.run({ slug: d.slug, title: d.title, scenario: d.scenario, level: d.level, order_index: order }).lastInsertRowid;
      d.lines.forEach((l, i) => insertLine.run(id, i, l.speaker, l.text, l.translation_ru));
      d.new_words.forEach((w, i) => insertNewWord.run(id, w.term, w.translation_ru, i));
      inserted += 1;
    }
  })();
  console.log(`Seeded ${inserted} English dialogue(s) (${DIALOGUES.length - inserted} already existed).`);
}

seedDialogues();
