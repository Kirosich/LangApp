// Dialogues, English: first English dialogue in the app (all 23 existing
// ones are kz) -- a sales call scenario matching the new 'продажи клиентам
// (маркетинг/IT)' card theme, grounded in the user's own niche (selling
// marketing/IT services to home-service businesses like roofing/gutter
// companies; see sigma-agency and seed-vocab-en-sales-marketing-it.js).
import { db } from './db/index.js';

const DIALOGUES = [
  {
    slug: 'en-dialogue-sales-call-roofing',
    language: 'en',
    title: 'Sales Call with a Roofing Company',
    scenario: 'продажи, звонок с клиентом',
    level: 'B2',
    lines: [
      { speaker: 'You', text: "Hi, this is Alex from BrightPath Marketing. Thanks for hopping on a quick call.", translation_ru: 'Привет, это Алекс из BrightPath Marketing. Спасибо, что нашли время на звонок.' },
      { speaker: 'Client', text: 'No problem. You mentioned you work with roofing companies?', translation_ru: 'Без проблем. Вы говорили, что работаете с кровельными компаниями?' },
      { speaker: 'You', text: 'Exactly. We help home service businesses get more leads from their website.', translation_ru: 'Именно. Мы помогаем компаниям из сферы бытовых услуг получать больше лидов с сайта.' },
      { speaker: 'Client', text: "We definitely need that. Our phone's been quiet since winter.", translation_ru: 'Нам это точно нужно. Телефон молчит с самой зимы.' },
      { speaker: 'You', text: 'Got it. Can I ask roughly what your monthly budget looks like?', translation_ru: 'Понял. Можно спросить, какой у вас примерно месячный бюджет?' },
      { speaker: 'Client', text: 'Honestly, we have some real budget constraints right now.', translation_ru: 'Если честно, у нас сейчас довольно серьёзные бюджетные ограничения.' },
      { speaker: 'You', text: "That's fine, we can start with a smaller package and show you the ROI first.", translation_ru: 'Ничего страшного, можем начать с меньшего пакета и сначала показать окупаемость.' },
      { speaker: 'Client', text: "Okay. What's the turnaround time before we see results?", translation_ru: 'Хорошо. Через какой срок можно ожидать результат?' },
      { speaker: 'You', text: 'Usually four to six weeks for the first real improvement in conversion rate.', translation_ru: 'Обычно четыре-шесть недель до первого заметного роста конверсии.' },
      { speaker: 'Client', text: "And who do I need to loop in on this? I'm not the only decision-maker here.", translation_ru: 'А кого мне нужно подключить к этому? Я не единственный, кто принимает решение.' },
      { speaker: 'You', text: "No problem, I'll send over a proposal with a clear quote so you can share it with your partner.", translation_ru: 'Без проблем, отправлю предложение с чёткой сметой, чтобы вы могли показать его партнёру.' },
      { speaker: 'Client', text: "Perfect. Send it over and I'll follow up by Friday.", translation_ru: 'Отлично. Отправляйте, я отвечу до пятницы.' },
    ],
    new_words: [
      { term: 'to hop on a call', translation_ru: 'быстро созвониться, подключиться к звонку' },
      { term: 'to loop someone in', translation_ru: 'подключить кого-то к обсуждению' },
    ],
  },
];

function seedDialogues() {
  const getBySlug = db.prepare('SELECT id FROM dialogues WHERE slug = ?');
  const maxOrder = db.prepare('SELECT COALESCE(MAX(order_index), -1) AS m FROM dialogues');
  const insertDialogue = db.prepare(
    `INSERT INTO dialogues (language, slug, title, scenario, level, order_index) VALUES (@language, @slug, @title, @scenario, @level, @order_index)`
  );
  const insertLine = db.prepare(
    `INSERT INTO dialogue_lines (dialogue_id, position, speaker, text, translation_ru) VALUES (@dialogue_id, @position, @speaker, @text, @translation_ru)`
  );
  const insertNewWord = db.prepare(
    `INSERT INTO dialogue_new_words (dialogue_id, term, translation_ru, position) VALUES (@dialogue_id, @term, @translation_ru, @position)`
  );

  let inserted = 0;
  const insertAll = db.transaction(() => {
    let order = maxOrder.get().m;
    for (const dialogue of DIALOGUES) {
      if (getBySlug.get(dialogue.slug)) continue; // idempotent

      order += 1;
      const info = insertDialogue.run({
        language: dialogue.language,
        slug: dialogue.slug,
        title: dialogue.title,
        scenario: dialogue.scenario,
        level: dialogue.level,
        order_index: order,
      });
      const dialogueId = info.lastInsertRowid;

      dialogue.lines.forEach((line, position) => {
        insertLine.run({ dialogue_id: dialogueId, position, speaker: line.speaker, text: line.text, translation_ru: line.translation_ru });
      });
      dialogue.new_words.forEach((word, position) => {
        insertNewWord.run({ dialogue_id: dialogueId, term: word.term, translation_ru: word.translation_ru, position });
      });

      inserted += 1;
    }
  });

  insertAll();
  console.log(`Seeded ${inserted} dialogue(s) (${DIALOGUES.length - inserted} already existed).`);
}

seedDialogues();
