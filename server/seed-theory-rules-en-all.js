// «Законы и формы» (theory_rules) — all English reference topics
// (2026-09-27). Content is original, cross-checked against the existing
// explanation/example sections for the same topics, not copied from any
// external source.
import { db } from './db/index.js';

const RULES = {
  'en-present-perfect-vs-past-simple': [
    {
      title: 'Главный вопрос — не «давно», а «важен ли результат»',
      body: 'Past Simple закрывает момент в прошлом. Present Perfect оставляет его открытым: важен результат сейчас, а не сам момент действия.',
      table: {
        headers: ['Вопрос', 'Past Simple', 'Present Perfect'],
        rows: [
          ['Момент назван?', 'да (или подразумевается)', 'нет, момент не важен'],
          ['Что важно', 'сам факт в прошлом', 'результат сейчас'],
          ['Структура', 'V2 / V-ed', 'have/has + V3']
        ]
      },
      examples: [
        { text: 'I finished the report yesterday.', translation: 'Просто факт из прошлого, время названо.' },
        { text: 'I have finished the report.', translation: 'Отчёт готов — важен результат.' }
      ],
      compare_note: 'в русском оба варианта звучат как «я закончил отчёт» — разница есть только в английском, поэтому её приходится держать в голове отдельно от перевода.'
    },
    {
      title: 'Маркер времени решает всё',
      body: 'Как только называется конкретный момент (yesterday, in 2020, last week, at 5pm), Present Perfect автоматически становится невозможным.',
      table: {
        headers: ['Маркер времени', 'Разрешённое время'],
        rows: [
          ['yesterday, last week, in 2020, at 5pm', 'только Past Simple'],
          ['ever, never, just, already, yet, so far', 'обычно Present Perfect']
        ]
      },
      examples: [
        { text: 'I saw him yesterday.', translation: 'верно — конкретный момент' },
        { text: 'Have you ever been to Kazakhstan?', translation: 'верно — опыт без привязки к моменту' }
      ],
      compare_note: 'ошибка "I have seen him yesterday" — частая калька с языков без этого различия; в русском такого фильтра по словам-маркерам просто нет.'
    }
  ],

  'en-conditionals': [
    {
      title: 'Четыре типа по структуре',
      body: 'Тип определяется парой времён «if-часть / главная часть», а не смыслом самим по себе — сначала смотрим на грамматику, потом на то, насколько реалистично условие.',
      table: {
        headers: ['Тип', 'If-часть', 'Главная часть', 'Смысл'],
        rows: [
          ['0', 'present simple', 'present simple', 'всегда так (общая истина)'],
          ['1', 'present simple', 'will + base', 'реально возможно в будущем'],
          ['2', 'past simple', 'would + base', 'гипотеза о настоящем/будущем'],
          ['3', 'past perfect', 'would have + V3', 'прошлое, уже нельзя изменить']
        ]
      },
      examples: [
        { text: 'If you heat ice, it melts.', translation: 'Тип 0 — всегда так.' },
        { text: 'If I had more free time, I would learn Kazakh faster.', translation: 'Тип 2 — гипотеза о текущей жизни.' }
      ],
      compare_note: 'в русском все типы условия строятся почти одинаково («если... то...»), английский жёстко привязывает грамматическое время к степени реальности условия.'
    },
    {
      title: '2 и 3 типы — разное время, а не разная «сила» условия',
      body: 'Оба типа гипотетические, но второй — про настоящее/будущее (альтернатива всё ещё теоретически возможна), третий — про прошлое (уже физически нельзя изменить).',
      table: {
        headers: ['Тип', 'К какому времени относится', 'Пример'],
        rows: [
          ['2', 'настоящее/будущее', 'If I had more free time, I would learn faster.'],
          ['3', 'прошлое', 'If I had started earlier, I would have finished by now.']
        ]
      },
      examples: [
        { text: 'If I had more free time, I would learn Kazakh faster.', translation: 'сейчас у меня нет столько времени' },
        { text: 'If I had started earlier, I would have finished by now.', translation: 'то время уже прошло, не изменить' }
      ],
      compare_note: 'в русском разница передаётся только контекстом («если бы у меня было время» может значить и то, и другое) — в английском время в самом предложении убирает двусмысленность.'
    },
    {
      title: 'После if — никогда would',
      body: 'В придаточном с if используется простое время (present или past), а would/would have остаётся только в главном предложении.',
      table: {
        headers: ['Неверно', 'Верно'],
        rows: [
          ['If I would have known...', 'If I had known...'],
          ['If she would come...', 'If she came...']
        ]
      },
      examples: [
        { text: 'If I had known, I would have called you.', translation: 'верно' },
        { text: 'If I would have known, I would have called you.', translation: 'неверно' }
      ],
      compare_note: 'в русском «если бы» и «бы» во второй части используют одну и ту же частицу «бы» дважды — это и провоцирует кальку "if I would have"; в английском они распределены по-разному.'
    }
  ],

  'en-phrasal-verbs-work': [
    {
      title: 'Про работу: задачи и процессы',
      body: 'Эти фразовые глаголы часто встречаются в переписке и разговорах про задачи, дедлайны и рабочие процессы.',
      table: {
        headers: ['Фразовый глагол', 'Значение', 'Пример'],
        rows: [
          ['take on', 'взять на себя (доп. обязанности)', 'I took on a new project this month.'],
          ['chase up', 'напомнить/поторопить с чем-то', 'Can you chase up the client for a reply?'],
          ['run something by someone', 'обсудить вкратце, спросить мнение', 'Let me run this by my manager first.'],
          ['sort out', 'разобраться, уладить', 'We sorted out the billing issue.'],
          ['wrap up', 'завершить', "Let's wrap up the meeting."],
          ['burn out', 'перегореть от переработки', 'She burned out after months of overtime.']
        ]
      },
      examples: [
        { text: "I'll chase up the invoice tomorrow.", translation: 'Завтра напомню про счёт.' },
        { text: "Let's wrap up and go home.", translation: 'Давайте закончим и пойдём домой.' }
      ],
      compare_note: 'в русском такие оттенки обычно передаются отдельными глаголами («напомнить», «уладить»), в английском — сочетанием глагол + частица, которое нужно запоминать целиком.'
    }
  ],

  'en-phrasal-verbs-relationships': [
    {
      title: 'Про отношения: от знакомства до расставания',
      body: 'Эта группа описывает динамику отношений между людьми — как они сближаются, ссорятся и расходятся.',
      table: {
        headers: ['Фразовый глагол', 'Значение', 'Пример'],
        rows: [
          ['hit it off', 'сразу поладить с кем-то', 'We hit it off right away.'],
          ['fall for', 'влюбиться / попасться на обман', "He fell for her instantly. / Don't fall for that trick."],
          ['make up', 'помириться', 'They had a fight but made up the next day.'],
          ['break up', 'расстаться', 'They broke up last month.'],
          ['grow apart', 'постепенно отдалиться друг от друга', 'Old friends sometimes grow apart.'],
          ['look up to', 'уважать, восхищаться кем-то', "I've always looked up to my older brother."]
        ]
      },
      examples: [
        { text: 'We fell for each other quickly.', translation: 'Мы быстро влюбились друг в друга.' },
        { text: 'They made up after the argument.', translation: 'Они помирились после ссоры.' }
      ],
      compare_note: '"fall for" — двузначный (влюбиться ИЛИ попасться на обман), контекст всегда снимает двусмысленность; в русском для этого нужны два разных глагола.'
    }
  ],

  'en-phrasal-verbs-daily-life': [
    {
      title: 'Про повседневность',
      body: 'Эти фразовые глаголы касаются бытовых ситуаций, которые случаются почти каждый день.',
      table: {
        headers: ['Фразовый глагол', 'Значение', 'Пример'],
        rows: [
          ['run out of', 'закончиться (о запасах)', 'We ran out of milk.'],
          ['put off', 'отложить', "I keep putting off my dentist appointment."],
          ['look after', 'присматривать за кем-то/чем-то', 'Can you look after my cat this weekend?'],
          ['get by', 'перебиваться, справляться', 'We get by on a tight budget.'],
          ['catch up on', 'наверстать упущенное', 'I need to catch up on sleep.'],
          ['drop by', 'заскочить ненадолго', 'I might drop by after work.']
        ]
      },
      examples: [
        { text: "We've run out of coffee.", translation: 'У нас закончился кофе.' },
        { text: "I'll drop by tomorrow.", translation: 'Я заскочу завтра.' }
      ],
      compare_note: '"run out of" всегда с "of" перед объектом (run out of milk), тогда как "put off" переходный без предлога (put off the meeting) — стоит запоминать глагол вместе с его типовой конструкцией, а не только частицу.'
    }
  ],

  'en-reported-speech': [
    {
      title: 'Сдвиг времени назад (backshift)',
      body: 'Если глагол вступления стоит в прошедшем (said, told), время в придаточном обычно сдвигается на один шаг назад.',
      table: {
        headers: ['Прямая речь', 'Косвенная речь'],
        rows: [
          ['present simple', 'past simple'],
          ['present continuous', 'past continuous'],
          ['past simple', 'past perfect'],
          ['will', 'would'],
          ['can', 'could'],
          ['must (обязательство)', 'had to']
        ]
      },
      examples: [
        { text: '"I am tired," she said. → She said she was tired.', translation: 'настоящее → прошедшее' },
        { text: '"I will call you," he said. → He said he would call me.', translation: 'will → would' }
      ],
      compare_note: 'в русском время в косвенной речи не сдвигается вообще («она сказала, что устала» — то же время, что и в прямой речи «я устала»), поэтому backshift нужно держать в голове как отдельное правило, не переводить дословно.'
    },
    {
      title: 'Слова времени и места тоже сдвигаются',
      body: 'Слова, привязанные к моменту речи, меняются вместе со временем — иначе получится противоречие («вчера» из прошлой недели не может остаться «вчера» сегодня).',
      table: {
        headers: ['Прямая речь', 'Косвенная речь'],
        rows: [
          ['today', 'that day'],
          ['tomorrow', 'the next day'],
          ['yesterday', 'the day before'],
          ['here', 'there'],
          ['this', 'that']
        ]
      },
      examples: [
        { text: '"I saw him yesterday," she said. → She said she had seen him the day before.', translation: '' },
        { text: '"I will call you tomorrow." → He said he would call the next day.', translation: '' }
      ],
      compare_note: 'в русском такие слова обычно остаются как есть — прямой перевод не подсказывает нужную замену, это нужно помнить отдельным списком.'
    },
    {
      title: 'Когда backshift НЕ применяется',
      body: 'Если пересказываемое утверждение — общая истина или всё ещё актуально прямо сейчас, время можно оставить без изменений.',
      table: {
        headers: ['Ситуация', 'Пример'],
        rows: [
          ['общая истина', 'He said the Earth goes round the Sun. (не went)'],
          ['всё ещё верно сейчас', 'She said she lives in Almaty. (если это по-прежнему так)']
        ]
      },
      examples: [
        { text: 'He said the Earth goes round the Sun.', translation: 'Он сказал, что Земля вращается вокруг Солнца.' },
        { text: 'She said she lives in Almaty.', translation: 'Она сказала, что живёт в Алматы (и сейчас тоже).' }
      ],
      compare_note: 'ещё одна частая ошибка — сдвигать модальный глагол, но забывать про основной («she said she can swim» вместо «could swim»), и наоборот; проверяйте оба слова в паре, не только одно из них.'
    }
  ],

  'en-confused-word-pairs': [
    {
      title: 'Путаемые пары слов',
      body: 'Эти пары различаются написанием или частью речи, но звучат похоже или переводятся одним и тем же русским словом — из-за этого их путают даже на хорошем уровне.',
      table: {
        headers: ['Слово', 'Часть речи / значение', 'Пример'],
        rows: [
          ['affect', 'глагол — влиять', 'The weather affects my mood.'],
          ['effect', 'существительное — эффект, результат', 'The effect was huge.'],
          ['its', 'притяжательное (его/её, без апострофа)', 'The dog wagged its tail.'],
          ["it's", 'сокращение it is / it has', "It's raining."],
          ["who's", 'сокращение who is / who has', "Who's coming?"],
          ['whose', 'притяжательное (чей)', 'Whose bag is this?'],
          ['then', 'тогда, затем', 'First we ate, then we left.'],
          ['than', 'сравнение (чем)', 'Better late than never.'],
          ['advice', 'существительное, неисчисляемое', 'Can you give me some advice?'],
          ['advise', 'глагол', 'I advise you to wait.']
        ]
      },
      examples: [
        { text: 'Their house is there — they’re proud of it.', translation: 'Их дом там — они гордятся им.' }
      ],
      compare_note: 'в русском написание таких слов обычно однозначно подсказывает смысл; в английском одинаковое звучание разных слов (its/it\'s, who\'s/whose, then/than) создаёт ловушку, которой в русском просто нет.'
    },
    {
      title: 'Апостроф — не притяжательность',
      body: 'В "it\'s" и "who\'s" апостроф означает сокращение (is/has), а не принадлежность — в отличие от обычных существительных, где апостроф-s как раз показывает притяжательность.',
      table: {
        headers: ['Слово', 'Апостроф значит'],
        rows: [
          ["it's", 'it is / it has (сокращение)'],
          ['its', 'ничего — просто притяжательное, без апострофа'],
          ["John's book", 'принадлежность (у обычных существительных)']
        ]
      },
      examples: [
        { text: "It's raining, and the dog wagged its tail.", translation: 'Идёт дождь, и собака помахала хвостом.' },
        { text: "John's book is on the table.", translation: 'Книга Джона на столе.' }
      ],
      compare_note: 'это одна из самых частых ошибок даже у носителей языка — правило одно и то же для всех уровней, стоит просто зазубрить пару "it\'s = it is/has, its = притяжательное".'
    }
  ],

  'en-modals-deduction-politeness': [
    {
      title: 'Предположения о прошлом',
      body: 'Для предположения о прошлом нужна конструкция modal + have + past participle — просто модальный глагол без have сюда не подходит.',
      table: {
        headers: ['Форма', 'Степень уверенности', 'Пример'],
        rows: [
          ['must have + V3', 'уверенное предположение', 'He must have left already.'],
          ['could have / might have + V3', 'возможное, не точное', 'She could have forgotten.'],
          ["can't have + V3", 'уверенное отрицание', "He can't have said that."]
        ]
      },
      examples: [
        { text: 'The lights are off — they must have left.', translation: 'Свет выключен, они, должно быть, ушли.' },
        { text: "He can't have finished already, it's only been five minutes.", translation: 'Не может быть, что он уже закончил.' }
      ],
      compare_note: 'частая ошибка — "he must left" вместо "he must have left": обязательно нужен вспомогательный have перед причастием, иначе конструкция не работает.'
    },
    {
      title: 'Вежливые просьбы уровня B2',
      body: 'Прямое "Can you...?" звучит нормально, но на B2 уместнее более мягкие формулы — особенно в рабочей переписке или с незнакомыми людьми.',
      table: {
        headers: ['Уровень вежливости', 'Формула', 'Пример'],
        rows: [
          ['нейтрально', 'Can you...?', 'Can you close the window?'],
          ['вежливее', 'Could you possibly...?', 'Could you possibly close the window?'],
          ['ещё мягче', 'Would you mind + -ing?', 'Would you mind closing the window?'],
          ['самое мягкое', 'I was wondering if you could...', 'I was wondering if you could help me.']
        ]
      },
      examples: [
        { text: 'Would you mind closing the window?', translation: 'Не могли бы вы закрыть окно?' },
        { text: 'I was wondering if you could send it today.', translation: 'Я хотел бы спросить, не могли бы вы отправить это сегодня.' }
      ],
      compare_note: 'в русском вежливость обычно передаётся интонацией и словом «не могли бы вы» — в английском на этом уровне есть целая лестница формул с разной степенью мягкости.'
    }
  ],

  'en-past-perfect': [
    {
      title: 'Формула и роль',
      body: 'Past Perfect (had + past participle) показывает действие, завершившееся ДО другого момента в прошлом — нужен, когда важен порядок двух прошедших событий.',
      table: {
        headers: ['Событие', 'Время', 'Пример'],
        rows: [
          ['более раннее', 'Past Perfect (had + V3)', 'the meeting had already started'],
          ['более позднее (точка отсчёта)', 'Past Simple', 'when I arrived']
        ]
      },
      examples: [
        { text: 'When I arrived, the meeting had already started.', translation: 'Встреча началась раньше моего прихода.' },
        { text: 'She had finished the report before her manager asked for it.', translation: 'Отчёт был готов раньше, чем его попросили.' }
      ],
      compare_note: 'в русском порядок событий часто ясен просто из слов «уже», «к тому времени» при одном и том же прошедшем времени глагола; в английском это выражено отдельной грамматической формой.'
    },
    {
      title: 'Сигнальные слова',
      body: 'Определённые слова в предложении почти всегда указывают, что нужен Past Perfect, а не просто Past Simple.',
      table: {
        headers: ['Слово-сигнал', 'Пример'],
        rows: [
          ['already (к тому моменту)', 'The meeting had already started.'],
          ['before', 'She had finished before he asked.'],
          ['by the time', 'By the time I arrived, they had left.']
        ]
      },
      examples: [
        { text: 'By the time we got there, the film had started.', translation: 'К тому времени, как мы приехали, фильм уже начался.' }
      ],
      compare_note: 'частая ошибка — использовать Past Simple для обоих событий: "When I arrived, the meeting started" звучит так, будто встреча началась в момент прихода, а не раньше.'
    }
  ],

  'en-future-forms': [
    {
      title: 'Три способа говорить о будущем',
      body: 'Выбор формы зависит от того, когда принято решение и насколько оно уже конкретно.',
      table: {
        headers: ['Форма', 'Когда используется', 'Пример'],
        rows: [
          ['will', 'решение в момент речи, предсказание без доказательств', 'I think it will rain.'],
          ['going to', 'решение принято заранее, или видны признаки', "It's going to rain — look at the clouds."],
          ['present continuous', 'уже запланировано, договорено, конкретное время', "I'm meeting him at 5pm."]
        ]
      },
      examples: [
        { text: "Look at those clouds, it's going to rain.", translation: 'Видно по признакам — вот-вот пойдёт дождь.' },
        { text: "I'm meeting him at 5pm.", translation: 'Уже договорено на 5 вечера.' }
      ],
      compare_note: 'в русском все три ситуации обычно передаются одним будущим временем («пойдёт дождь», «встречаюсь в пять») — в английском форма сама сообщает, насколько решение спонтанно или заранее спланировано.'
    },
    {
      title: 'Will не для готовых планов',
      body: 'Will звучит так, будто решение принимается прямо сейчас — для уже согласованного плана с конкретным временем это неестественно.',
      table: {
        headers: ['Ситуация', 'Естественная форма', 'Неестественно'],
        rows: [
          ['план уже согласован', 'I\'m meeting him at 5pm tomorrow.', 'I will meet him at 5pm tomorrow.']
        ]
      },
      examples: [
        { text: "I'm flying to Almaty next week.", translation: 'Уже куплен билет / решено заранее.' }
      ],
      compare_note: 'в русском между «я встречусь» и «я встречаюсь» разница едва заметна; в английском выбор формы прямо сигнализирует слушателю, насколько план твёрдый.'
    }
  ],

  'en-perfect-continuous': [
    {
      title: 'Акцент на процессе, а не на результате',
      body: 'Perfect Continuous (have/had + been + -ing) подчёркивает длительность действия, ведущего к результату — сам результат при этом не в фокусе.',
      table: {
        headers: ['Форма', 'Фокус', 'Пример'],
        rows: [
          ['Present Perfect', 'результат', "I've written the report. (готово)"],
          ['Present Perfect Continuous', 'процесс, который вёл к результату', "I've been writing the report all day. (акцент на процессе)"]
        ]
      },
      examples: [
        { text: "I've been working on this report all day.", translation: 'Я весь день работаю над отчётом.' },
        { text: 'She was tired because she had been running.', translation: 'Она устала, потому что бежала.' }
      ],
      compare_note: 'в русском несовершенный вид глагола («писал отчёт») передаёт что-то похожее на процесс, но без такой чёткой грамматической формы для связи с результатом сейчас.'
    },
    {
      title: 'Не со стативными глаголами',
      body: 'Глаголы состояния (know, believe, own, understand) не образуют Continuous-форм вообще, включая Perfect Continuous — там используется простой Perfect.',
      table: {
        headers: ['Неверно', 'Верно'],
        rows: [
          ['I have been knowing him for years.', 'I have known him for years.'],
          ['I have been believing that.', 'I have believed that.']
        ]
      },
      examples: [
        { text: "I've known him for years.", translation: 'Я знаю его много лет.' }
      ],
      compare_note: 'это то же правило, что запрещает "I am knowing" в Present Continuous — стативные глаголы просто не сочетаются с формой на -ing ни в одном времени.'
    }
  ],

  'en-articles-basics': [
    {
      title: 'Три варианта: a/an, the, нулевой',
      body: 'Выбор артикля — это выбор степени определённости, а не перевод отдельного слова.',
      table: {
        headers: ['Артикль', 'Когда используется', 'Пример'],
        rows: [
          ['a/an', 'впервые упомянутый, один из многих', 'I bought a book.'],
          ['the', 'конкретный, уже известный из контекста', 'The book was expensive.'],
          ['нулевой', 'неисчисляемые и множественное число в общем смысле', 'I like music.']
        ]
      },
      examples: [
        { text: 'I bought a book. The book was expensive.', translation: 'Купил книгу. Эта книга (уже конкретная) была дорогой.' },
        { text: 'I like music.', translation: 'Не «the music» — музыка вообще.' }
      ],
      compare_note: 'в русском артиклей нет вообще, поэтому решение приходится принимать заново для каждого существительного — интуиция из русского тут не подсказывает.'
    },
    {
      title: 'От первого упоминания ко второму',
      body: 'Классический паттерн: при первом упоминании — a/an (неопределённо), при повторном — the (уже известно, о чём речь).',
      table: {
        headers: ['Упоминание', 'Артикль', 'Пример'],
        rows: [
          ['первое', 'a/an', 'I saw a cat in the yard.'],
          ['повторное', 'the', 'The cat was black.']
        ]
      },
      examples: [
        { text: 'I saw a cat in the yard. The cat was black.', translation: 'Увидел кошку во дворе. Кошка была чёрной.' }
      ],
      compare_note: 'по-русски оба предложения просто скажут «кошка» без изменений — в английском повторное упоминание меняет артикль, это и есть сигнал «мы уже об этом говорили».'
    }
  ],

  'en-articles-common-mistakes': [
    {
      title: 'Артикль почти всегда обязателен',
      body: 'С исчисляемым существительным в единственном числе артикль обязателен почти всегда — даже если по-русски он «не нужен по смыслу».',
      table: {
        headers: ['Неверно', 'Верно'],
        rows: [
          ['I work in marketing agency.', 'I work at a marketing agency.'],
          ["She's engineer.", "She's an engineer."]
        ]
      },
      examples: [
        { text: 'I work at a marketing agency.', translation: 'Я работаю в маркетинговом агентстве.' },
        { text: "She's an engineer.", translation: 'Она инженер.' }
      ],
      compare_note: 'в русском профессия и место работы называются без артикля вообще («работаю в агентстве», «она инженер») — по-английски исчисляемое существительное без артикля почти всегда звучит как ошибка.'
    },
    {
      title: 'Неисчисляемые не берут a/an — никогда',
      body: 'Free time, information, advice и подобные слова неисчисляемые: артикль «a» с ними невозможен в принципе, даже если перед ними стоит прилагательное.',
      table: {
        headers: ['Неверно', 'Верно'],
        rows: [
          ['I have a free time today.', 'I have free time today.'],
          ['She gave me an useful advice.', 'She gave me useful advice.']
        ]
      },
      examples: [
        { text: 'I have free time today.', translation: 'У меня сегодня есть свободное время.' },
        { text: 'Can you give me some advice?', translation: 'Можешь дать мне совет?' }
      ],
      compare_note: 'в русском «время» и «совет» тоже не требуют артикля — но в русском это верно для ЛЮБОГО существительного, а в английском только для неисчисляемых конкретно.'
    }
  ],

  'en-prepositions-place-time': [
    {
      title: 'Место: at → in → on по масштабу',
      body: 'Три предлога места выстраиваются от самой точной точки до самого широкого пространства.',
      table: {
        headers: ['Предлог', 'Масштаб', 'Пример'],
        rows: [
          ['at', 'точка', 'at the office'],
          ['on', 'поверхность / линия (улица)', 'on the street'],
          ['in', 'внутри пространства', 'in the room, in a city']
        ]
      },
      examples: [
        { text: 'She lives in Almaty, on Abay street.', translation: 'Она живёт в Алматы, на улице Абая.' }
      ],
      compare_note: 'в русском «в», «на» тоже различают внутреннее пространство и поверхность («в комнате», «на улице») — здесь логика в целом похожа, ошибки чаще возникают именно с «at» (точка), которого в русском нет отдельным словом.'
    },
    {
      title: 'Время: at → on → in по длительности',
      body: 'Для времени та же логика от точного к широкому: точное время, день, более длинный период.',
      table: {
        headers: ['Предлог', 'Длительность', 'Пример'],
        rows: [
          ['at', 'точное время', 'at 5pm'],
          ['on', 'день / дата', 'on Monday'],
          ['in', 'месяц / год / более длинный период', 'in March, in 2024']
        ]
      },
      examples: [
        { text: "I'll see you at the office at 9am on Monday in March.", translation: 'Увидимся в офисе в 9 утра в понедельник в марте.' }
      ],
      compare_note: 'в русском для времени часто хватает одного предлога «в» («в 9 утра», «в понедельник», «в марте») — в английском выбор из трёх предлогов зависит от масштаба времени.'
    }
  ],

  'en-prepositions-work': [
    {
      title: 'at / for / in про работу',
      body: 'Три предлога про работу отвечают на разные вопросы: где физически, на кого, в какой сфере.',
      table: {
        headers: ['Предлог', 'Вопрос', 'Пример'],
        rows: [
          ['at a company', 'где физически работаешь', 'I work at a marketing agency.'],
          ['for a company', 'на кого (работодатель)', 'I work for a great company.'],
          ['in an industry/department', 'в какой сфере/отделе', 'I work in advertising.']
        ]
      },
      examples: [
        { text: 'She works in the marketing department.', translation: 'Она работает в отделе маркетинга.' }
      ],
      compare_note: 'русское «работаю в компании» подсказывает «in» по прямому переводу — но по-английски для конкретной организации типичнее «at», а «in» — для отрасли или отдела, не для самой компании.'
    }
  ],

  'en-dependent-prepositions': [
    {
      title: 'Устойчивые пары прилагательное/глагол + предлог',
      body: 'У многих прилагательных и глаголов фиксированный предлог, который нужно просто запомнить вместе со словом — логики перевода тут часто нет.',
      table: {
        headers: ['Слово', 'Предлог', 'Пример'],
        rows: [
          ['interested', 'in', 'interested in music'],
          ['good', 'at', 'good at maths'],
          ['afraid', 'of', 'afraid of dogs'],
          ['responsible', 'for', 'responsible for the project'],
          ['similar', 'to', 'similar to mine'],
          ['married', 'to', 'married to her'],
          ['depend', 'on', 'depend on you'],
          ['believe', 'in', 'believe in yourself'],
          ['apologize', 'for', 'apologize for being late']
        ]
      },
      examples: [
        { text: "I'm good at maths but afraid of exams.", translation: 'Я хорош в математике, но боюсь экзаменов.' }
      ],
      compare_note: 'в русском предлог часто определяется падежом («боюсь чего-то» — родительный) и не совпадает с английским по логике — эти пары нужно учить как единое целое, а не переводить слово и предлог по отдельности.'
    },
    {
      title: 'Перевод с русского часто подсказывает неверный предлог',
      body: 'Прямая калька с русского регулярно даёт неправильный английский предлог — стоит проверять по памяти, а не переводить дословно.',
      table: {
        headers: ['Калька с русского', 'Верно'],
        rows: [
          ['good in (по аналогии с «хорош в чём-то»)', 'good at'],
          ['depend from (по аналогии с «зависеть от»)', 'depend on'],
          ['married with (по аналогии с «женат с»)', 'married to']
        ]
      },
      examples: [
        { text: "It depends on the weather.", translation: 'Это зависит от погоды.' }
      ],
      compare_note: 'здесь как раз тот случай, где интуиция из родного языка активно мешает — предлог нужно запоминать как часть слова, а не выводить логически.'
    }
  ],

  'en-subject-verb-agreement': [
    {
      title: 'has/have по лицу',
      body: 'Глагол должен согласовываться с подлежащим по числу и лицу: he/she/it берёт has, остальные — have.',
      table: {
        headers: ['Подлежащее', 'Форма'],
        rows: [
          ['I / you / we / they', 'have'],
          ['he / she / it', 'has']
        ]
      },
      examples: [
        { text: 'She has two cats.', translation: 'У неё два кота.' },
        { text: 'They have one dog.', translation: 'У них одна собака.' }
      ],
      compare_note: 'частая ошибка — «he have» вместо «he has» в быстрой речи; в русском глагол вообще не меняется по числу существительного в настоящем времени так явно, поэтому это легко проскакивает.'
    },
    {
      title: 'this/these по числу',
      body: 'Указательные местоимения тоже согласуются по числу с существительным, к которому относятся.',
      table: {
        headers: ['Число', 'Рядом', 'Далеко'],
        rows: [
          ['единственное', 'this', 'that'],
          ['множественное', 'these', 'those']
        ]
      },
      examples: [
        { text: 'This book is interesting.', translation: 'Эта книга интересная.' },
        { text: 'These books are interesting.', translation: 'Эти книги интересные.' }
      ],
      compare_note: 'в русском «этот/эта/это/эти» меняется по роду и числу — параллель есть, просто в английском различие только по числу (this/these), рода не существует вовсе.'
    }
  ],

  'en-adverb-word-order': [
    {
      title: 'Позиция каждого наречия своя',
      body: 'У already, still, just и yet разные типовые позиции в предложении, и их легко перепутать между собой.',
      table: {
        headers: ['Наречие', 'Обычная позиция', 'Пример'],
        rows: [
          ['already', 'перед смысловым глаголом / после be', "I've already eaten. / She is already here."],
          ['still', 'та же позиция, что already', "I'm still waiting."],
          ['just', 'перед смысловым глаголом, как already', 'She just left.'],
          ['yet', 'в конце предложения (вопросы, отрицания)', 'Have you finished yet?']
        ]
      },
      examples: [
        { text: "I've already eaten.", translation: 'Я уже поел.' },
        { text: "Have you finished yet?", translation: 'Ты уже закончил?' }
      ],
      compare_note: 'в русском «уже» и «ещё» довольно свободно перемещаются по предложению — в английском у каждого слова закреплённое место относительно глагола.'
    },
    {
      title: '«Already» в конце — разговорный вариант',
      body: 'Постановка already в самом конце предложения встречается в разговорном американском английском, но в нейтральной и письменной речи стандартная позиция — перед глаголом.',
      table: {
        headers: ['Стиль', 'Пример'],
        rows: [
          ['нейтральный / письменный', "I've already finished."],
          ['разговорный (US)', 'I finished already.']
        ]
      },
      examples: [
        { text: "I've already finished the report.", translation: 'Я уже закончил отчёт (нейтрально).' }
      ],
      compare_note: 'русское «я уже закончил» без проблем ставит «уже» в середине — совпадает с нейтральным английским порядком, так что стоит по умолчанию использовать именно его.'
    }
  ],

  'en-modals-obligation': [
    {
      title: 'Откуда идёт обязательство',
      body: 'Четыре модальных глагола про обязательство отличаются не силой, а источником — личное чувство долга, внешнее правило или просто совет.',
      table: {
        headers: ['Модальный глагол', 'Источник обязательства', 'Пример'],
        rows: [
          ['must', 'личное мнение говорящего / срочность', 'I must call her back, I promised.'],
          ['have to', 'внешнее правило, обстоятельства', 'I have to submit the report by Friday.'],
          ['should', 'совет, рекомендация', 'You should rest more.'],
          ['need to', 'практическая необходимость', 'I need to buy some milk.']
        ]
      },
      examples: [
        { text: 'I have to submit the report by Friday.', translation: 'Я должен сдать отчёт к пятнице (правило).' },
        { text: 'You should rest more.', translation: 'Тебе следует больше отдыхать (совет).' }
      ],
      compare_note: 'в русском «должен» покрывает и must, и have to одинаково — в английском выбор глагола сообщает собеседнику, чьё это требование: моё личное или внешнее правило.'
    },
    {
      title: 'Отрицание меняет смысл кардинально',
      body: '"Must not" — это запрет, а "don\'t have to" — просто отсутствие необходимости. Это не варианты одного и того же, а два разных смысла.',
      table: {
        headers: ['Форма', 'Значение', 'Пример'],
        rows: [
          ['must not', 'запрещено, нельзя', 'You must not smoke here.'],
          ["don't have to", 'не обязательно, но можно', "You don't have to come if you're busy."]
        ]
      },
      examples: [
        { text: 'You must not be late.', translation: 'Нельзя опаздывать.' },
        { text: "You don't have to reply immediately.", translation: 'Необязательно отвечать немедленно (но можно).' }
      ],
      compare_note: 'в русском «не должен» и «не обязан» звучат почти как синонимы — в английском must not и don\'t have to означают прямо противоположные ситуации по степени свободы, так что перевод-калька сбивает с толку.'
    }
  ],

  'en-mixed-conditionals': [
    {
      title: 'Смешение времён между условием и результатом',
      body: 'В смешанном условном предложении условие и результат относятся к разным периодам — обычно прошлое условие даёт результат в настоящем.',
      table: {
        headers: ['Условие', 'Результат', 'Пример'],
        rows: [
          ['прошлое (Past Perfect)', 'настоящее (would + base)', 'If I had studied medicine, I would be a doctor now.'],
          ['обычно/всегда (Past Simple)', 'прошлое (would have + V3)', 'If she wasn\'t so shy, she would have spoken up then.']
        ]
      },
      examples: [
        { text: 'If I had studied medicine, I would be a doctor now.', translation: 'Прошлое условие → результат в настоящем.' }
      ],
      compare_note: 'в русском фраза «если бы я изучал медицину, был бы врачом» не различает, к какому времени относится результат — в английском выбор would/would have прямо это показывает.'
    },
    {
      title: 'Wish + прошедшее время',
      body: 'После wish время сдвигается на шаг «назад», как в косвенной речи — простое прошедшее для желания о настоящем, Past Perfect для сожаления о прошлом.',
      table: {
        headers: ['Форма', 'Значение', 'Пример'],
        rows: [
          ['wish + past simple', 'желание изменить настоящее', 'I wish I spoke Kazakh fluently.'],
          ['wish + past perfect', 'сожаление о прошлом', 'I wish I had started earlier.']
        ]
      },
      examples: [
        { text: 'I wish I spoke Kazakh fluently.', translation: 'Жаль, что я не говорю по-казахски свободно (сейчас).' },
        { text: 'I wish I had started earlier.', translation: 'Жаль, что я не начал раньше (сожаление о прошлом).' }
      ],
      compare_note: 'русское «жаль, что я не...» не меняется по времени желания так явно — в английском форма после wish сама показывает, о настоящем сожаление или о прошлом.'
    },
    {
      title: '«Would» после wish — только про чужое поведение',
      body: 'Would после wish не используется для описания собственного текущего состояния — только для выражения раздражения чужим (обычно повторяющимся) поведением.',
      table: {
        headers: ['Неверно', 'Верно', 'Верное использование would'],
        rows: [
          ['I wish I would speak Kazakh.', 'I wish I spoke Kazakh.', 'I wish you would stop doing that.']
        ]
      },
      examples: [
        { text: 'I wish you would stop interrupting me.', translation: 'Как бы мне хотелось, чтобы ты перестал меня перебивать (раздражение).' }
      ],
      compare_note: 'ключевая проверка — если желание о себе самом, would после wish не подходит вообще; would там появляется, только когда жалуются на действия другого человека.'
    }
  ]
};

function seed() {
  const topicStmt = db.prepare('SELECT id FROM theory_topics WHERE slug = ?');
  const deleteRules = db.prepare('DELETE FROM theory_rules WHERE topic_id = ?');
  const insertRule = db.prepare(
    `INSERT INTO theory_rules (topic_id, order_index, title, body, table_json, examples_json, compare_note)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );

  const run = db.transaction(() => {
    let rules = 0;
    for (const [slug, topicRules] of Object.entries(RULES)) {
      const topic = topicStmt.get(slug);
      if (!topic) throw new Error(`Topic not found: ${slug}`);
      deleteRules.run(topic.id);
      topicRules.forEach((r, i) => {
        insertRule.run(
          topic.id,
          i,
          r.title,
          r.body ?? null,
          r.table ? JSON.stringify(r.table) : null,
          r.examples?.length ? JSON.stringify(r.examples) : null,
          r.compare_note ?? null
        );
        rules += 1;
      });
    }
    return rules;
  });

  const rules = run();
  console.log(`Inserted ${rules} rules for ${Object.keys(RULES).length} English topics.`);
}

seed();
