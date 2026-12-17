// Extra usage material for English cards (2026-12-17), batch 1: the 51
// active cards stuck at FSRS difficulty >= 7 on that date -- mostly
// abstract words whose single short card example gave nothing to hang the
// meaning on. Per word: 4 original examples in different situations from
// the user's own life (marketing agency, streams/sponsors, the US music
// market, everyday), typical collocations and a note on meaning and
// confusions. All text written for this app, nothing copied.
// Content, so it goes to every DB (scripts/for-each-db.js); matched by term,
// re-running overwrites the material with the version below.
import { db } from './db/index.js';

// ctx: work | music | stream | life
const USAGE = [
  ['fairly', 'Смягчает: fairly good — «вполне неплохо». Слабее, чем very и pretty; звучит сдержанно.', ['fairly sure', 'fairly common', 'fairly quickly'], [
    ['work', 'The brief is fairly clear, but the budget part needs more detail.', 'Бриф довольно понятный, но часть про бюджет нужно расписать.'],
    ['stream', 'The stream went fairly well for a first try.', 'Для первого раза стрим прошёл вполне неплохо.'],
    ['music', "It's fairly common for indie artists to release singles before an album.", 'Инди-артисты довольно часто выпускают синглы перед альбомом.'],
    ['life', "I'm fairly sure the keys are still at the office.", 'Почти не сомневаюсь, что ключи остались в офисе.'],
  ]],
  ['attitude', 'Отношение как позиция, настрой человека: attitude to/towards something. «Отношения между людьми» — это relationship.', ['a positive attitude', 'attitude towards work', 'change your attitude'], [
    ['work', "The client's attitude changed once they saw the first results.", 'Отношение клиента изменилось, когда он увидел первые результаты.'],
    ['stream', "Viewers respond to the streamer's attitude more than to the graphics.", 'Зрители реагируют на настрой стримера сильнее, чем на графику.'],
    ['music', 'Labels value artists with a professional attitude towards deadlines.', 'Лейблы ценят артистов, которые профессионально относятся к срокам.'],
    ['life', 'With that attitude, every Monday feels like a disaster.', 'С таким настроем каждый понедельник кажется катастрофой.'],
  ]],
  ['to perceive', 'Воспринимать, видеть определённым образом: perceive X as Y, be perceived as. Формальнее, чем see; частое слово про бренды.', ['perceive something as', 'be perceived as', 'how customers perceive the brand'], [
    ['work', 'Customers perceive cheap packaging as a sign of a cheap product.', 'Покупатели воспринимают дешёвую упаковку как признак дешёвого товара.'],
    ['stream', 'Sponsors want to know how the audience perceives their logo on stream.', 'Спонсорам важно, как аудитория воспринимает их логотип на стриме.'],
    ['music', 'In the US, a song with a strong hook is perceived as more radio-friendly.', 'В США песню с сильным хуком воспринимают как более подходящую для радио.'],
    ['life', 'Children perceive time differently: a week feels endless.', 'Дети воспринимают время иначе: неделя кажется бесконечной.'],
  ]],
  ['faithfully', 'Точно, без искажений (передать, следовать оригиналу, плану) — и верно, преданно, исправно. Yours faithfully — британская формальная подпись в письме.', ['follow faithfully', 'faithfully reproduce', 'Yours faithfully'], [
    ['work', 'The designer faithfully followed the brand book, down to the last pixel.', 'Дизайнер точно следовал брендбуку до последнего пикселя.'],
    ['music', 'The cover faithfully recreates the original guitar sound.', 'Кавер точно воссоздаёт оригинальный звук гитары.'],
    ['stream', 'She faithfully goes live every Tuesday at eight.', 'Она неизменно выходит в эфир каждый вторник в восемь.'],
    ['life', "He faithfully waters the neighbours' plants while they're away.", 'Он исправно поливает цветы соседей, пока их нет.'],
  ]],
  ['significance', 'Значимость, важность: the significance of something. Прилагательное — significant (значительный, важный).', ['the significance of', 'of great significance', 'understand the significance'], [
    ['work', "The team didn't see the significance of the drop in clicks until sales fell.", 'Команда не придала значения падению кликов, пока не упали продажи.'],
    ['music', 'The significance of TikTok for new artists is hard to overstate.', 'Значение TikTok для новых артистов трудно переоценить.'],
    ['stream', 'For a small streamer, the first sponsor is of great significance.', 'Для небольшого стримера первый спонсор очень много значит.'],
    ['life', 'Only years later did the significance of that conversation become clear.', 'Значение того разговора стало понятно лишь годы спустя.'],
  ]],
  ['to intend', 'Намереваться: intend to do something; be intended for — быть предназначенным для. Формальнее, чем plan / be going to. Существительное — intention.', ['intend to do', 'be intended for', 'never intended to'], [
    ['work', 'We intend to launch the campaign before the holidays.', 'Мы намерены запустить кампанию до праздников.'],
    ['stream', 'This feature is intended for streamers with small audiences.', 'Эта функция предназначена для стримеров с небольшой аудиторией.'],
    ['music', 'The band intends to tour the US next spring.', 'Группа собирается в тур по США следующей весной.'],
    ['life', 'I never intended to stay so long — the conversation was just too good.', 'Задерживаться так надолго не входило в мои планы — просто разговор был слишком хорош.'],
  ]],
  ['to occur', 'Происходить, возникать (о событиях, ошибках) — формальнее, чем happen. It occurred to me (that)… — мне пришло в голову.', ['occur to someone', 'problems occur', 'it never occurred to me'], [
    ['work', 'The tracking error occurs only on mobile devices.', 'Ошибка трекинга возникает только на мобильных устройствах.'],
    ['stream', 'If a lag occurs during the stream, the overlay restarts automatically.', 'Если во время стрима возникает лаг, оверлей перезапускается автоматически.'],
    ['music', 'It occurred to me that the chorus works better in a lower key.', 'Мне пришло в голову, что припев лучше звучит в более низкой тональности.'],
    ['life', 'It never occurred to me to check the spam folder.', 'Мне и в голову не пришло проверить папку со спамом.'],
  ]],
  ['meticulous', 'Дотошный до мелочей — обычно похвала (в отличие от picky — «придирчивый»). meticulous about/in something.', ['meticulous about details', 'meticulous planning', 'meticulous research'], [
    ['work', 'Our meticulous media plan saved the client a third of the budget.', 'Наш скрупулёзный медиаплан сэкономил клиенту треть бюджета.'],
    ['music', 'Producers in Nashville are meticulous about vocal tuning.', 'Продюсеры в Нэшвилле очень дотошны в настройке вокала.'],
    ['stream', 'A meticulous streamer checks the sound before every broadcast.', 'Дотошный стример проверяет звук перед каждым эфиром.'],
    ['life', 'He keeps meticulous notes on every book he reads.', 'Он ведёт подробнейшие записи о каждой прочитанной книге.'],
  ]],
  ['rationale', 'Обоснование, логика решения — ответ на «почему именно так». the rationale behind/for. Произношение: [ˌræʃəˈnɑːl].', ['the rationale behind', 'explain the rationale', 'a clear rationale'], [
    ['work', 'The client asked for the rationale behind each channel in the media plan.', 'Клиент попросил обосновать каждый канал в медиаплане.'],
    ['stream', 'The rationale for shorter streams is simple: people watch them to the end.', 'Логика коротких стримов проста: их досматривают до конца.'],
    ['music', 'Explain the rationale for releasing the single on a Friday.', 'Объясни, почему сингл выпускают именно в пятницу.'],
    ['life', "I don't get the rationale behind the new parking rules.", 'Не понимаю логики новых правил парковки.'],
  ]],
  ['to admit', 'Признавать (неприятное, свою ошибку): admit (that)…, admit doing something — не admit to do. Ещё значение — впускать, принимать: admitted to hospital.', ['admit a mistake', 'I have to admit', 'admit doing'], [
    ['work', "We had to admit that the first concept didn't work.", 'Пришлось признать, что первая концепция не сработала.'],
    ['stream', "I have to admit, the sponsor's segment was actually funny.", 'Надо признать, рекламная вставка спонсора была правда смешной.'],
    ['music', 'He admitted copying the riff from an old blues record.', 'Он признал, что скопировал рифф со старой блюзовой пластинки.'],
    ['life', "Nobody wanted to admit we were lost, so we drove around for an hour.", 'Никто не хотел признавать, что мы заблудились, и мы час кружили по городу.'],
  ]],
  ['cure', 'Сущ.: лекарство, средство от — a cure for. Глагол: вылечить полностью (в отличие от treat — лечить, процесс).', ['a cure for', 'there is no cure', 'cure a disease'], [
    ['work', "There's no magic cure for low engagement — only better content.", 'Волшебного средства от низкой вовлечённости нет — только контент получше.'],
    ['stream', 'A good laugh with the chat is the best cure for a bad day.', 'Посмеяться с чатом — лучшее лекарство от плохого дня.'],
    ['music', "My cure for writer's block is playing other people's songs.", 'Моё средство от творческого ступора — играть чужие песни.'],
    ['life', 'The doctor said rest would cure it faster than any pills.', 'Врач сказал, что отдых вылечит это быстрее любых таблеток.'],
  ]],
  ['moreover', 'Более того — добавляет довод посильнее. Письменное, формальное; в разговоре чаще what’s more, plus, also. Обычно в начале предложения с запятой.', ['Moreover,', 'and moreover'], [
    ['work', 'The ad was expensive. Moreover, it reached the wrong audience.', 'Реклама была дорогой. Более того, она дошла не до той аудитории.'],
    ['stream', 'Sponsored streams pay well; moreover, they bring in new viewers.', 'Спонсорские стримы хорошо оплачиваются; более того, они приводят новых зрителей.'],
    ['music', 'The track is catchy. Moreover, it fits most playlist moods.', 'Трек цепляет. Более того, он подходит под настроение большинства плейлистов.'],
    ['life', 'The flat is close to work; moreover, the rent is reasonable.', 'Квартира близко к работе; более того, аренда разумная.'],
  ]],
  ['hindrance', 'Помеха, то, что тормозит (от hinder — мешать). a hindrance to something. Мягче и формальнее, чем obstacle.', ['a hindrance to', 'more of a hindrance than a help'], [
    ['work', 'Three rounds of approvals are a real hindrance to fast campaigns.', 'Три круга согласований — серьёзная помеха быстрым кампаниям.'],
    ['stream', 'A noisy chat bot is more of a hindrance than a help.', 'Шумный чат-бот больше мешает, чем помогает.'],
    ['music', 'Not having a US bank account was a hindrance to getting paid.', 'Отсутствие американского банковского счёта мешало получать оплату.'],
    ['life', 'Heavy luggage is a hindrance when you travel by train.', 'Тяжёлый багаж мешает, когда путешествуешь поездом.'],
  ]],
  ['to make a difference', 'Иметь значение, реально что-то менять: make a big/real difference (to). make no difference — без разницы.', ['make a big difference', 'make a difference to', 'make no difference'], [
    ['work', 'A clearer call to action made a big difference to conversions.', 'Более чёткий призыв к действию сильно повлиял на конверсию.'],
    ['stream', 'Good lighting makes a huge difference on a cheap webcam.', 'Хороший свет очень многое меняет на дешёвой веб-камере.'],
    ['music', 'One playlist placement can make a real difference for a new artist.', 'Одно попадание в плейлист может реально изменить судьбу нового артиста.'],
    ['life', 'Tea or coffee? It makes no difference to me.', 'Чай или кофе? Мне без разницы.'],
  ]],
  ['to handle', 'Справляться с (задачей, ситуацией, людьми), заниматься чем-то: handle it, handle the pressure. Короче и разговорнее, чем deal with.', ['handle a situation', 'handle the pressure', 'I can handle it'], [
    ['work', "Who's handling the client's complaints this week?", 'Кто на этой неделе занимается жалобами клиента?'],
    ['stream', 'She handles trolls in the chat calmly and with humour.', 'Она спокойно и с юмором справляется с троллями в чате.'],
    ['music', 'A good manager handles the contracts so the artist can focus on music.', 'Хороший менеджер берёт на себя контракты, чтобы артист мог сосредоточиться на музыке.'],
    ['life', "Don't worry about dinner — I can handle it.", 'Не волнуйся насчёт ужина — я справлюсь.'],
  ]],
  ['unless', '= if … not, «если только не». После unless глагол утвердительный: unless it’s urgent (не unless it isn’t). Будущее не ставится: unless he calls, не unless he will call.', ['unless it’s urgent', 'unless you’d rather', 'not … unless'], [
    ['work', "We won't change the design unless the client asks.", 'Мы не будем менять дизайн, если клиент сам не попросит.'],
    ['stream', "Unless the sponsor confirms by Friday, we'll run the stream without them.", 'Если спонсор не подтвердит до пятницы, проведём стрим без него.'],
    ['music', "Unless you're signed to a label, playlist pitching is on you.", 'Если у тебя нет контракта с лейблом, питчинг в плейлисты — твоя забота.'],
    ['life', "Let's walk, unless you'd rather take a taxi.", 'Давай пешком, если только ты не хочешь на такси.'],
  ]],
  ['overwhelmed', 'Захлёстнутый, перегруженный — «слишком много сразу» (дел, эмоций). overwhelmed by/with. Бывает и про сильную радость.', ['feel overwhelmed', 'overwhelmed by/with', 'overwhelmed with gratitude'], [
    ['work', 'After the holidays everyone was overwhelmed with client requests.', 'После праздников всех захлестнули запросы клиентов.'],
    ['stream', 'New streamers often get overwhelmed by a fast-moving chat.', 'Начинающие стримеры часто теряются, когда чат летит слишком быстро.'],
    ['music', 'She was overwhelmed when the crowd sang her song back to her.', 'Она была потрясена, когда зал спел её песню вместе с ней.'],
    ['life', 'If you feel overwhelmed, write down three tasks and ignore the rest.', 'Если чувствуешь, что не справляешься, запиши три задачи, а остальное отложи.'],
  ]],
  ['longing', 'Тоска, сильное желание того, чего нет рядом: a longing for something/someone. Глагол — long for. Тёплое, литературное слово.', ['a longing for', 'a deep longing', 'with longing'], [
    ['music', 'The whole album is about longing for a place that no longer exists.', 'Весь альбом — о тоске по месту, которого больше нет.'],
    ['life', 'On rainy evenings I feel a longing for summer in the mountains.', 'Дождливыми вечерами меня тянет в горы, в лето.'],
    ['stream', 'The chat filled with longing when she launched a game from our childhood.', 'Чат наполнился ностальгией, когда она запустила игру из нашего детства.'],
    ['work', "Good ads don't sell a product, they sell a longing for a different life.", 'Хорошая реклама продаёт не товар, а тоску по другой жизни.'],
  ]],
  ['robust', 'Надёжный, крепкий, выдерживающий нагрузку — о системах, планах, доказательствах, росте.', ['a robust system', 'robust evidence', 'robust growth'], [
    ['work', 'We need robust tracking before we spend money on ads.', 'Перед тратами на рекламу нужен надёжный трекинг.'],
    ['stream', 'The platform has to be robust enough for a thousand viewers at once.', 'Платформа должна выдерживать тысячу зрителей одновременно.'],
    ['music', 'Streaming revenue showed robust growth in the US last year.', 'Доходы от стриминга в США в прошлом году уверенно росли.'],
    ['life', 'These boots are robust enough for a winter in the mountains.', 'Эти ботинки достаточно крепкие для зимы в горах.'],
  ]],
  ['intention', 'Намерение: the intention of doing / to do; with the intention of — с целью. have no intention of — вовсе не собираться. Глагол — intend.', ['have no intention of', 'with the intention of', 'good intentions'], [
    ['work', "Our intention is to double the client's reach without raising the budget.", 'Наша цель — удвоить охват клиента, не увеличивая бюджет.'],
    ['stream', "I have no intention of reading ads I don't believe in.", 'Я не собираюсь читать рекламу, в которую не верю.'],
    ['music', 'She moved to LA with the intention of writing songs for other artists.', 'Она переехала в Лос-Анджелес, чтобы писать песни для других артистов.'],
    ['life', 'He had good intentions, but the surprise party was a disaster.', 'Намерения у него были хорошие, но вечеринка-сюрприз обернулась катастрофой.'],
  ]],
  ['to be tempted (to)', 'Так и тянет сделать — обычно то, чего делать не стоит: be tempted to do something. Существительное — temptation (соблазн).', ['be tempted to', 'I’m tempted to', 'don’t be tempted to'], [
    ['work', "Don't be tempted to squeeze five messages into one banner.", 'Не поддавайся соблазну впихнуть пять посылов в один баннер.'],
    ['stream', 'I was tempted to end the stream early, but the chat kept me going.', 'Меня так и тянуло закончить стрим пораньше, но чат не отпустил.'],
    ['music', "Labels are tempted to sign whoever is trending this week.", 'У лейблов велик соблазн подписать того, кто в тренде на этой неделе.'],
    ['life', "I'm tempted to order pizza instead of cooking.", 'Так и тянет заказать пиццу вместо того, чтобы готовить.'],
  ]],
  ['to make an effort', 'Постараться, приложить усилие (часто ради других): make an effort to do something. make no effort — даже не пытаться.', ['make an effort to', 'make a real effort', 'make no effort'], [
    ['work', "Make an effort to learn the client's business, not just their brand colours.", 'Постарайся разобраться в бизнесе клиента, а не только в цветах бренда.'],
    ['stream', 'She makes an effort to greet every new viewer by name.', 'Она старается поприветствовать каждого нового зрителя по имени.'],
    ['music', 'Make an effort to thank every curator who listens to your track.', 'Старайся благодарить каждого куратора, который послушал твой трек.'],
    ['life', "I'm making an effort to call my parents every Sunday.", 'Стараюсь звонить родителям каждое воскресенье.'],
  ]],
  ['I guess', 'Разговорное «наверное, пожалуй, видимо» — смягчает ответ, к угадыванию отношения не имеет. I guess so — наверное, да; I guess not — видимо, нет.', ['I guess so', 'I guess not', 'I guess that’s fine'], [
    ['work', 'I guess we could move the deadline to Monday.', 'Наверное, можно перенести дедлайн на понедельник.'],
    ['stream', "I guess that's it for today — thanks for watching!", 'Ну, пожалуй, на сегодня всё — спасибо, что смотрели!'],
    ['music', '— Is the mix ready? — I guess so, but check it on headphones first.', '— Сведение готово? — Вроде да, но сначала проверь в наушниках.'],
    ['life', "I guess I'll just stay home tonight.", 'Пожалуй, сегодня просто останусь дома.'],
  ]],
  ['to unfold', 'Разворачиваться, постепенно раскрываться (о событиях, сюжете); буквально — развернуть сложенное (карту, письмо).', ['events unfold', 'the story unfolds', 'watch something unfold'], [
    ['work', 'We watched the campaign unfold in real time on the dashboard.', 'Мы следили за развитием кампании в реальном времени на дашборде.'],
    ['stream', 'Thousands of viewers watched the tournament final unfold live.', 'Тысячи зрителей следили за финалом турнира в прямом эфире.'],
    ['music', 'The song unfolds slowly: just piano at first, then the full band.', 'Песня раскрывается постепенно: сначала только фортепиано, потом вся группа.'],
    ['life', 'She unfolded the map on the kitchen table.', 'Она развернула карту на кухонном столе.'],
  ]],
  ['likewise', 'Так же, аналогично (do likewise). В ответ на любезность — «взаимно»: Nice to meet you. — Likewise.', ['do likewise', 'Likewise!'], [
    ['work', 'Our competitor cut prices, and the client wants us to do likewise.', 'Конкурент снизил цены, и клиент хочет, чтобы мы сделали так же.'],
    ['stream', '— Great stream today! — Likewise, your questions were great.', '— Отличный стрим сегодня! — Взаимно, вопросы были классные.'],
    ['music', 'Spotify added the track to a playlist, and Apple Music did likewise.', 'Spotify добавил трек в плейлист, и Apple Music сделал то же самое.'],
    ['life', '— Nice to meet you. — Likewise.', '— Приятно познакомиться. — Взаимно.'],
  ]],
  ['to complain', 'Жаловаться: complain about something, complain to someone, complain that… Существительное — complaint. Can’t complain — «жаловаться не на что».', ['complain about', 'complain to someone', 'can’t complain'], [
    ['work', 'The client complained that the report was too long to read.', 'Клиент пожаловался, что отчёт слишком длинный.'],
    ['stream', 'Viewers complained about the sound, so the microphone had to go.', 'Зрители жаловались на звук, так что микрофон пришлось поменять.'],
    ['music', 'Artists often complain about low streaming payouts.', 'Артисты часто жалуются на низкие выплаты со стриминга.'],
    ['life', "— How are you? — Can't complain.", '— Как дела? — Жаловаться не на что.'],
  ]],
  ['to involve', '1) включать в себя, предполагать: the job involves travel, involve doing; 2) вовлекать: involve someone in. be/get involved in — участвовать, ввязываться.', ['involve doing', 'be involved in', 'involve someone in'], [
    ['work', 'The project involves a lot of calls with the US team.', 'Проект предполагает много созвонов с американской командой.'],
    ['stream', 'We want to involve the chat in choosing the next game.', 'Мы хотим привлечь чат к выбору следующей игры.'],
    ['music', 'Releasing an album involves much more than recording songs.', 'Выпуск альбома — это гораздо больше, чем запись песен.'],
    ['life', "I'd rather not get involved in their argument.", 'Не хочется ввязываться в их спор.'],
  ]],
  ['jaded', 'Пресыщенный и уставший: видел так много, что уже ничего не впечатляет. jaded by something; a jaded audience.', ['a jaded audience', 'feel jaded', 'jaded by'], [
    ['work', 'Jaded consumers scroll past anything that looks like an ad.', 'Пресыщенные покупатели пролистывают всё, что похоже на рекламу.'],
    ['stream', 'Even jaded viewers stayed for the charity marathon.', 'Даже пресыщенные зрители остались на благотворительный марафон.'],
    ['music', 'Curators get hundreds of pitches a week and become jaded quickly.', 'Кураторы получают сотни питчей в неделю и быстро пресыщаются.'],
    ['life', 'After ten years in the city, he felt jaded and moved to a village.', 'После десяти лет в городе он устал от всего и переехал в деревню.'],
  ]],
  ['tributary', 'Приток — река, которая впадает в большую реку. Переносно — то, что питает что-то большее.', ['a tributary of', 'a small tributary'], [
    ['life', 'We camped near a small tributary of the Ili River.', 'Мы стояли лагерем у небольшого притока реки Или.'],
    ['life', 'In spring, the tributaries swell with melted snow.', 'Весной притоки разливаются от талого снега.'],
    ['music', 'Blues is a tributary that fed almost every stream of American pop music.', 'Блюз — приток, который питал почти все течения американской поп-музыки.'],
    ['work', 'Each small channel is a tributary that feeds the main sales funnel.', 'Каждый мелкий канал — приток, который питает основную воронку продаж.'],
  ]],
  ['acutely (aware)', 'Остро, очень отчётливо — почти всегда в связке acutely aware (of) или acutely feel. Сильнее, чем very aware.', ['acutely aware of', 'acutely feel', 'acutely embarrassing'], [
    ['work', "We're acutely aware that the client expects results this month.", 'Мы прекрасно понимаем, что клиент ждёт результатов уже в этом месяце.'],
    ['stream', 'Small streamers are acutely aware of every viewer who leaves.', 'Небольшие стримеры остро замечают каждого ушедшего зрителя.'],
    ['music', 'Touring musicians are acutely aware of how much travel costs.', 'Гастролирующие музыканты остро чувствуют, сколько стоят переезды.'],
    ['life', 'On my first day abroad I was acutely aware of my accent.', 'В первый день за границей мой акцент казался мне ужасно заметным.'],
  ]],
  ['to struggle', 'С трудом справляться, биться над чем-то: struggle with something, struggle to do something. Существительное — struggle (трудности, борьба).', ['struggle with', 'struggle to do', 'a constant struggle'], [
    ['work', 'Many small brands struggle to measure their return on social media.', 'Многим небольшим брендам трудно измерить отдачу от соцсетей.'],
    ['stream', 'I struggled to keep talking when the chat went quiet.', 'Мне было трудно продолжать говорить, когда чат затих.'],
    ['music', 'Independent artists struggle with marketing more than with music.', 'Независимым артистам маркетинг даётся труднее, чем музыка.'],
    ['life', 'I still struggle with English articles.', 'Мне до сих пор трудно даются английские артикли.'],
  ]],
  ['to put off', 'Откладывать (обычно неприятное): put off doing something, put it off. Ещё — отталкивать: the price put me off — цена отпугнула.', ['put off doing', 'put it off', 'be put off by'], [
    ['work', "Don't put off the difficult call with the client — it only gets worse.", 'Не откладывай трудный звонок клиенту — будет только хуже.'],
    ['stream', 'Loud ads put viewers off within seconds.', 'Громкая реклама отталкивает зрителей за секунды.'],
    ['music', 'We put off the release until the video was ready.', 'Мы отложили релиз, пока не был готов клип.'],
    ['life', 'I keep putting off going to the dentist.', 'Всё откладываю поход к стоматологу.'],
  ]],
  ['overhaul', 'Капитальная переделка целиком, а не мелкий ремонт. Сущ.: a complete overhaul; глагол: to overhaul the website.', ['a complete overhaul', 'overhaul the system', 'need an overhaul'], [
    ['work', "The client's website needs a complete overhaul, not just new banners.", 'Сайту клиента нужна полная переделка, а не просто новые баннеры.'],
    ['stream', 'We overhauled the sponsor page after users kept getting lost in it.', 'Мы полностью переделали страницу спонсоров: пользователи в ней постоянно путались.'],
    ['music', 'The artist overhauled her image before the US launch.', 'Артистка полностью сменила образ перед выходом на рынок США.'],
    ['life', 'My morning routine needs an overhaul.', 'Моему утреннему распорядку нужна капитальная перестройка.'],
  ]],
  ['consequently', 'Следовательно, в результате — связывает причину и следствие. Формальнее, чем so. Не путай с subsequently — «впоследствии».', ['and consequently', '; consequently,'], [
    ['work', 'The landing page loaded slowly; consequently, half the clicks were lost.', 'Лендинг грузился медленно; в результате половина кликов пропала.'],
    ['stream', 'The stream started late and consequently missed its peak audience.', 'Стрим начался поздно и потому упустил пиковую аудиторию.'],
    ['music', 'The song went viral on TikTok; consequently, radio stations picked it up.', 'Песня завирусилась в TikTok; в результате её подхватили радиостанции.'],
    ['life', 'The last bus had gone, and consequently we had to walk home.', 'Последний автобус ушёл, и в итоге пришлось идти домой пешком.'],
  ]],
  ['with regard to', 'Что касается, относительно — официально-деловое, для писем. Разговорнее — as for, about. Правильно with regard to, без s.', ['with regard to your request', 'with regard to the budget'], [
    ['work', "With regard to the budget, we'll send a revised estimate tomorrow.", 'Что касается бюджета, завтра пришлём исправленную смету.'],
    ['stream', 'With regard to sponsorship, please email our manager.', 'По вопросам спонсорства пишите, пожалуйста, нашему менеджеру.'],
    ['music', 'With regard to royalties, the contract is unclear.', 'В отношении роялти контракт сформулирован нечётко.'],
    ['life', 'With regard to the party, I can only stay until ten.', 'Что касается вечеринки — я смогу остаться только до десяти.'],
  ]],
  ['to harness', 'Обуздать и поставить на службу (энергию, тренд, силу природы). Буквально harness — упряжь. harness the power of.', ['harness the power of', 'harness a trend', 'harness energy'], [
    ['work', 'Smart brands harness customer reviews instead of fighting them.', 'Умные бренды используют отзывы покупателей, а не борются с ними.'],
    ['stream', "We harnessed the chat's energy to raise money for charity.", 'Мы направили энергию чата на сбор денег для благотворительности.'],
    ['music', 'Artists harness TikTok trends to push old songs back into the charts.', 'Артисты используют тренды TikTok, чтобы вернуть старые песни в чарты.'],
    ['life', 'The old mill harnessed the river to grind flour.', 'Старая мельница использовала силу реки, чтобы молоть муку.'],
  ]],
  ['to cut corners', 'Халтурить, срезать углы — экономить время или деньги в ущерб качеству или правилам. Всегда с неодобрением.', ['cut corners on', 'don’t cut corners'], [
    ['work', 'If we cut corners on research, the whole campaign misses the target.', 'Если сэкономить на исследовании, вся кампания промахнётся.'],
    ['stream', "Don't cut corners on audio — viewers forgive bad video, not bad sound.", 'Не экономь на звуке — плохую картинку зрители прощают, плохой звук — нет.'],
    ['music', 'The label cut corners on mastering, and it shows.', 'Лейбл сэкономил на мастеринге, и это слышно.'],
    ['life', 'The builders cut corners, and now the roof leaks.', 'Строители схалтурили, и теперь протекает крыша.'],
  ]],
  ['to take advantage of', '1) воспользоваться (возможностью, скидкой, погодой); 2) использовать кого-то в своих интересах — негативно: take advantage of someone.', ['take advantage of an offer', 'take full advantage of', 'take advantage of someone'], [
    ['work', "Let's take advantage of the holiday traffic and launch early.", 'Давай воспользуемся праздничным трафиком и запустимся пораньше.'],
    ['stream', 'Streamers who take advantage of new platform features grow faster.', 'Стримеры, которые пользуются новыми функциями платформы, растут быстрее.'],
    ['music', "Some managers take advantage of young artists who don't read contracts.", 'Некоторые менеджеры наживаются на молодых артистах, которые не читают контракты.'],
    ['life', "Take advantage of the sunny weather — it won't last.", 'Пользуйся солнечной погодой — она ненадолго.'],
  ]],
  ['to do the trick', 'Сработать, решить проблему (разговорное): That should do the trick — «это должно помочь».', ['should do the trick', 'that did the trick'], [
    ['work', 'A shorter subject line did the trick: open rates went up.', 'Короткая тема письма помогла: открываемость выросла.'],
    ['stream', 'Restarting the encoder did the trick, and the lag disappeared.', 'Перезапуск энкодера помог, лаг пропал.'],
    ['music', 'A bit of reverb on the vocal should do the trick.', 'Немного реверберации на вокале должно решить проблему.'],
    ['life', 'A cup of tea and an early night usually do the trick.', 'Чашка чая и ранний сон обычно помогают.'],
  ]],
  ['carpet', 'Ковёр, ковровое покрытие на полу; небольшой коврик — rug. the red carpet — красная дорожка; sweep under the carpet — замести под ковёр, замолчать.', ['the red carpet', 'a thick carpet', 'sweep it under the carpet'], [
    ['life', "We put a soft carpet in the kids' room.", 'Мы постелили мягкий ковёр в детской.'],
    ['stream', 'A thick carpet in the studio helps reduce echo.', 'Толстый ковёр в студии помогает убрать эхо.'],
    ['music', 'The singer walked the red carpet at the Grammys.', 'Певица прошла по красной дорожке на «Грэмми».'],
    ['work', "Don't sweep bad results under the carpet — show them to the client.", 'Не замалчивай плохие результаты — покажи их клиенту.'],
  ]],
  ['rubbish', 'Британское: мусор; а ещё «ерунда, чушь» (That’s rubbish!). В американском вместо него — trash, garbage.', ['take out the rubbish', 'talk rubbish', 'a rubbish bin'], [
    ['life', "Whose turn is it to take out the rubbish?", 'Чья очередь выносить мусор?'],
    ['work', 'Half of these leads are rubbish — fake emails and bots.', 'Половина этих лидов — мусор: фейковые почты и боты.'],
    ['stream', 'Ignore the rubbish in the chat and talk to the real viewers.', 'Не обращай внимания на мусор в чате, общайся с настоящими зрителями.'],
    ['music', 'My first demos were rubbish, but everyone starts somewhere.', 'Мои первые демки были ужасны, но все с чего-то начинают.'],
  ]],
  ['frightened', 'Испуганный: frightened of something — боится вообще; frightened by — испугался чего-то конкретного. Разговорнее — scared.', ['frightened of', 'frightened by', 'frightened to do'], [
    ['life', 'The dog is frightened of fireworks.', 'Собака боится фейерверков.'],
    ['stream', 'I was frightened to go live for the first time.', 'Мне было страшно впервые выходить в эфир.'],
    ['music', 'She was frightened by the size of the stadium crowd.', 'Её напугал размер толпы на стадионе.'],
    ['work', "Don't be frightened to say no to a bad brief.", 'Не бойся отказываться от плохого брифа.'],
  ]],
  ['polite', 'Вежливый: be polite to someone. Наречие — politely; противоположность — rude, impolite.', ['be polite to', 'a polite refusal', 'polite but firm'], [
    ['work', 'Write a polite but firm reply to the client about the late payment.', 'Напиши вежливый, но твёрдый ответ клиенту насчёт задержки оплаты.'],
    ['stream', 'The chat is more polite when the streamer sets the tone.', 'Чат вежливее, когда стример задаёт тон.'],
    ['music', 'A short, polite pitch works better with playlist curators.', 'С кураторами плейлистов лучше работает короткий вежливый питч.'],
    ['life', "It's polite to say hello to the neighbours.", 'Здороваться с соседями — это вежливо.'],
  ]],
  ['consensus', 'Единое мнение, общее согласие: reach a consensus; the consensus is that… «Consensus of opinion» — тавтология.', ['reach a consensus', 'a general consensus', 'there is no consensus'], [
    ['work', 'After two hours we finally reached a consensus on the slogan.', 'Через два часа мы наконец договорились о слогане.'],
    ['stream', 'The consensus in the chat was clear: play the horror game.', 'Чат был единодушен: играть в хоррор.'],
    ['music', "There's no consensus on which single to release first.", 'Единого мнения, какой сингл выпускать первым, нет.'],
    ['life', 'The family consensus is pizza on Fridays.', 'Вся семья согласна: по пятницам пицца.'],
  ]],
  ['faint', 'Прил.: слабый, едва заметный (faint sound, faint hope). Глагол: упасть в обморок (she fainted). not the faintest idea — ни малейшего понятия.', ['a faint hope', 'a faint sound', 'not the faintest idea'], [
    ['work', "There's a faint chance the client will approve it today.", 'Есть слабый шанс, что клиент утвердит это сегодня.'],
    ['stream', 'You could hear a faint echo of my voice on the stream.', 'На стриме был слышен слабый отголосок моего голоса.'],
    ['music', 'A faint guitar line runs under the whole chorus.', 'Под всем припевом тихо звучит едва заметная гитарная партия.'],
    ['life', "I haven't the faintest idea where the passport went.", 'Ни малейшего понятия, куда делся паспорт.'],
  ]],
  ['to transcend', 'Выйти за пределы, подняться над (границами, жанрами, различиями). Возвышенное слово. transcend boundaries/language.', ['transcend boundaries', 'transcend language', 'transcend genres'], [
    ['music', 'Great melodies transcend language — people hum them without understanding a word.', 'Хорошие мелодии выходят за рамки языка — их напевают, не понимая ни слова.'],
    ['work', 'A strong brand idea transcends any single campaign.', 'Сильная идея бренда выходит за рамки любой отдельной кампании.'],
    ['stream', 'The charity stream transcended gaming — even non-gamers donated.', 'Благотворительный стрим вышел за рамки игр — донатили даже те, кто не играет.'],
    ['life', 'Their friendship transcended the distance between two countries.', 'Их дружба оказалась сильнее расстояния между двумя странами.'],
  ]],
  ['marvelous', 'Чудесный, восхитительный — эмоциональнее, чем great, слегка театрально. Британское написание — marvellous.', ['a marvelous idea', 'marvelous weather', 'simply marvelous'], [
    ['music', 'Her voice sounded marvelous in that old church.', 'Её голос чудесно звучал в той старой церкви.'],
    ['life', 'We had marvelous weather for the whole trip.', 'Погода всю поездку была чудесная.'],
    ['work', "The client called the new video 'simply marvelous'.", 'Клиент назвал новый ролик «просто восхитительным».'],
    ['stream', 'What a marvelous comeback in the last round!', 'Какой потрясающий камбэк в последнем раунде!'],
  ]],
  ['to consider', '1) обдумывать, рассматривать: consider doing (не consider to do), consider an offer; 2) считать: be considered (to be) the best.', ['consider doing', 'consider an offer', 'be considered (to be)'], [
    ['work', "We're considering moving part of the budget to TikTok.", 'Мы думаем перенести часть бюджета в TikTok.'],
    ['stream', 'Consider adding a short break every hour.', 'Подумай о том, чтобы делать короткий перерыв каждый час.'],
    ['music', 'Nashville is considered the capital of country music.', 'Нэшвилл считается столицей кантри.'],
    ['life', 'Have you ever considered living abroad?', 'Тебе когда-нибудь приходила мысль пожить за границей?'],
  ]],
  ['to belong', 'Принадлежать (belong to someone) или быть на своём месте (belong here, belong in a group). В Continuous не используется.', ['belong to', 'belong here', 'a sense of belonging'], [
    ['work', 'These assets belong to the client, so ask before reusing them.', 'Эти материалы принадлежат клиенту, так что спроси, прежде чем использовать их снова.'],
    ['stream', 'Regular viewers want to feel they belong to the community.', 'Постоянным зрителям хочется чувствовать себя частью сообщества.'],
    ['music', 'This song belongs on a late-night playlist, not a workout one.', 'Этой песне место в ночном плейлисте, а не в спортивном.'],
    ['life', 'Put the scissors back where they belong.', 'Положи ножницы на место.'],
  ]],
  ['attuned (to)', 'Чуткий к, настроенный на (чужие эмоции, потребности, тренды): be attuned to something.', ['attuned to the audience', 'attuned to the needs of', 'closely attuned'], [
    ['work', "Good account managers are attuned to what the client doesn't say.", 'Хорошие аккаунт-менеджеры чувствуют то, что клиент не договаривает.'],
    ['stream', "She's attuned to the chat and notices when the mood drops.", 'Она чутко следит за чатом и замечает, когда падает настроение.'],
    ['music', "Producers in LA are closely attuned to what's trending on TikTok.", 'Продюсеры в Лос-Анджелесе внимательно следят за трендами TikTok.'],
    ['life', 'Parents become attuned to every sound their baby makes.', 'Родители начинают различать каждый звук, который издаёт малыш.'],
  ]],
  ['to tend (to)', 'tend to do something — «обычно, как правило» (склонность). Без to: tend — ухаживать (tend the garden). Существительное — tendency.', ['tend to do', 'tend to be', 'tend the garden'], [
    ['work', 'Clients tend to approve the second option, not the first.', 'Клиенты, как правило, утверждают второй вариант, а не первый.'],
    ['stream', 'Viewers tend to stay longer when the streamer talks to them.', 'Зрители обычно остаются дольше, когда стример с ними разговаривает.'],
    ['music', 'Country songs tend to tell a story from start to finish.', 'Песни в стиле кантри, как правило, рассказывают историю от начала до конца.'],
    ['life', 'She tends the garden every morning before work.', 'Каждое утро перед работой она ухаживает за садом.'],
  ]],
];

function seed() {
  const findCard = db.prepare("SELECT id FROM cards WHERE language = 'en' AND lower(term) = lower(?)");
  const upsert = db.prepare(
    `INSERT INTO card_usage (card_id, examples_json, collocations_json, note) VALUES (?, ?, ?, ?)
     ON CONFLICT(card_id) DO UPDATE SET examples_json = excluded.examples_json,
       collocations_json = excluded.collocations_json, note = excluded.note`
  );
  const missing = [];
  let written = 0;
  db.transaction(() => {
    for (const [term, note, collocations, examples] of USAGE) {
      const card = findCard.get(term);
      if (!card) {
        missing.push(term);
        continue;
      }
      const ex = examples.map(([ctx, en, ru]) => ({ ctx, en, ru }));
      upsert.run(card.id, JSON.stringify(ex), JSON.stringify(collocations), note);
      written += 1;
    }
  })();
  console.log(`Usage material written for ${written} of ${USAGE.length} English cards.`);
  if (missing.length > 0) console.log('No card with this term in this DB:', missing);
}

seed();
