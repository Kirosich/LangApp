import { goalQuota } from '../goals/compute.js';
const DEFAULT_PER_DAY = 8;

// Added 2026-09-03 while English was on hold for Kazakh; kept now that
// English is the only active language (2026-12): once this many active en
// cards are already due/overdue, stop introducing new ones from the
// backlog, so new words only arrive once the review queue is under control.
const STALE_GATE_LANGUAGE = 'en';
const STALE_GATE_THRESHOLD = 16;

const DUE_COUNT_QUERY = `
  SELECT COUNT(*) AS n FROM cards c
  JOIN progress p ON p.card_id = c.id
  WHERE c.language = ? AND c.status = 'active' AND c.mastered_at IS NULL
    AND (p.fsrs_due IS NULL OR p.fsrs_due <= ?)
`;

function isStaleGated(db, language) {
  if (language !== STALE_GATE_LANGUAGE) return false;
  const now = new Date().toISOString();
  const { n } = db.prepare(DUE_COUNT_QUERY).get(language, now);
  return n >= STALE_GATE_THRESHOLD;
}

// Easiest CEFR level first (2026-12-09): the English deck had been fed
// B2/C1 words ahead of B1 ones and ~70% of reviews ended in Again. Within
// a level, cards still go one theme at a time — ordered by the earliest
// created_at within each theme, so a theme is drained before the next one
// starts, rather than interleaving multiple themes at once.
const LEVEL_RANK_SQL = `CASE c.level WHEN 'A1' THEN 1 WHEN 'A2' THEN 2 WHEN 'B1' THEN 3 WHEN 'B2' THEN 4 WHEN 'C1' THEN 5 ELSE 6 END`;
// Placement-test cards not yet asked about are held back (see
// server/routes/placement.js) -- otherwise the drip would start feeding
// basic words the user already knows into SRS before the test sorts them.
const PLACEMENT_PENDING_SQL = `(c.placement = 1 AND NOT EXISTS (SELECT 1 FROM placement_results pr WHERE pr.card_id = c.id))`;
// Level gate (2026-12-12): while some level still has words the placement
// test hasn't asked about, nothing above that level is introduced. Without
// it, a new user who skipped the test got B1 words on day two -- the
// held-back A1/A2 core was simply jumped over. The lowest level with
// pending placement cards is the ceiling; once the test clears it, the
// ceiling moves up by itself. Levelless cards rank last (6), like in the
// ordering. No pending placement cards -> no ceiling.
export function placementLevelCeiling(db, language) {
  const row = db
    .prepare(`SELECT MIN(${LEVEL_RANK_SQL}) AS rank FROM cards c WHERE c.language = ? AND c.mastered_at IS NULL AND ${PLACEMENT_PENDING_SQL}`)
    .get(language);
  return row?.rank ?? null;
}

const CANDIDATES_QUERY = `
  SELECT c.id FROM cards c
  WHERE c.status = 'backlog' AND c.language = ? AND c.mastered_at IS NULL AND NOT ${PLACEMENT_PENDING_SQL}
    AND ${LEVEL_RANK_SQL} <= ?
  ORDER BY ${LEVEL_RANK_SQL} ASC, (
    SELECT MIN(created_at) FROM cards c2
    WHERE c2.theme = c.theme AND c2.language = c.language AND c2.level IS c.level
      AND c2.status = 'backlog' AND c2.mastered_at IS NULL
  ) ASC, c.created_at ASC
  LIMIT ?
`;

function promoteCards(db, cardIds) {
  const promote = db.prepare(`UPDATE cards SET status = 'active', activated_at = datetime('now') WHERE id = ?`);
  const addProgress = db.prepare('INSERT INTO progress (card_id) VALUES (?)');
  for (const id of cardIds) {
    promote.run(id);
    addProgress.run(id);
  }
}

export function isLanguageEnabled(db, language) {
  const row = db.prepare('SELECT enabled FROM intro_settings WHERE language = ?').get(language);
  return row ? row.enabled !== 0 : true;
}

// An active vocabulary goal sets the quota (server/goals/compute.js);
// without one, intro_settings as before.
function getPerDay(db, language) {
  const fromGoal = goalQuota(db, language);
  if (fromGoal != null) return fromGoal;
  const row = db.prepare('SELECT new_cards_per_day FROM intro_settings WHERE language = ?').get(language);
  return row?.new_cards_per_day ?? DEFAULT_PER_DAY;
}

/**
 * Introduces up to the remaining daily quota of backlog cards for a
 * language, respecting daily_intro_log so repeated calls in the same day
 * (e.g. multiple Study sessions) never exceed new_cards_per_day.
 * @returns {number} how many cards were introduced by this call
 */
export function introduceDailyBacklog(db, language) {
  if (!isLanguageEnabled(db, language)) return 0;
  if (isStaleGated(db, language)) return 0;

  const today = new Date().toISOString().slice(0, 10);
  const perDay = getPerDay(db, language);

  const logRow = db.prepare('SELECT count FROM daily_intro_log WHERE date = ? AND language = ?').get(today, language);
  const alreadyIntroduced = logRow?.count ?? 0;
  const remaining = perDay - alreadyIntroduced;
  if (remaining <= 0) return 0;

  const candidates = db.prepare(CANDIDATES_QUERY).all(language, placementLevelCeiling(db, language) ?? 99, remaining);
  if (candidates.length === 0) return 0;

  const run = db.transaction(() => {
    promoteCards(db, candidates.map((c) => c.id));
    db.prepare(
      `INSERT INTO daily_intro_log (date, language, count) VALUES (?, ?, ?)
       ON CONFLICT(date, language) DO UPDATE SET count = count + excluded.count`
    ).run(today, language, candidates.length);
  });
  run();

  return candidates.length;
}

/**
 * Promotes `count` extra backlog cards immediately, on top of (without
 * counting against) the regular daily quota.
 * @returns {number} how many cards were actually promoted (may be fewer
 *   than requested if the backlog runs out)
 */
export function boostIntroduceCards(db, language, count) {
  const candidates = db.prepare(CANDIDATES_QUERY).all(language, placementLevelCeiling(db, language) ?? 99, count);
  if (candidates.length === 0) return 0;

  const run = db.transaction(() => promoteCards(db, candidates.map((c) => c.id)));
  run();

  return candidates.length;
}

/**
 * Like boostIntroduceCards, but only from one card theme -- used when the
 * user explicitly asks for a theme's words (a real-life challenge's prep
 * list). Same easiest-level-first order; bypasses the daily quota and the
 * stale gate, since it's a deliberate request, not the automatic drip.
 * @returns {number} how many cards were promoted
 */
export function boostIntroduceThemeCards(db, language, theme, count) {
  const candidates = db
    .prepare(
      `SELECT c.id FROM cards c
       WHERE c.status = 'backlog' AND c.language = ? AND c.theme = ? AND c.mastered_at IS NULL AND NOT ${PLACEMENT_PENDING_SQL}
       ORDER BY ${LEVEL_RANK_SQL} ASC, c.created_at ASC
       LIMIT ?`
    )
    .all(language, theme, count);
  if (candidates.length === 0) return 0;

  const run = db.transaction(() => promoteCards(db, candidates.map((c) => c.id)));
  run();

  return candidates.length;
}
