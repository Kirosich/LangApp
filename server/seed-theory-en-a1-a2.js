// English grammar A1-A2 (2026-12-12). The reference had no English topic
// below B1, and a beginner tester is about to start, so this adds the
// core A1/A2 grammar: to be, there is, pronouns, plurals, Present Simple
// and Continuous, questions, can, imperatives, Past Simple and
// Continuous, going to, a first look at Present Perfect, comparisons,
// quantifiers, frequency adverbs. Each topic gets explanation / example /
// common_mistake sections, «Законы и формы» rules (theory_rules) and 5
// drills whose distractors are real learner mistakes, not noise. The
// drills also become the A1/A2 level-exam pool (routes/exam.js).
//
// New topics get order_index values below every existing English topic,
// so in the reference (ordered by order_index, categories in order of
// their first topic) the beginner material comes first.
//
// All content is original. Content seed: run in every DB via
// scripts/for-each-db.js; dedup by slug.
import { db } from './db/index.js';

const T = (slug, category, level, title, summary, sections, rules, drills) => ({ slug, category, level, title, summary, sections, rules, drills });
const rule = (title, body, table, examples, compare) => ({ title, body, table, examples, compare });
const ex = (text, translation) => ({ text, translation });
const drill = (prompt, correct, distractors, explanation) => ({ prompt, correct, distractors, explanation });

