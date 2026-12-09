import { LEARNED_CONDITION_SQL } from '../db/learned.js';
import { LIFE_CHALLENGES } from '../config/lifeChallenges.js';

export const MAX_WORDS_PER_REQUEST = 10;

// Status of one prep item, read from the tables the linked exercise
// already writes to. Returns null when the referenced content doesn't
// exist in this DB, so a missing text/topic just drops out of the list.
export function prepStatus(db, item, language) {
  if (item.type === 'words') {
    const row = db
      .prepare(
        `SELECT SUM(CASE WHEN ${LEARNED_CONDITION_SQL} THEN 1 ELSE 0 END) AS known,
                SUM(CASE WHEN c.status = 'active' AND c.mastered_at IS NULL AND NOT COALESCE(${LEARNED_CONDITION_SQL}, 0) THEN 1 ELSE 0 END) AS learning,
                SUM(CASE WHEN c.status = 'backlog' AND c.mastered_at IS NULL THEN 1 ELSE 0 END) AS backlog
         FROM cards c
         LEFT JOIN progress p ON p.card_id = c.id
         WHERE c.language = ? AND c.theme = ?`
      )
      .get(language, item.theme);
    const known = row.known ?? 0;
    const learning = row.learning ?? 0;
    const backlog = row.backlog ?? 0;
    const target = item.target;
    const canActivate = Math.min(Math.max(target - known - learning, 0), backlog, MAX_WORDS_PER_REQUEST);
    return {
      type: 'words',
      theme: item.theme,
      label: `Слова темы «${item.theme}»`,
      detail: `знаешь ${Math.min(known, target)} из ${target}${learning > 0 ? `, ещё ${learning} в учёбе` : ''}`,
      done: known >= target,
      link: learning > 0 ? `/study?language=${language}&theme=${encodeURIComponent(item.theme)}` : null,
      can_activate: canActivate
    };
  }

  if (item.type === 'topic') {
    const row = db
      .prepare(
        `SELECT t.title, tp.read_at FROM theory_topics t
         LEFT JOIN theory_progress tp ON tp.topic_id = t.id
         WHERE t.slug = ?`
      )
      .get(item.slug);
    if (!row) return null;
    return { type: 'topic', label: `Грамматика: ${row.title}`, detail: row.read_at ? 'прочитано' : null, done: Boolean(row.read_at), link: `/theory/topics/${item.slug}` };
  }

  if (item.type === 'reading') {
    const row = db
      .prepare(
        `SELECT r.title, rp.best_score, rp.best_score_total FROM reading_texts r
         LEFT JOIN reading_progress rp ON rp.text_id = r.id
         WHERE r.slug = ?`
      )
      .get(item.slug);
    if (!row) return null;
    const scored = row.best_score_total > 0;
    return {
      type: 'reading',
      label: `Текст: ${row.title}`,
      detail: scored ? `лучший результат ${row.best_score}/${row.best_score_total}` : null,
      done: scored && row.best_score / row.best_score_total >= 0.8,
      link: `/theory/reading/${item.slug}`
    };
  }

  if (item.type === 'dialogue') {
    const row = db
      .prepare(
        `SELECT d.title, dp.read_at FROM dialogues d
         LEFT JOIN dialogue_progress dp ON dp.dialogue_id = d.id
         WHERE d.slug = ?`
      )
      .get(item.slug);
    if (!row) return null;
    return { type: 'dialogue', label: `Диалог: ${row.title}`, detail: row.read_at ? 'пройден' : null, done: Boolean(row.read_at), link: `/theory/dialogues/${item.slug}` };
  }

  return null;
}

function personalState(db, slug) {
  const started = db.prepare('SELECT started_at FROM life_challenge_started WHERE slug = ?').get(slug);
  const completions = db
    .prepare('SELECT id, completed_at, note FROM life_challenge_completions WHERE slug = ? ORDER BY completed_at DESC, id DESC')
    .all(slug);
  return { started_at: started?.started_at ?? null, completions };
}

export function withState(db, challenge) {
  const prep = challenge.prep.map((item, index) => {
    const status = prepStatus(db, item, challenge.language);
    return status && { index, ...status };
  }).filter(Boolean);
  const { started_at, completions } = personalState(db, challenge.slug);
  return {
    slug: challenge.slug,
    language: challenge.language,
    goal: challenge.goal,
    difficulty: challenge.difficulty,
    title: challenge.title,
    task: challenge.task,
    tip: challenge.tip,
    prep,
    prep_done: prep.filter((p) => p.done).length,
    started_at,
    completions,
    times_done: completions.length,
    last_completed_at: completions[0]?.completed_at ?? null
  };
}

export function listLifeChallengeStates(db, language) {
  return LIFE_CHALLENGES.filter((c) => !language || c.language === language).map((c) => withState(db, c));
}
