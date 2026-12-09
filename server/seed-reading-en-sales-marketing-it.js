// Reading, English: sales/marketing/IT-to-clients theme (2026-09-12),
// mirroring the kz reading batches. Both texts are original writing and
// draw on the 'продажи клиентам (маркетинг/IT)' card theme (see
// seed-vocab-en-sales-marketing-it.js), grounded in the user's actual
// niche -- selling marketing/IT services to home-service businesses
// (roofing, gutters, blinds, moss removal; see sigma-agency), not generic
// SaaS sales.
import { db } from './db/index.js';

const TEXTS = [
  {
    slug: 'en-pitching-a-roofing-client',
    language: 'en',
    title: 'Pitching a Roofing Company',
    theme: 'маркетинг и продажи',
    level: 'B2',
    style: 'textbook',
    body: `Maria works for a small agency that specializes in home service businesses -- roofers, gutter cleaners, and window companies. Most of her leads come from referrals, but this week she has a new prospect: a local roofing company that wants more calls from its website.

Maria prepares a pitch for the first call. She explains that the current site gets very little traffic, so even small improvements to local SEO could raise the conversion rate significantly. After the call, she sends over a proposal with two pricing options and a rough quote for the first three months.

The owner likes the plan, but he isn't the only decision-maker -- his business partner has to approve any new spending. A few days later, Maria gets an objection: the turnaround time seems too long, and they're worried about budget constraints this quarter.

Maria doesn't push. Instead, she sends a short follow-up email with a smaller starter package and a clearer estimate of ROI: how many extra calls they can expect within two months. This time, the partner agrees.

Once the contract is signed, client onboarding takes about a week -- new Google Business Profile photos, a review request flow, and a booking widget on the homepage. Maria knows that retention matters more than the first sale: if the roofing company sees real results in the off-season, they'll stay for years, not just one season.`,
    new_words: [
      { term: 'starter package', translation_ru: 'стартовый, минимальный пакет услуг' },
      { term: 'estimate', translation_ru: 'приблизительный расчёт, оценка' },
    ],
    exercises: [
      {
        prompt: 'Why does Maria think even small SEO improvements matter for the roofing company?',
        correct_answer: 'Their site currently gets very little traffic',
        distractors: ['Their competitors have no website at all', 'They already rank first on Google', 'They only want print ads'],
      },
      {
        prompt: "Why doesn't the deal close right after the first proposal?",
        correct_answer: "The partner also has to approve the spending, and he raises an objection",
        distractors: ['The owner changes his mind about the whole project', 'Maria misses the follow-up email', 'The roofing company already has an agency'],
      },
      {
        prompt: 'How does Maria respond to the objection about turnaround time and budget?',
        correct_answer: 'She offers a smaller starter package with a clearer ROI estimate',
        distractors: ['She lowers the price to zero for the first month', 'She cancels the deal', 'She ignores the objection and resends the same proposal'],
      },
      {
        prompt: 'What does Maria believe matters more than the first sale?',
        correct_answer: 'Retention -- keeping the client for years, not one season',
        distractors: ['Getting a five-star review immediately', 'Signing as many new clients as possible', 'Winning an industry award'],
      },
    ],
  },
  {
    slug: 'en-gutter-cleaning-case-study',
    language: 'en',
    title: "How We 3x'd Leads for a Gutter Cleaning Company",
    theme: 'маркетинговые статьи',
    level: 'C1',
    style: 'genre',
    body: `Every home service business has the same story: solid word-of-mouth, an outdated website, and no idea why the phone stops ringing in the off-season. That was exactly our gutter-cleaning client's pain point when they came to us last spring.

We didn't start with ads. We started by mapping every touchpoint a homeowner has with the brand -- the Google Business Profile, the site, the follow-up text after a quote. Half of these touchpoints were basically broken: a contact form that silently failed, and a booking widget with an embarrassing bug that dropped appointments during a busy week.

Fixing the obvious stuff -- the buggy form, a faster site, a clearer value proposition on the homepage -- took two weeks. The bigger project was integrating their scheduling tool with a lightweight booking API, so leads didn't have to wait for a callback. That rollout wasn't glamorous. There was a rocky deployment, a few hours of downtime nobody enjoyed, and one Friday afternoon that ate our entire team's bandwidth. But once uptime stabilized, the results showed up fast.

We stayed careful about scope creep -- it's tempting to promise every shiny feature to a happy client, but we kept the roadmap tight. And when the owner's business partner, the real gatekeeper on anything involving money, asked for numbers, we had them: three times the monthly leads, plus a churn rate that finally looked healthy instead of alarming.

The lesson we keep relearning: home service clients don't want to hear about our tech stack. They want fewer missed calls and a cleaner calendar. Everything else is just how we get there.`,
    new_words: [
      { term: 'roadmap', translation_ru: 'план развития продукта' },
      { term: 'tech stack', translation_ru: 'технологический стек (набор технологий)' },
    ],
    exercises: [
      {
        prompt: 'What did the agency map out first, before running any ads?',
        correct_answer: "Every touchpoint a homeowner has with the client's brand",
        distractors: ["The client's competitors' pricing", 'A brand-new logo and color scheme', "The client's tax records"],
      },
      {
        prompt: 'What caused the "rocky deployment" and downtime mentioned in the article?',
        correct_answer: 'Integrating the scheduling tool with a booking API',
        distractors: ['Switching hosting providers for the blog', 'A social media ad campaign going live', 'Printing new business cards'],
      },
      {
        prompt: 'How did the agency avoid scope creep?',
        correct_answer: 'By keeping the roadmap tight instead of promising every extra feature',
        distractors: ['By refusing to talk to the client for a month', 'By doubling the price mid-project', 'By adding every feature the client asked for'],
      },
      {
        prompt: "According to the article, what do home service clients actually care about?",
        correct_answer: 'Fewer missed calls and a cleaner calendar, not the tech stack',
        distractors: ['Which programming language was used', 'How many social media followers the agency has', 'The size of the agency office'],
      },
    ],
  },
];