const TOPICS = [
  // ---------------------------------------------------------------- A1
  T('en-to-be', 'Basics', 'A1', 'To be: am / is / are', 'Глагол «быть» в настоящем времени — без него английское предложение не строится.',
    [
      ['explanation', 'В русском «я студент» — без глагола. В английском глагол обязателен: I am a student. Форма зависит от подлежащего: I am, he/she/it is, you/we/they are. Отрицание — not после глагола (I am not, she isn\'t), вопрос — глагол переходит вперёд (Are you ready?).'],
      ['example', 'I am tired. She is a designer. We are from Almaty.\nHe isn\'t at home. Are they your friends? — Yes, they are.'],
      ['common_mistake', 'Пропуск глагола по русской модели: «She very busy», «I from Kazakhstan». Правильно: She is very busy, I am from Kazakhstan.']
    ],
    [
      rule('Формы to be', 'Форма выбирается по подлежащему; в речи почти всегда сокращается.',
        { headers: ['Подлежащее', 'Полная', 'Краткая', 'Отрицание'], rows: [['I', 'am', "I'm", "I'm not"], ['he / she / it', 'is', "she's", "isn't"], ['you / we / they', 'are', "we're", "aren't"]] },
        [ex("I'm a marketer.", 'Я маркетолог.'), ex("It isn't expensive.", 'Это недорого.')],
        'в русском настоящем времени связки нет («он дома»), поэтому её легко пропустить — в английском без is/are предложение неграмотное.'),
      rule('Вопрос и краткий ответ', 'В вопросе to be ставится перед подлежащим; в кратком ответе повторяется только он.',
        { headers: ['Вопрос', 'Да', 'Нет'], rows: [['Are you busy?', 'Yes, I am.', "No, I'm not."], ['Is it far?', 'Yes, it is.', "No, it isn't."]] },
        [ex('Is the shop open?', 'Магазин открыт?')],
        'в русском вопрос — только интонация; в английском меняется порядок слов.')
    ],
    [
      drill('"She ___ my sister."', 'is', ['are', 'am', '— (ничего)'], 'She — 3-е лицо ед. числа: is. Без глагола нельзя.'),
      drill('"We ___ from Kazakhstan."', 'are', ['is', 'am', 'be'], 'We — множественное число: are.'),
      drill('"I ___ not hungry."', 'am', ['is', 'are', 'do'], 'С I — только am; отрицание через not, без do.'),
      drill('"___ you ready?"', 'Are', ['Do', 'Is', 'Am'], 'Вопрос с to be — сам глагол вперёд: Are you…? Do здесь не нужен.'),
      drill('"The coffee ___ hot."', 'is', ['are', '— (ничего)', 'be'], 'Coffee — одно (неисчисляемое): is.')
    ]),

  T('en-there-is-are', 'Basics', 'A1', 'There is / there are', 'Как сказать «есть, находится» о чём-то в месте.',
    [
      ['explanation', 'Когда сообщаем, что что-то где-то есть, начинаем с there is (одно) / there are (много): There is a cafe near the office. По-русски мы начинаем с места («рядом с офисом есть кафе») — в английском место обычно в конце.'],
      ['example', 'There is a park near my house.\nThere are two meetings today.\nIs there a pharmacy here? — Yes, there is.\nThere isn\'t any milk.'],
      ['common_mistake', '«In my city is a big park» или «My city has…» вместо There is a big park in my city. И согласование: «There is two cafes» — нужно there are.']
    ],
    [
      rule('is или are', 'Выбор по первому существительному после there.',
        { headers: ['Что', 'Форма'], rows: [['одно / неисчисляемое', 'there is (there\'s)'], ['несколько', 'there are'], ['вопрос', 'Is there…? / Are there…?'], ['отрицание', "there isn't / there aren't"]] },
        [ex('There are three rooms in the flat.', 'В квартире три комнаты.'), ex("There's a problem with the site.", 'С сайтом есть проблема.')],
        'русское «есть» не меняется, английское — меняется по числу.'),
      rule('Порядок слов', 'There + be + что + где.', null,
        [ex('There is a bank on this street.', 'На этой улице есть банк.')],
        'в русском место обычно впереди («На столе книга»), в английском — после предмета.')
    ],
    [
      drill('"___ a cafe near the office."', 'There is', ['It is', 'There are', 'Is'], 'Одно кафе, сообщаем о наличии: There is.'),
      drill('"There ___ two parks in the center."', 'are', ['is', 'be', 'has'], 'Два парка — множественное: are.'),
      drill('"___ there a pharmacy near here?"', 'Is', ['Are', 'Does', 'Has'], 'Вопрос: Is there…? для одного предмета.'),
      drill('"There ___ any milk in the fridge."', "isn't", ["aren't", "doesn't", 'no is'], 'Milk неисчисляемое — isn\'t.'),
      drill('Как сказать «В моём городе есть большой парк»?', 'There is a big park in my city.', ['In my city is a big park.', 'My city is a big park.', 'It is a big park in my city.'], 'Конструкция there is + предмет + место.')
    ]),

  T('en-pronouns-possessives', 'Basics', 'A1', 'Pronouns: I / me / my / mine', 'Личные, объектные и притяжательные местоимения.',
    [
      ['explanation', 'У каждого местоимения несколько форм. Кто делает — I, he, she, we, they. Кого/кому — me, him, her, us, them. Чей (перед существительным) — my, his, her, our, their. Чей (без существительного) — mine, his, hers, ours, theirs.'],
      ['example', 'I know him. He knows me.\nThis is my phone. — It\'s mine.\nCall them. Their office is on Abay Street.'],
      ['common_mistake', '«Me and him went» → He and I went. «Give it to I» → Give it to me. «It\'s my» → It\'s mine. «Its» (чей) путают с «it\'s» (it is).']
    ],
    [
      rule('Таблица форм', 'Форма зависит от роли в предложении.',
        { headers: ['Кто', 'Кого/кому', 'Чей + сущ.', 'Чей (без сущ.)'], rows: [['I', 'me', 'my', 'mine'], ['you', 'you', 'your', 'yours'], ['he', 'him', 'his', 'his'], ['she', 'her', 'her', 'hers'], ['it', 'it', 'its', '—'], ['we', 'us', 'our', 'ours'], ['they', 'them', 'their', 'theirs']] },
        [ex('She called us.', 'Она нам позвонила.'), ex('Is this bag yours?', 'Это твоя сумка?')],
        'в русском «свой» подходит ко всем лицам («я взял свою сумку», «он взял свою») — в английском нужно конкретное: my bag, his bag.'),
      rule('После глагола и предлога — объектная форма', 'После глагола и предлога всегда me/him/her/us/them.', null,
        [ex('Wait for me.', 'Подожди меня.'), ex('I like them.', 'Они мне нравятся.')], null)
    ],
    [
      drill('"Can you help ___?"', 'me', ['I', 'my', 'mine'], 'После глагола — объектная форма: me.'),
      drill('"This is ___ laptop."', 'my', ['mine', 'me', 'I'], 'Перед существительным — my.'),
      drill('"The red car is ___."', 'hers', ['her', 'she', "her's"], 'Без существительного после — hers (без апострофа).'),
      drill('"___ is my colleague."', 'He', ['Him', 'His', 'Her'], 'Подлежащее — he.'),
      drill('"Он взял свою сумку" — "He took ___ bag."', 'his', ['her', 'its', 'own'], '«Свой» по-английски зависит от лица: he → his.')
    ]),

  T('en-demonstratives', 'Basics', 'A1', 'This / that / these / those', 'Указательные местоимения: близко или далеко, одно или много.',
    [
      ['explanation', 'This — это (близко, одно), these — эти (близко, много), that — то/тот (далеко, одно), those — те (далеко, много). Глагол и существительное согласуются: this book is, these books are.'],
      ['example', 'This is my office. These are my colleagues.\nThat car is old. Those houses are new.\nIs this seat free?'],
      ['common_mistake', '«This results are good» → These results are good. «These is…» → These are… Русское «это» не меняется, а английское — меняется по числу.']
    ],
    [
      rule('Близко / далеко, одно / много', null,
        { headers: ['', 'одно', 'много'], rows: [['близко', 'this', 'these'], ['далеко', 'that', 'those']] },
        [ex('These numbers are great.', 'Эти цифры отличные.'), ex('Who is that man?', 'Кто тот мужчина?')],
        '«Это мои друзья» — These are my friends, а не This is my friends.')
    ],
    [
      drill('"___ results are better than last month."', 'These', ['This', 'That', 'Thats'], 'Results — много и про текущее: these.'),
      drill('"___ is my brother over there."', 'That', ['This', 'These', 'Those'], 'Один человек далеко: that.'),
      drill('"These shoes ___ new."', 'are', ['is', 'am', 'be'], 'These — множественное: are.'),
      drill('"Это мои коллеги" — ?', 'These are my colleagues.', ['This is my colleagues.', 'This are my colleagues.', 'It my colleagues.'], 'Много людей — these are.'),
      drill('"Look at ___ mountains far away!"', 'those', ['these', 'this', 'that'], 'Далеко и много: those.')
    ]),

  T('en-plurals-a-an', 'Basics', 'A1', 'Plurals and a / an', 'Множественное число существительных и артикль a/an.',
    [
      ['explanation', 'Множественное — обычно +s (book → books), после s/sh/ch/x — +es (box → boxes), согласная+y → -ies (city → cities). Есть неправильные: man → men, woman → women, child → children, person → people, foot → feet, tooth → teeth. С одним исчисляемым предметом нужен a (перед согласным звуком) или an (перед гласным звуком): a car, an apple, an hour, a university.'],
      ['example', 'I have a brother and two sisters.\nThree children are playing.\nAn idea, an email, a user, an hour.'],
      ['common_mistake', 'Пропуск артикля по русской модели: «I am designer» → I am a designer. И «peoples», «childs», «mans» → people, children, men.']
    ],
    [
      rule('Окончания множественного', null,
        { headers: ['Слово', 'Правило', 'Множ.'], rows: [['car', '+s', 'cars'], ['bus, box, watch', '+es', 'buses, boxes, watches'], ['city', 'согл.+y → ies', 'cities'], ['day', 'гласн.+y → +s', 'days'], ['man, child, person', 'неправильные', 'men, children, people']] },
        [ex('Two people called.', 'Позвонили два человека.')], null),
      rule('a или an — по звуку', 'Важно не написание, а первый звук слова.',
        { headers: ['a', 'an'], rows: [['a car', 'an apple'], ['a university (ю-)', 'an hour (h не читается)'], ['a European', 'an email']] },
        [ex("She's an artist.", 'Она художница.')],
        'в русском артиклей нет, поэтому «I am teacher» звучит естественно — но в английском профессия с одним человеком требует a/an.')
    ],
    [
      drill('"I am ___ engineer."', 'an', ['a', '— (ничего)', 'the'], 'Engineer начинается с гласного звука: an. Без артикля нельзя.'),
      drill('Множественное от "child":', 'children', ['childs', 'childrens', 'childes'], 'Неправильное: child → children.'),
      drill('"We need two ___."', 'boxes', ['boxs', 'box', 'boxies'], 'После x — +es.'),
      drill('"It takes ___ hour."', 'an', ['a', 'the', '— (ничего)'], 'Hour читается с гласного звука [ауэ]: an hour.'),
      drill('"Many ___ came to the concert."', 'people', ['peoples', 'persons', 'peoplex'], 'Обычное множественное от person — people.')
    ]),

  T('en-present-simple', 'Tenses', 'A1', 'Present Simple', 'Время для привычек, фактов и расписаний.',
    [
      ['explanation', 'Present Simple — то, что бывает регулярно или правда вообще: I work in marketing. She drinks coffee every morning. С he/she/it к глаголу добавляется -s/-es: works, watches, goes, has. Сигнальные слова: every day, usually, often, on Mondays.'],
      ['example', 'I live in Almaty.\nHe works from home on Fridays.\nThe shop opens at nine.\nMy sister teaches English.'],
      ['common_mistake', 'Потеря -s в 3-м лице: «She work in a bank», «He have a car» → She works, He has. Это самая частая ошибка — следи именно за he/she/it.']
    ],
    [
      rule('-s в третьем лице', 'Только he / she / it получают окончание.',
        { headers: ['Подлежащее', 'Глагол'], rows: [['I / you / we / they', 'work'], ['he / she / it', 'works'], ['he / she / it (s, sh, ch, x, o)', 'watches, goes'], ['he / she / it (согл.+y)', 'studies'], ['he / she / it — have', 'has']] },
        [ex('He goes to the gym every day.', 'Он ходит в зал каждый день.'), ex('She studies at night.', 'Она учится по ночам.')],
        'в русском окончание меняется у всех лиц (работаю, работаешь…), в английском — только у he/she/it, поэтому его легко забыть.'),
      rule('Когда использовать', null,
        { headers: ['Случай', 'Пример'], rows: [['привычка', 'I run every morning.'], ['факт', 'Water boils at 100 degrees.'], ['расписание', 'The train leaves at six.']] },
        [], null)
    ],
    [
      drill('"She ___ in a marketing agency."', 'works', ['work', 'is work', 'working'], 'She → глагол + s: works.'),
      drill('"My brother ___ a new car."', 'has', ['have', 'haves', 'is have'], 'He/she/it + have → has.'),
      drill('"They ___ coffee every morning."', 'drink', ['drinks', 'are drink', 'drinking'], 'They — без -s.'),
      drill('"He ___ TV in the evening."', 'watches', ['watchs', 'watch', 'is watch'], 'После ch — +es: watches.'),
      drill('"The shop ___ at nine."', 'opens', ['open', 'is open at', 'opening'], 'Расписание + it → opens.')
    ]),

  T('en-questions-negatives-do', 'Questions & negatives', 'A1', 'Questions and negatives with do / does', 'Как строить вопросы и отрицания в Present Simple.',
    [
      ['explanation', 'В Present Simple вопрос и отрицание строятся через помощника do / does. Does — для he/she/it, и тогда сам глагол теряет -s: Does she work? She doesn\'t work. С to be (am/is/are) и can помощник не нужен.'],
      ['example', 'Do you like jazz? — Yes, I do.\nDoes he speak English? — No, he doesn\'t.\nI don\'t eat meat.\nShe doesn\'t live here.'],
      ['common_mistake', 'Двойное -s: «Does she works?», «He doesn\'t works» → Does she work? He doesn\'t work. И вопрос без помощника по русской модели: «You like coffee?» — в разговоре бывает, но правильная форма Do you like coffee?']
    ],
    [
      rule('Схема', '-s переходит на помощника: does, а глагол остаётся голым.',
        { headers: ['', 'I / you / we / they', 'he / she / it'], rows: [['+', 'I work', 'she works'], ['−', "I don't work", "she doesn't work"], ['?', 'Do you work?', 'Does she work?']] },
        [ex("He doesn't drink coffee.", 'Он не пьёт кофе.'), ex('Do they live here?', 'Они здесь живут?')],
        'в русском вопрос делается интонацией, отрицание — частицей «не»; в английском нужен отдельный вспомогательный глагол.'),
      rule('Краткие ответы', null,
        { headers: ['Вопрос', 'Ответ'], rows: [['Do you know him?', "Yes, I do. / No, I don't."], ['Does it work?', "Yes, it does. / No, it doesn't."]] },
        [], null)
    ],
    [
      drill('"___ she work on Saturdays?"', 'Does', ['Do', 'Is', 'Works'], 'She → Does.'),
      drill('"He doesn\'t ___ meat."', 'eat', ['eats', 'eating', 'ate'], 'После doesn\'t глагол без -s.'),
      drill('"I ___ like horror films."', "don't", ["doesn't", 'not', "am not"], 'I → don\'t + глагол.'),
      drill('"Does your brother ___ English?"', 'speak', ['speaks', 'speaking', 'to speak'], 'После does — голый глагол.'),
      drill('"Do you live here?" — "Yes, I ___."', 'do', ['live', 'am', 'does'], 'Краткий ответ повторяет помощника: Yes, I do.')
    ]),

  T('en-wh-questions', 'Questions & negatives', 'A1', 'Wh-questions: what, where, when, why, how', 'Специальные вопросы — с вопросительным словом.',
    [
      ['explanation', 'Вопросительное слово ставится в начало, дальше — обычный порядок вопроса: Where do you work? What is your name? How much does it cost? Основные слова: what (что), where (где), when (когда), why (почему), who (кто), how (как), how much/many (сколько), which (который).'],
      ['example', 'Where are you from?\nWhat time does the meeting start?\nWhy is he late?\nHow often do you post?'],
      ['common_mistake', 'Прямой порядок слов: «Where you work?», «What it costs?» → Where do you work? How much does it cost? После вопросительного слова нужен помощник (do/does/is).']
    ],
    [
      rule('Схема вопроса', 'Слово + помощник + подлежащее + глагол.',
        { headers: ['Слово', 'Помощник', 'Подлежащее', 'Глагол'], rows: [['Where', 'do', 'you', 'live?'], ['What', 'does', 'she', 'do?'], ['Why', 'are', 'they', 'late?']] },
        [ex('When does the shop open?', 'Когда открывается магазин?')],
        'в русском порядок слов в вопросе свободный («Где ты работаешь?»), в английском помощник обязательно стоит перед подлежащим.')
    ],
    [
      drill('"Where ___ you live?"', 'do', ['are', 'does', '— (ничего)'], 'Present Simple, you → do.'),
      drill('"What time ___ the meeting start?"', 'does', ['do', 'is', 'are'], 'The meeting = it → does.'),
      drill('Выбери правильный вопрос:', 'How much does it cost?', ['How much it costs?', 'How much does it costs?', 'How much is it cost?'], 'Помощник does + глагол без -s.'),
      drill('"___ are you late?" — "Because of the traffic."', 'Why', ['What', 'Where', 'Who'], 'Ответ «потому что» → вопрос Why.'),
      drill('"___ is your favorite song?"', 'What', ['How', 'Who', 'Where'], '«Какая твоя любимая песня» — What is…?')
    ]),

  T('en-present-continuous', 'Tenses', 'A1', 'Present Continuous', 'То, что происходит прямо сейчас или в эти дни.',
    [
      ['explanation', 'Present Continuous = am/is/are + глагол-ing. Используется для действия прямо сейчас (I\'m writing an email), временного периода (She\'s working from home this week) и планов на ближайшее будущее (We\'re meeting tomorrow).'],
      ['example', 'I\'m listening.\nThey are playing football now.\nWhat are you doing? — I\'m cooking.\nHe isn\'t working today.'],
      ['common_mistake', 'Пропуск to be: «I working», «She cooking» → I\'m working. И Continuous с глаголами состояния: «I am knowing», «I\'m liking it» — know, like, want, need обычно без -ing.']
    ],
    [
      rule('Форма', null,
        { headers: ['', 'Форма', 'Пример'], rows: [['+', 'am/is/are + V-ing', "She's reading."], ['−', 'am/is/are not + V-ing', "I'm not sleeping."], ['?', 'Am/Is/Are + подл. + V-ing?', 'Are you coming?']] },
        [ex("We're launching the campaign this week.", 'Мы запускаем кампанию на этой неделе.')],
        'в русском одно настоящее время на всё («я работаю» = вообще и сейчас), в английском это два разных времени.'),
      rule('Simple или Continuous', null,
        { headers: ['Present Simple', 'Present Continuous'], rows: [['I work in marketing. (вообще)', "I'm working on a new project. (сейчас)"], ['She lives in Almaty.', "She's staying at a hotel. (временно)"]] },
        [], 'глаголы know, like, want, need, understand обычно не ставятся в Continuous.')
    ],
    [
      drill('"Look! It ___."', 'is snowing', ['snows', 'snowing', 'snow'], 'Прямо сейчас → is + ing.'),
      drill('"Sorry, I can\'t talk. I ___."', "'m driving", ['drive', 'driving', 'am drive'], 'Сейчас: I\'m driving.'),
      drill('"I ___ what you mean."', 'know', ['am knowing', 'knowing', 'knows'], 'Know — глагол состояния, без -ing.'),
      drill('"What ___ you doing?"', 'are', ['do', 'is', '— (ничего)'], 'Continuous: are you doing.'),
      drill('"She usually works in the office, but this week she ___ from home."', 'is working', ['works', 'work', 'working'], 'Временное «на этой неделе» → Continuous.')
    ]),

  T('en-can-ability', 'Modals', 'A1', 'Can / can\'t', 'Умение, возможность и просьба.',
    [
      ['explanation', 'Can + глагол без to: I can swim. She can\'t come. Can не меняется по лицам (никакого -s) и сам делает вопрос и отрицание — без do: Can you help me? I can\'t hear you. Прошедшее — could.'],
      ['example', 'I can speak three languages.\nCan I pay by card?\nShe can\'t drive.\nWhen I was five, I could swim.'],
      ['common_mistake', '«He cans», «I can to swim», «Do you can…?» → He can, I can swim, Can you…?']
    ],
    [
      rule('Форма can', null,
        { headers: ['', 'Форма'], rows: [['+', 'I / she / they can + глагол'], ['−', "can't (cannot)"], ['?', 'Can you…?'], ['прошедшее', "could / couldn't"]] },
        [ex('Can you send me the file?', 'Можешь прислать мне файл?')],
        'по-русски «умею плавать» и «могу прийти» — разные слова, в английском оба — can.')
    ],
    [
      drill('"She ___ play the guitar."', 'can', ['cans', 'can to', 'is can'], 'Can не меняется по лицам.'),
      drill('"I can ___ English."', 'speak', ['to speak', 'speaks', 'speaking'], 'После can — глагол без to.'),
      drill('"___ I pay by card?"', 'Can', ['Do', 'Am', 'Does'], 'Вопрос с can — без do.'),
      drill('"Sorry, I ___ hear you."', "can't", ["don't can", 'not can', "cann't"], 'Отрицание — can\'t.'),
      drill('"When I was a child, I ___ climb trees."', 'could', ['can', 'cans', 'could to'], 'Прошедшее от can — could.')
    ]),

  T('en-imperatives', 'Basics', 'A1', 'Imperatives and let\'s', 'Как просить, советовать и предлагать.',
    [
      ['explanation', 'Повелительное — просто глагол без подлежащего: Open the door. Отрицание — Don\'t + глагол: Don\'t worry. Предложение сделать вместе — Let\'s + глагол: Let\'s start. Please делает просьбу вежливее.'],
      ['example', 'Send me the link, please.\nDon\'t be late.\nLet\'s meet at six.\nTake a seat.'],
      ['common_mistake', '«Not worry!» → Don\'t worry! И «Let\'s to go» → Let\'s go.']
    ],
    [
      rule('Форма', null,
        { headers: ['Что', 'Форма', 'Пример'], rows: [['просьба', 'глагол', 'Call me.'], ['запрет', "Don't + глагол", "Don't call me."], ['вместе', "Let's + глагол", "Let's call him."]] },
        [ex("Don't forget your keys.", 'Не забудь ключи.')],
        'в русском «давай(те)» + будущее («давай начнём»), в английском — let\'s + голый глагол.')
    ],
    [
      drill('"___ worry, it\'s fine."', "Don't", ['Not', 'No', "Doesn't"], 'Запрет — Don\'t + глагол.'),
      drill('"Let\'s ___ a break."', 'take', ['to take', 'taking', 'takes'], 'После let\'s — глагол без to.'),
      drill('"___ the window, please. It\'s cold."', 'Close', ['Closing', 'To close', 'You closing'], 'Просьба — голый глагол.'),
      drill('"Давай начнём" — ?', "Let's start.", ["Let's to start.", "Let's starting.", 'Lets we start.'], 'Let\'s + глагол.'),
      drill('"Don\'t ___ late!"', 'be', ['are', 'is', 'being'], 'После don\'t — be (не are).')
    ]),

  // ---------------------------------------------------------------- A2
  T('en-past-simple', 'Tenses', 'A2', 'Past Simple: was/were and -ed / irregular verbs', 'Прошедшее время для законченных действий.',
    [
      ['explanation', 'Past Simple — законченное действие в прошлом, часто с yesterday, last week, in 2020, ago. Правильные глаголы + -ed (worked, played), неправильные — своя форма (go → went, have → had, buy → bought). To be в прошлом: was (I/he/she/it), were (you/we/they). Вопрос и отрицание — через did, и глагол возвращается в начальную форму: Did you go? I didn\'t go.'],
      ['example', 'I watched a film yesterday.\nWe went to the mountains last weekend.\nShe was tired. They were at home.\nDid you call him? — No, I didn\'t.'],
      ['common_mistake', '«Did you went?», «I didn\'t saw» → Did you go? I didn\'t see — после did глагол без прошедшей формы. И «I was go» → I went.']
    ],
    [
      rule('Формы', null,
        { headers: ['', 'Правильный', 'Неправильный', 'to be'], rows: [['+', 'I worked', 'I went', 'I was / we were'], ['−', "I didn't work", "I didn't go", "I wasn't / we weren't"], ['?', 'Did you work?', 'Did you go?', 'Were you…?']] },
        [ex('I bought a new phone last month.', 'Я купил новый телефон в прошлом месяце.')],
        'в русском прошедшее меняется по роду (пошёл/пошла), в английском — одна форма для всех лиц (кроме was/were).'),
      rule('Частые неправильные глаголы', null,
        { headers: ['Глагол', 'Прошедшее'], rows: [['go', 'went'], ['have', 'had'], ['do', 'did'], ['make', 'made'], ['get', 'got'], ['see', 'saw'], ['buy', 'bought'], ['think', 'thought'], ['tell', 'told'], ['come', 'came']] },
        [], null)
    ],
    [
      drill('"I ___ to the gym yesterday."', 'went', ['go', 'goed', 'was go'], 'Go — неправильный: went.'),
      drill('"Did you ___ the email?"', 'send', ['sent', 'sended', 'sending'], 'После did — начальная форма.'),
      drill('"We ___ at home last night."', 'were', ['was', 'are', 'did'], 'We → were.'),
      drill('"She ___ like the film."', "didn't", ["doesn't", "wasn't", 'not'], 'Отрицание в прошлом — didn\'t + глагол.'),
      drill('"They ___ a new office two years ago."', 'opened', ['open', 'opens', 'have opened'], 'Законченное, «два года назад» → Past Simple: opened.')
    ]),

  T('en-past-continuous', 'Tenses', 'A2', 'Past Continuous', 'Действие, которое длилось в какой-то момент прошлого.',
    [
      ['explanation', 'Past Continuous = was/were + глагол-ing. Показывает процесс в прошлом: At 8 pm I was cooking. Часто вместе с Past Simple: длинное действие (Continuous) прерывается коротким (Simple) — I was driving when you called.'],
      ['example', 'What were you doing at ten?\nShe was working when the lights went out.\nWe were talking about you.'],
      ['common_mistake', '«When you called, I cooked» (звучит как «я начал готовить после звонка») → I was cooking. И «I was cook» → I was cooking.']
    ],
    [
      rule('Форма и пара с Past Simple', null,
        { headers: ['Длилось (фон)', 'Случилось (событие)'], rows: [['I was walking home', 'when it started to rain.'], ['They were watching TV', 'when I came in.']] },
        [ex('I was sleeping when you called.', 'Я спал, когда ты позвонил.')],
        'в русском это различие передаёт вид глагола (спал / поспал), в английском — время.')
    ],
    [
      drill('"At 9 pm yesterday I ___ dinner."', 'was cooking', ['cooked', 'cook', 'were cooking'], 'Процесс в момент прошлого: was + ing.'),
      drill('"I was driving when you ___."', 'called', ['were calling', 'call', 'was calling'], 'Короткое событие прерывает — Past Simple.'),
      drill('"They ___ about the project."', 'were talking', ['was talking', 'talking', 'were talk'], 'They → were + ing.'),
      drill('"What ___ you doing at ten?"', 'were', ['did', 'was', 'are'], 'Вопрос Past Continuous: were you doing.'),
      drill('"She ___ when the phone rang."', 'was sleeping', ['slept', 'sleeps', 'was sleep'], 'Длительное фоновое действие.')
    ]),

  T('en-going-to', 'Tenses', 'A2', 'Be going to: планы и предсказания', 'Как говорить о намерениях и о том, что вот-вот произойдёт.',
    [
      ['explanation', 'Be going to + глагол — уже решённый план (I\'m going to learn Spanish) или предсказание по признакам (Look at the clouds — it\'s going to rain). Решение в момент речи обычно с will: I\'ll call you back.'],
      ['example', 'We\'re going to launch a new campaign.\nAre you going to watch the stream?\nShe isn\'t going to come.\nCareful — you\'re going to fall!'],
      ['common_mistake', 'Пропуск to be: «I going to buy» → I\'m going to buy. И «I\'m going to the cinema tomorrow» (это поездка) vs «I\'m going to watch a film» (план) — оба верны, но не путай going to + место и going to + глагол.']
    ],
    [
      rule('Форма', null,
        { headers: ['', 'Форма'], rows: [['+', "am/is/are going to + глагол"], ['−', "am/is/are not going to + глагол"], ['?', 'Am/Is/Are + подл. + going to…?']] },
        [ex("I'm going to post the video tonight.", 'Я собираюсь выложить видео сегодня вечером.')],
        'похоже на русское «собираюсь» — но в английском обязательно am/is/are перед going.'),
      rule('going to или will', null,
        { headers: ['going to', 'will'], rows: [['план решён заранее', 'решение прямо сейчас'], ['видно, что произойдёт', 'мнение, обещание']] },
        [ex("— The phone's ringing. — I'll answer it.", '— Телефон звонит. — Я отвечу.')], null)
    ],
    [
      drill('"I ___ going to visit my parents."', 'am', ['— (ничего)', 'is', 'do'], 'Перед going to нужен am/is/are.'),
      drill('"Look at those clouds! It ___ rain."', 'is going to', ['will to', 'goes to', 'going'], 'Предсказание по признакам: is going to.'),
      drill('"— I\'m thirsty. — Wait, I ___ get you some water."', "'ll", ["'m going to", 'am', 'go to'], 'Решение в момент речи — will.'),
      drill('"___ you going to watch the stream?"', 'Are', ['Do', 'Will', 'Is'], 'Вопрос: Are you going to…?'),
      drill('"We are going to ___ a new office."', 'open', ['opening', 'opened', 'to open'], 'После going to — начальная форма.')
    ]),

  T('en-present-perfect-intro', 'Tenses', 'A2', 'Present Perfect: ever, never, just, already', 'Первое знакомство: опыт и только что случившееся.',
    [
      ['explanation', 'Present Perfect = have/has + третья форма глагола (done, been, seen). На уровне A2 — две главные ситуации: опыт в жизни без указания когда (Have you ever been to London? I\'ve never tried sushi) и только что случившееся (I\'ve just finished, She has already left). Если есть точное время в прошлом (yesterday, in 2020) — Past Simple.'],
      ['example', 'I\'ve visited Dubai twice.\nHave you ever met a famous person?\nHe has just called.\nWe haven\'t finished yet.'],
      ['common_mistake', '«I have been in London last year» → I was in London last year (есть точное время). И «She have done» → She has done.']
    ],
    [
      rule('Форма', null,
        { headers: ['', 'Форма'], rows: [['+', 'have/has + V3 (done, seen, been)'], ['−', "haven't / hasn't + V3"], ['?', 'Have/Has + подл. + V3?']] },
        [ex("I've never been to the US.", 'Я никогда не был в США.')],
        'в русском такого времени нет — «я был в Лондоне» может быть и Perfect, и Past; решает, есть ли конкретное «когда».'),
      rule('Сигнальные слова и позиция', 'ever, never, just, already — между have и глаголом; yet — в конце.',
        { headers: ['Слово', 'Пример'], rows: [['ever', 'Have you ever…?'], ['never', "I've never…"], ['just', "I've just…"], ['already', "She's already…"], ['yet', "Not yet. / Have you finished yet?"]] },
        [], null)
    ],
    [
      drill('"Have you ever ___ to the US?"', 'been', ['was', 'be', 'went'], 'Опыт: have + been.'),
      drill('"I ___ never tried sushi."', 'have', ['has', 'am', 'did'], 'I → have.'),
      drill('"I ___ in Dubai in 2022."', 'was', ['have been', 'has been', 'am'], 'Есть точное время (2022) → Past Simple.'),
      drill('"She has just ___ the report."', 'sent', ['send', 'sended', 'sending'], 'Has + третья форма: sent.'),
      drill('"We haven\'t finished ___."', 'yet', ['already', 'just', 'ever'], 'В отрицании в конце — yet.')
    ]),

  T('en-comparatives-superlatives', 'Comparisons', 'A2', 'Comparatives and superlatives', 'Сравнение: больше, лучше, самый.',
    [
      ['explanation', 'Короткие прилагательные: +er / the +est (cheap → cheaper → the cheapest). Длинные (2+ слога, кроме -y): more / the most (expensive → more expensive → the most expensive). На -y: easy → easier → the easiest. Неправильные: good → better → the best, bad → worse → the worst, far → further. Сравнение — со словом than: cheaper than.'],
      ['example', 'This laptop is faster than mine.\nAlmaty is bigger than Shymkent.\nIt\'s the most popular video on the channel.\nToday is better than yesterday.'],
      ['common_mistake', '«more cheap», «more better», «the most biggest» → cheaper, better, the biggest. И «than» путают с «then»: bigger than (не then).']
    ],
    [
      rule('Как образуется', null,
        { headers: ['Тип', 'Сравн.', 'Превосх.'], rows: [['short: cheap', 'cheaper', 'the cheapest'], ['согл. удваивается: big', 'bigger', 'the biggest'], ['-y: easy', 'easier', 'the easiest'], ['long: expensive', 'more expensive', 'the most expensive'], ['good / bad', 'better / worse', 'the best / the worst']] },
        [ex('This is the best offer.', 'Это лучшее предложение.')],
        'в русском «более дешёвый» и «дешевле» — оба нормальны, в английском «more cheap» ошибка: короткие слова — только с -er.'),
      rule('than и the', 'Сравниваем двоих — than; выделяем одного из группы — the + -est/most.', null,
        [ex('She is taller than her brother.', 'Она выше брата.'), ex('He is the tallest in the team.', 'Он самый высокий в команде.')], null)
    ],
    [
      drill('"This phone is ___ than that one."', 'cheaper', ['more cheap', 'cheapest', 'more cheaper'], 'Короткое слово: cheaper.'),
      drill('"It\'s the ___ hotel in the city."', 'most expensive', ['expensivest', 'more expensive', 'most expensivest'], 'Длинное слово: the most expensive.'),
      drill('"Today is ___ than yesterday."', 'better', ['more good', 'gooder', 'best'], 'Good → better.'),
      drill('"Almaty is bigger ___ Astana."', 'than', ['then', 'that', 'as'], 'Сравнение — than.'),
      drill('"This is the ___ day of my life!"', 'happiest', ['most happy', 'happyest', 'more happy'], 'happy → the happiest (y → i).')
    ]),

  T('en-quantifiers', 'Quantity', 'A2', 'Some / any, much / many, a lot of', 'Как говорить о количестве; исчисляемые и неисчисляемые.',
    [
      ['explanation', 'Исчисляемое можно посчитать (one apple, two apples), неисчисляемое — нет (water, money, information, advice, news). Some — в утверждениях (I need some help), any — в вопросах и отрицаниях (Do you have any questions? There isn\'t any milk). Many — с исчисляемыми (many people), much — с неисчисляемыми (much time), a lot of — с обоими и звучит естественнее в утверждениях.'],
      ['example', 'We have a lot of clients.\nHow many people are coming?\nHow much does it cost?\nI don\'t have much time.\nCan I have some water?'],
      ['common_mistake', '«How many money», «an information», «advices», «informations» → How much money, some information, some advice. И «I don\'t have some time» → any.']
    ],
    [
      rule('much / many / a lot of', null,
        { headers: ['', 'Исчисляемые', 'Неисчисляемые'], rows: [['сколько?', 'How many…?', 'How much…?'], ['много (вопрос, −)', 'many', 'much'], ['много (+)', 'a lot of', 'a lot of'], ['немного', 'a few', 'a little']] },
        [ex('How many videos did you post?', 'Сколько видео ты выложил?'), ex("There isn't much traffic today.", 'Сегодня мало машин.')],
        'information, advice, news, money — в русском иногда исчисляемые («советы», «новости»), в английском — нет: some advice, the news is…'),
      rule('some / any', null,
        { headers: ['Где', 'Слово'], rows: [['утверждение', 'some'], ['вопрос', 'any (some — в просьбах и предложениях)'], ['отрицание', 'any']] },
        [ex('Would you like some tea?', 'Хотите чаю?')], null)
    ],
    [
      drill('"How ___ money do you need?"', 'much', ['many', 'lot', 'few'], 'Money неисчисляемое: how much.'),
      drill('"How ___ people came?"', 'many', ['much', 'lot of', 'little'], 'People исчисляемые: how many.'),
      drill('"Do you have ___ questions?"', 'any', ['some', 'much', 'a'], 'Вопрос — any.'),
      drill('"Can you give me some ___?"', 'advice', ['advices', 'an advice', 'advicees'], 'Advice неисчисляемое: some advice.'),
      drill('"There isn\'t ___ milk left."', 'any', ['some', 'many', 'no'], 'Отрицание — any.')
    ]),

  T('en-adverbs-frequency', 'Agreement & word order', 'A2', 'Adverbs of frequency: always, usually, never', 'Как часто — и куда ставить это слово.',
    [
      ['explanation', 'Always, usually, often, sometimes, rarely, never ставятся перед основным глаголом (I usually work from home), но после to be (She is always late). С помощником — между ним и глаголом (I don\'t usually eat breakfast, Have you ever…).'],
      ['example', 'I always check my email in the morning.\nHe is never on time.\nWe sometimes stream on Sundays.\nDo you often travel?'],
      ['common_mistake', '«I go always to the gym» → I always go. «She always is late» → She is always late. И двойное отрицание: «I don\'t never…» → I never… / I don\'t ever…']
    ],
    [
      rule('Позиция', null,
        { headers: ['Случай', 'Пример'], rows: [['перед обычным глаголом', 'I usually drink tea.'], ['после am/is/are', "He's always busy."], ['между помощником и глаголом', "I don't often go out."]] },
        [ex('She never eats meat.', 'Она никогда не ест мясо.')],
        'в русском «я всегда хожу» и «хожу я всегда» — оба возможны; в английском позиция фиксированная.'),
      rule('Шкала', null,
        { headers: ['Слово', '≈ %'], rows: [['always', '100'], ['usually', '80'], ['often', '60'], ['sometimes', '40'], ['rarely', '10'], ['never', '0']] },
        [], 'never уже отрицательное — с ним не нужен don\'t.')
    ],
    [
      drill('Выбери правильный порядок:', 'I always go to the gym on Monday.', ['I go always to the gym on Monday.', 'Always I go to the gym on Monday.', 'I go to the gym always on Monday.'], 'Перед основным глаголом: always go.'),
      drill('"She ___ late."', 'is always', ['always is', 'always', 'always be'], 'С to be — после него: is always.'),
      drill('"I ___ eat meat."', 'never', ["don't never", 'not never', 'no'], 'Never уже отрицание — без don\'t.'),
      drill('"Do you ___ travel for work?"', 'often', ['ever often', 'are often', 'oftenly'], 'Между помощником и глаголом: Do you often travel?'),
      drill('"He ___ checks his phone during meetings."', 'sometimes', ['sometime', 'some times', 'is sometimes'], 'Sometimes (одним словом) перед глаголом.')
    ])
];

