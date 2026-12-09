// New English theme: sales-to-clients vocabulary for a marketing/IT agency
// context (pitching, pricing, retention, and the delivery-side terms that
// come up in client calls) -- added 2026-09-12 at the user's request to
// re-focus the active English deck on their actual work (marketing agency,
// client communication, product delivery) rather than general B2 vocab.
// Extended same day with a home-service-niche batch (referrals, local SEO,
// review requests, ...) since the user specifically sells into that
// vertical (roofing, gutters, blinds, moss removal -- see sigma-agency).
import { db } from './db/index.js';

const EN_CARDS = [
  { term: 'lead', translation_ru: 'потенциальный клиент, лид', transcription: null, theme: 'продажи клиентам (маркетинг/IT)', example_sentence: 'We got three new leads from the landing page this week.', level: 'B2' },
  { term: 'prospect', translation_ru: 'потенциальный клиент (на ранней стадии)', transcription: null, theme: 'продажи клиентам (маркетинг/IT)', example_sentence: 'Not every prospect turns into a paying client.', level: 'B2' },
  { term: 'pitch', translation_ru: 'питч, презентация предложения', transcription: null, theme: 'продажи клиентам (маркетинг/IT)', example_sentence: "We're preparing a pitch for the new client on Thursday.", level: 'B2' },
  { term: 'proposal', translation_ru: 'коммерческое предложение', transcription: null, theme: 'продажи клиентам (маркетинг/IT)', example_sentence: 'I sent over a detailed proposal with three pricing tiers.', level: 'B2' },
  { term: 'quote', translation_ru: 'расценка, смета', transcription: null, theme: 'продажи клиентам (маркетинг/IT)', example_sentence: 'Can you send the client a quote by end of day?', level: 'B2' },
  { term: 'client onboarding', translation_ru: 'введение нового клиента в работу', transcription: null, theme: 'продажи клиентам (маркетинг/IT)', example_sentence: 'Client onboarding usually takes about two weeks for a new account.', level: 'B2' },
  { term: 'retention', translation_ru: 'удержание клиентов', transcription: null, theme: 'продажи клиентам (маркетинг/IT)', example_sentence: 'Our retention rate dropped after we raised prices.', level: 'B2' },
  { term: 'churn', translation_ru: 'отток клиентов', transcription: null, theme: 'продажи клиентам (маркетинг/IT)', example_sentence: 'High churn is a bigger problem than slow growth right now.', level: 'C1' },
  { term: 'upsell', translation_ru: 'продать более дорогой продукт существующему клиенту', transcription: null, theme: 'продажи клиентам (маркетинг/IT)', example_sentence: 'We managed to upsell them to the premium package.', level: 'B2' },
  { term: 'cross-sell', translation_ru: 'продать сопутствующий продукт', transcription: null, theme: 'продажи клиентам (маркетинг/IT)', example_sentence: 'Cross-selling the analytics add-on boosted revenue nicely.', level: 'C1' },
  { term: 'decision-maker', translation_ru: 'лицо, принимающее решение', transcription: null, theme: 'продажи клиентам (маркетинг/IT)', example_sentence: "Make sure you're pitching to the actual decision-maker.", level: 'B2' },
  { term: 'objection', translation_ru: 'возражение (клиента)', transcription: null, theme: 'продажи клиентам (маркетинг/IT)', example_sentence: 'Price is usually the first objection we hear.', level: 'B2' },
  { term: 'follow-up', translation_ru: 'повторное обращение, фоллоу-ап', transcription: null, theme: 'продажи клиентам (маркетинг/IT)', example_sentence: "Don't forget the follow-up email after the demo call.", level: 'B2' },
  { term: 'touchpoint', translation_ru: 'точка контакта с клиентом', transcription: null, theme: 'продажи клиентам (маркетинг/IT)', example_sentence: 'Email is still our most common touchpoint with clients.', level: 'C1' },
  { term: 'pain point', translation_ru: 'болевая точка (проблема клиента)', transcription: null, theme: 'продажи клиентам (маркетинг/IT)', example_sentence: 'Their main pain point was slow reporting, not the price.', level: 'B2' },
  { term: 'value proposition', translation_ru: 'ценностное предложение', transcription: null, theme: 'продажи клиентам (маркетинг/IT)', example_sentence: 'Our value proposition is speed, not just price.', level: 'C1' },
  { term: 'renewal', translation_ru: 'продление (контракта, подписки)', transcription: null, theme: 'продажи клиентам (маркетинг/IT)', example_sentence: 'We need to start renewal conversations a month before the contract ends.', level: 'B2' },
  { term: 'ROI', translation_ru: 'окупаемость инвестиций', transcription: 'return on investment', theme: 'продажи клиентам (маркетинг/IT)', example_sentence: 'The client wants to see ROI within the first quarter.', level: 'B2' },
  { term: 'ballpark figure', translation_ru: 'примерная, ориентировочная цифра', transcription: null, theme: 'продажи клиентам (маркетинг/IT)', example_sentence: 'Just give them a ballpark figure for now, not a final quote.', level: 'C1' },
  { term: 'scope', translation_ru: 'объём работ', transcription: null, theme: 'продажи клиентам (маркетинг/IT)', example_sentence: 'That feature is outside the original scope.', level: 'B2' },
  { term: 'scope creep', translation_ru: 'расползание объёма работ', transcription: null, theme: 'продажи клиентам (маркетинг/IT)', example_sentence: 'Scope creep is why the project ran two weeks over.', level: 'C1' },
  { term: 'turnaround time', translation_ru: 'срок выполнения', transcription: null, theme: 'продажи клиентам (маркетинг/IT)', example_sentence: 'Our turnaround time for revisions is usually 48 hours.', level: 'B2' },
  { term: 'budget constraints', translation_ru: 'бюджетные ограничения', transcription: null, theme: 'продажи клиентам (маркетинг/IT)', example_sentence: 'They liked the plan but had serious budget constraints.', level: 'B2' },
  { term: 'gatekeeper', translation_ru: 'человек, ограничивающий доступ к ЛПР', transcription: null, theme: 'продажи клиентам (маркетинг/IT)', example_sentence: 'The assistant is often the gatekeeper before you reach the decision-maker.', level: 'C1' },
  { term: 'conversion rate', translation_ru: 'коэффициент конверсии', transcription: null, theme: 'продажи клиентам (маркетинг/IT)', example_sentence: 'The new landing page doubled our conversion rate.', level: 'B2' },
  { term: 'rollout', translation_ru: 'запуск, развёртывание (продукта, фичи)', transcription: null, theme: 'продажи клиентам (маркетинг/IT)', example_sentence: 'The rollout is scheduled for next Monday.', level: 'B2' },
  { term: 'deployment', translation_ru: 'деплой, развёртывание (в проде)', transcription: null, theme: 'продажи клиентам (маркетинг/IT)', example_sentence: 'The deployment went smoothly, no downtime.', level: 'B2' },
  { term: 'downtime', translation_ru: 'простой, недоступность сервиса', transcription: null, theme: 'продажи клиентам (маркетинг/IT)', example_sentence: 'We had ten minutes of downtime during the migration.', level: 'B2' },
  { term: 'uptime', translation_ru: 'время бесперебойной работы', transcription: null, theme: 'продажи клиентам (маркетинг/IT)', example_sentence: 'We guarantee 99.9% uptime in the contract.', level: 'B2' },
  { term: 'bug', translation_ru: 'баг, ошибка в коде', transcription: null, theme: 'продажи клиентам (маркетинг/IT)', example_sentence: 'The client reported a bug in the checkout flow.', level: 'B1' },
  { term: 'glitch', translation_ru: 'сбой, глюк', transcription: null, theme: 'продажи клиентам (маркетинг/IT)', example_sentence: 'It was just a small glitch, not a real bug.', level: 'B1' },
  { term: 'integration', translation_ru: 'интеграция (систем)', transcription: null, theme: 'продажи клиентам (маркетинг/IT)', example_sentence: 'The CRM integration took longer than we quoted.', level: 'B2' },
  { term: 'API', translation_ru: 'интерфейс программирования приложений', transcription: 'application programming interface', theme: 'продажи клиентам (маркетинг/IT)', example_sentence: 'Their team needs API access to pull the data themselves.', level: 'B2' },
  { term: 'bandwidth', translation_ru: 'ресурсы/время команды (переносное значение)', transcription: null, theme: 'продажи клиентам (маркетинг/IT)', example_sentence: "We don't have the bandwidth for a new project this month.", level: 'C1' },
  { term: 'kickoff call', translation_ru: 'стартовый звонок по проекту', transcription: null, theme: 'продажи клиентам (маркетинг/IT)', example_sentence: "Let's schedule the kickoff call for Monday morning.", level: 'B2' },
  // home-service niche add-on (roofing, gutters, blinds, moss removal, ...)
  { term: 'referral', translation_ru: 'клиент по рекомендации, реферал', transcription: null, theme: 'продажи клиентам (маркетинг/IT)', example_sentence: 'Most of our new clients still come from referrals.', level: 'B2' },
  { term: 'word-of-mouth', translation_ru: 'реклама "из уст в уста"', transcription: null, theme: 'продажи клиентам (маркетинг/IT)', example_sentence: 'Word-of-mouth alone stopped being enough once competitors went online.', level: 'B2' },
  { term: 'local SEO', translation_ru: 'локальное SEO-продвижение', transcription: null, theme: 'продажи клиентам (маркетинг/IT)', example_sentence: 'Local SEO matters more than paid ads for a small roofing company.', level: 'B2' },
  { term: 'Google Business Profile', translation_ru: 'профиль компании в Google (карты/поиск)', transcription: null, theme: 'продажи клиентам (маркетинг/IT)', example_sentence: "Half of their leads come straight from their Google Business Profile.", level: 'B2' },
  { term: 'review request', translation_ru: 'просьба оставить отзыв', transcription: null, theme: 'продажи клиентам (маркетинг/IT)', example_sentence: 'We send a review request automatically after every finished job.', level: 'B2' },
  { term: 'service area', translation_ru: 'зона обслуживания', transcription: null, theme: 'продажи клиентам (маркетинг/IT)', example_sentence: 'They only wanted leads from within their service area.', level: 'B1' },
  { term: 'before-and-after photos', translation_ru: 'фото "до и после"', transcription: null, theme: 'продажи клиентам (маркетинг/IT)', example_sentence: 'Before-and-after photos convert better than any ad copy we write.', level: 'B1' },
  { term: 'booking widget', translation_ru: 'виджет онлайн-записи', transcription: null, theme: 'продажи клиентам (маркетинг/IT)', example_sentence: 'The booking widget on their site kept dropping appointments.', level: 'B2' },
  { term: 'off-season', translation_ru: 'несезон, спад сезона', transcription: null, theme: 'продажи клиентам (маркетинг/IT)', example_sentence: 'Gutter cleaning gets quiet in the off-season.', level: 'B1' },
  { term: 'callback', translation_ru: 'обратный звонок клиенту', transcription: null, theme: 'продажи клиентам (маркетинг/IT)', example_sentence: 'A missed callback is often a lost job in this niche.', level: 'B1' },
];

function seed() {
  const existsStmt = db.prepare('SELECT id FROM cards WHERE language = ? AND term = ?');
  const insertCard = db.prepare(
    `INSERT INTO cards (language, term, translation_ru, transcription, theme, example_sentence, level, status)
     VALUES ('en', @term, @translation_ru, @transcription, @theme, @example_sentence, @level, 'backlog')`
  );

  const skipped = [];
  let inserted = 0;
  const insertAll = db.transaction((items) => {
    for (const card of items) {
      if (existsStmt.get('en', card.term)) {
        skipped.push(card.term);
        continue; // idempotent + dedup: skip if this term already exists (active/backlog/mastered)
      }
      insertCard.run({ ...card, transcription: card.transcription ?? null });
      inserted += 1;
    }
  });

  insertAll(EN_CARDS);
  console.log(`Inserted ${inserted} new English backlog cards (${EN_CARDS.length} candidates, ${skipped.length} already existed).`);
  if (skipped.length > 0) console.log('Skipped (already in DB):', skipped);

  console.log('Total en cards now:', db.prepare("SELECT COUNT(*) c FROM cards WHERE language = 'en'").get().c);
}

seed();