function seed() {
  const existsStmt = db.prepare('SELECT id FROM reading_texts WHERE slug = ?');
  const maxOrder = db.prepare('SELECT COALESCE(MAX(order_index), -1) AS m FROM reading_texts');
  const insertText = db.prepare(
    `INSERT INTO reading_texts (language, slug, title, theme, level, style, body, order_index)
     VALUES (@language, @slug, @title, @theme, @level, @style, @body, @order_index)`
  );
  const insertWord = db.prepare('INSERT INTO reading_new_words (text_id, term, translation_ru, position) VALUES (?, ?, ?, ?)');
  const insertExercise = db.prepare(
    'INSERT INTO reading_exercises (text_id, prompt, correct_answer, distractors, position) VALUES (?, ?, ?, ?, ?)'
  );

  let inserted = 0;
  const skipped = [];
  const insertAll = db.transaction((texts) => {
    let order = maxOrder.get().m;
    for (const text of texts) {
      if (existsStmt.get(text.slug)) {
        skipped.push(text.slug);
        continue;
      }
      order += 1;
      const info = insertText.run({
        language: text.language,
        slug: text.slug,
        title: text.title,
        theme: text.theme,
        level: text.level,
        style: text.style,
        body: text.body,
        order_index: order,
      });
      text.new_words.forEach((w, i) => insertWord.run(info.lastInsertRowid, w.term, w.translation_ru, i));
      text.exercises.forEach((e, i) =>
        insertExercise.run(info.lastInsertRowid, e.prompt, e.correct_answer, JSON.stringify(e.distractors), i)
      );
      inserted += 1;
    }
  });

  insertAll(TEXTS);
  console.log(`Inserted ${inserted} reading texts (${TEXTS.length} candidates, ${skipped.length} already existed).`);
  if (skipped.length > 0) console.log('Skipped:', skipped);
}

seed();
