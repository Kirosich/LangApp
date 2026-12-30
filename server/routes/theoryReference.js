import { Router } from 'express';
import { db } from '../db/index.js';
import { calculateLevel } from '../xp/calculate.js';
import { LEARNED_CONDITION_SQL } from '../db/learned.js';
import { notifyLevelUp } from '../notifications/service.js';
import { shuffle } from '../utils/shuffle.js';
import { creditLanguageXp } from '../xp/perLanguage.js';

export const theoryReferenceRouter = Router();

const READ_XP_BONUS = 5;

theoryReferenceRouter.get('/', (req, res) => {
  const { language } = req.query;
  const conditions = [];
  const params = [];
  if (language) {
    conditions.push('t.language = ?');
    params.push(language);
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const rows = db
    .prepare(
      `SELECT t.id, t.language, t.slug, t.title, t.level, t.category, t.order_index, t.summary, t.image_url, p.read_at, p.read_count
       FROM theory_topics t
       LEFT JOIN theory_progress p ON p.topic_id = t.id
       ${where}
       ORDER BY t.order_index ASC`
    )
    .all(...params);

  res.json(
    rows.map((r) => ({
      id: r.id,
      language: r.language,
      slug: r.slug,
      title: r.title,
      level: r.level,
      category: r.category,
      summary: r.summary,
      image_url: r.image_url,
      read: Boolean(r.read_at),
      read_count: r.read_count ?? 0
    }))
  );
});

// Registered before '/:slug' so "theme-links" isn't swallowed as a slug.
// Mixed grammar review ("Грамматика вперемешку" in Упражнения): random
// drills across every topic of a language, optionally narrowed to one
// category or to topics already marked as read. Each drill carries its
// topic so the client can point back to the rule after answering.
theoryReferenceRouter.get('/drills/random', (req, res) => {
  const { language, category } = req.query;
  if (language !== 'kz' && language !== 'en') return res.status(400).json({ error: 'language must be kz or en' });
  const count = Math.min(Math.max(parseInt(req.query.count, 10) || 20, 1), 100);
  const onlyRead = req.query.onlyRead === 'true';

  const conditions = ['t.language = ?'];
  const params = [language];
  if (category) {
    conditions.push('t.category = ?');
    params.push(category);
  }
  if (onlyRead) conditions.push('p.read_at IS NOT NULL');

  const rows = db
    .prepare(
      `SELECT d.id, d.prompt, d.correct_answer, d.distractors, d.explanation, t.slug AS topic_slug, t.title AS topic_title
       FROM theory_drills d
       JOIN theory_topics t ON t.id = d.topic_id
       LEFT JOIN theory_progress p ON p.topic_id = t.id
       WHERE ${conditions.join(' AND ')}
       ORDER BY RANDOM()
       LIMIT ?`
    )
    .all(...params, count);

  res.json({
    drills: rows.map((row) => ({
      id: row.id,
      prompt: row.prompt,
      options: shuffle([row.correct_answer, ...JSON.parse(row.distractors)]),
      correct_answer: row.correct_answer,
      explanation: row.explanation,
      topic_slug: row.topic_slug,
      topic_title: row.topic_title
    }))
  });
});

// Optional per-category image/description (theory_category_meta). Only
// categories that have a row come back; the client falls back to a
// placeholder for the rest.
theoryReferenceRouter.get('/categories', (req, res) => {
  const { language } = req.query;
  const rows = language
    ? db.prepare('SELECT language, category, image_url, description FROM theory_category_meta WHERE language = ?').all(language)
    : db.prepare('SELECT language, category, image_url, description FROM theory_category_meta').all();
  res.json(rows);
});

theoryReferenceRouter.get('/theme-links', (req, res) => {
  const { language } = req.query;
  const conditions = [];
  const params = [];
  if (language) {
    conditions.push('l.language = ?');
    params.push(language);
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const rows = db
    .prepare(
      `SELECT l.language, l.theme, l.topic_slug, t.title AS topic_title
       FROM theory_theme_links l
       JOIN theory_topics t ON t.slug = l.topic_slug
       ${where}`
    )
    .all(...params);

  res.json(rows);
});

// "Таблица" exercise (склонение/спряжение): fill every cell of a full
// paradigm, then check all at once client-side -- same "send the
// answer straight to the client" approach as quiz.js (single-user app,
// no anti-cheat concern).
const PARADIGM_LABELS = {
  cases: 'Падежи (септік)',
  personal: 'Личные окончания (жіктік)',
  possessive: 'Притяжательные окончания (тәуелдік)',
  tenses: 'Времена глагола',
  participles: 'Причастие, деепричастие и наклонения'
};

theoryReferenceRouter.get('/paradigms/types', (req, res) => {
  const { language } = req.query;
  const rows = db
    .prepare(`SELECT DISTINCT paradigm_type FROM theory_paradigms WHERE language = ? ORDER BY paradigm_type`)
    .all(language || 'kz');
  res.json(rows.map((r) => ({ type: r.paradigm_type, label: PARADIGM_LABELS[r.paradigm_type] || r.paradigm_type })));
});

theoryReferenceRouter.get('/paradigms/random', (req, res) => {
  const { language, type } = req.query;
  if (!type) return res.status(400).json({ error: 'type is required' });

  const row = db
    .prepare(`SELECT id, word, gloss, cells FROM theory_paradigms WHERE language = ? AND paradigm_type = ? ORDER BY RANDOM() LIMIT 1`)
    .get(language || 'kz', type);

  if (!row) return res.status(404).json({ error: 'No paradigm found for this type/language' });

  res.json({ id: row.id, word: row.word, gloss: row.gloss, cells: JSON.parse(row.cells) });
});

theoryReferenceRouter.get('/:slug', (req, res) => {
  const topic = db
    .prepare(
      `SELECT t.*, p.read_at, p.read_count
       FROM theory_topics t
       LEFT JOIN theory_progress p ON p.topic_id = t.id
       WHERE t.slug = ?`
    )
    .get(req.params.slug);

  if (!topic) return res.status(404).json({ error: 'Topic not found' });

  const sections = db
    .prepare('SELECT section_type, content, order_index FROM theory_sections WHERE topic_id = ? ORDER BY order_index ASC')
    .all(topic.id);

  const rules = db
    .prepare('SELECT title, body, table_json, examples_json, compare_note FROM theory_rules WHERE topic_id = ? ORDER BY order_index ASC')
    .all(topic.id)
    .map((r) => ({
      title: r.title,
      body: r.body,
      table: r.table_json ? JSON.parse(r.table_json) : null,
      examples: r.examples_json ? JSON.parse(r.examples_json) : [],
      compare_note: r.compare_note
    }));

  const linkedThemes = db.prepare('SELECT theme FROM theory_theme_links WHERE topic_slug = ?').all(topic.slug);
  const countStmt = db.prepare('SELECT COUNT(*) AS c FROM cards WHERE language = ? AND theme = ?');
  const learnedStmt = db.prepare(
    `SELECT COUNT(*) AS c FROM cards c LEFT JOIN progress p ON p.card_id = c.id
     WHERE c.language = ? AND c.theme = ? AND ${LEARNED_CONDITION_SQL}`
  );
  const practice = linkedThemes.map(({ theme }) => ({
    theme,
    total: countStmt.get(topic.language, theme).c,
    learned: learnedStmt.get(topic.language, theme).c
  }));

  const drillCount = db.prepare('SELECT COUNT(*) AS c FROM theory_drills WHERE topic_id = ?').get(topic.id).c;

  res.json({
    id: topic.id,
    language: topic.language,
    slug: topic.slug,
    title: topic.title,
    level: topic.level,
    category: topic.category,
    summary: topic.summary,
    image_url: topic.image_url,
    read: Boolean(topic.read_at),
    read_count: topic.read_count ?? 0,
    sections,
    rules,
    practice,
    drill_count: drillCount
  });
});

// Multiple-choice grammar drills for a topic (Stage 8). Like the vocab
// quiz endpoints, the correct answer is sent straight to the client --
// this is a personal single-user app, there's no anti-cheat concern, and
// it keeps the client dumb (no separate "check answer" round trip).
theoryReferenceRouter.get('/:slug/drills', (req, res) => {
  const topic = db.prepare('SELECT id, slug, title FROM theory_topics WHERE slug = ?').get(req.params.slug);
  if (!topic) return res.status(404).json({ error: 'Topic not found' });

  const rows = db
    .prepare('SELECT id, prompt, correct_answer, distractors, explanation FROM theory_drills WHERE topic_id = ? ORDER BY position ASC')
    .all(topic.id);

  const drills = rows.map((row) => ({
    id: row.id,
    prompt: row.prompt,
    options: shuffle([row.correct_answer, ...JSON.parse(row.distractors)]),
    correct_answer: row.correct_answer,
    explanation: row.explanation,
    topic_slug: topic.slug,
    topic_title: topic.title
  }));

  // Drill order (not just each drill's options) is shuffled too -- with
  // more drills per topic now, always starting from position 0 would
  // make every attempt front-load the same few questions.
  res.json({ slug: req.params.slug, drills: shuffle(drills) });
});

theoryReferenceRouter.post('/:slug/read', (req, res) => {
  const topic = db.prepare('SELECT id, language FROM theory_topics WHERE slug = ?').get(req.params.slug);
  if (!topic) return res.status(404).json({ error: 'Topic not found' });

  const result = db.transaction(() => {
    const existing = db.prepare('SELECT * FROM theory_progress WHERE topic_id = ?').get(topic.id);
    const isFirstRead = !existing?.read_at;

    if (existing) {
      db.prepare(`UPDATE theory_progress SET read_at = datetime('now'), read_count = read_count + 1 WHERE topic_id = ?`).run(
        topic.id
      );
    } else {
      db.prepare(`INSERT INTO theory_progress (topic_id, read_at, read_count) VALUES (?, datetime('now'), 1)`).run(topic.id);
    }

    if (!isFirstRead) return { xp_gained: 0, leveled_up: false };

    const stats = db.prepare('SELECT total_xp, current_level FROM user_stats WHERE id = 1').get();
    const newTotalXp = stats.total_xp + READ_XP_BONUS;
    const newLevel = calculateLevel(newTotalXp);
    const leveledUp = newLevel > stats.current_level;

    db.prepare('UPDATE user_stats SET total_xp = ?, current_level = ? WHERE id = 1').run(newTotalXp, newLevel);
    db.prepare('INSERT INTO xp_events (amount) VALUES (?)').run(READ_XP_BONUS);

    creditLanguageXp(db, topic.language, READ_XP_BONUS);

    return { xp_gained: READ_XP_BONUS, leveled_up: leveledUp, current_level: newLevel };
  })();

  if (result.leveled_up) notifyLevelUp(result.current_level);

  res.json(result);
});