function seed() {
  const existsStmt = db.prepare('SELECT id FROM theory_topics WHERE slug = ?');
  const minOrder = db.prepare("SELECT COALESCE(MIN(order_index), 0) AS m FROM theory_topics WHERE language = 'en'").get().m;
  const insertTopic = db.prepare(
    `INSERT INTO theory_topics (language, slug, title, level, category, order_index, summary)
     VALUES ('en', @slug, @title, @level, @category, @order_index, @summary)`
  );
  const insertSection = db.prepare('INSERT INTO theory_sections (topic_id, section_type, content, order_index) VALUES (?, ?, ?, ?)');
  const insertRule = db.prepare(
    'INSERT INTO theory_rules (topic_id, order_index, title, body, table_json, examples_json, compare_note) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  const insertDrill = db.prepare(
    'INSERT INTO theory_drills (topic_id, prompt, correct_answer, distractors, explanation, position) VALUES (?, ?, ?, ?, ?, ?)'
  );

  let inserted = 0;
  let drills = 0;
  const skipped = [];
  db.transaction(() => {
    // Below every existing English topic, keeping this file's order.
    let order = minOrder - TOPICS.length - 1;
    for (const topic of TOPICS) {
      order += 1;
      if (existsStmt.get(topic.slug)) {
        skipped.push(topic.slug);
        continue;
      }
      const { lastInsertRowid: topicId } = insertTopic.run({ ...topic, order_index: order });
      topic.sections.forEach(([type, content], i) => insertSection.run(topicId, type, content, i));
      topic.rules.forEach((r, i) =>
        insertRule.run(topicId, i, r.title, r.body, r.table ? JSON.stringify(r.table) : null, r.examples?.length ? JSON.stringify(r.examples) : null, r.compare)
      );
      topic.drills.forEach((d, i) => {
        insertDrill.run(topicId, d.prompt, d.correct, JSON.stringify(d.distractors), d.explanation, i);
        drills += 1;
      });
      inserted += 1;
    }
  })();

  console.log(`Inserted ${inserted} English A1/A2 grammar topics with ${drills} drills (${TOPICS.length} candidates, ${skipped.length} already existed).`);
  if (skipped.length > 0) console.log('Skipped (already in DB):', skipped);
}

seed();
