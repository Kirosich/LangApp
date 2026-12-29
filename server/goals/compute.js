import { computeVocab } from '../vocab/compute.js';
import { learnedDates } from '../vocab/learnedDates.js';

// Vocabulary goal (2026-12-29): «знать N слов к дате». Progress is the
// vocabulary counter (computeVocab().known). The pace and everything the
// goal tunes come from the user's own last PACE_DAYS:
// - pace: words that became known per day (learnedDates -- real learning,
//   placement-test words left out, so the pace isn't inflated by the test);
// - conversion: of the cards introduced from the backlog, the share that
//   end up known -- the quota is "needed per day / conversion";
// - minutes per word: time on the language per word learned.
// The day's quota is cached in vocab_goals so it doesn't drift during the day.
const PACE_DAYS = 14;
const QUOTA_MIN = 1;
export const QUOTA_MAX = 25;
const MINUTES_MIN = 10;
const MINUTES_MAX = 120;

function today() {
  return new Date().toISOString().slice(0, 10);
}

function daysBetween(from, to) {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000);
}

export function getGoal(db, language) {
  return db.prepare('SELECT * FROM vocab_goals WHERE language = ?').get(language) || null;
}

function sinceIso(days) {
  return new Date(Date.now() - days * 86400000).toISOString();
}

// The user's recent rhythm, PACE_DAYS back.
function recentRates(db, language) {
  const since = sinceIso(PACE_DAYS);
  const learned = learnedDates(db, language).filter((at) => at >= since).length;
  const introduced = db
    .prepare(`SELECT COUNT(*) AS n FROM cards WHERE language = ? AND activated_at >= datetime('now', '-${PACE_DAYS} days')`)
    .get(language).n;
  const minutes = db
    .prepare(
      `SELECT COALESCE(SUM((julianday(ended_at) - julianday(started_at)) * 24 * 60), 0) AS m FROM study_sessions
       WHERE ended_at IS NOT NULL AND language = ? AND started_at >= ?`
    )
    .get(language, since).m;
  return {
    pace: learned / PACE_DAYS,
    // Reviews of older cards turn words known too, so this can exceed 1;
    // clamp so a quiet fortnight doesn't send the quota to the ceiling.
    conversion: introduced > 0 ? Math.min(1, Math.max(0.3, learned / introduced)) : 0.6,
    minutesPerWord: learned > 0 ? minutes / learned : null
  };
}

// `draft` ({ target, deadline }) previews a goal before it's saved.
export function goalStatus(db, language, draft = null) {
  const known = computeVocab(db, language).known;
  const goal = draft ? { ...draft, start_known: known, created_at: null } : getGoal(db, language);
  if (!goal) return null;
  const t = today();
  const daysLeft = Math.max(1, daysBetween(t, goal.deadline));
  const remaining = Math.max(0, goal.target - known);
  const neededPerDay = remaining / daysLeft;
  const rates = recentRates(db, language);
  const projected = Math.round(known + rates.pace * daysLeft);
  const quota = remaining === 0 ? QUOTA_MIN : Math.min(QUOTA_MAX, Math.max(QUOTA_MIN, Math.ceil(neededPerDay / rates.conversion)));
  const minutesPerDay = rates.minutesPerWord
    ? Math.min(MINUTES_MAX, Math.max(MINUTES_MIN, Math.round((neededPerDay * rates.minutesPerWord) / 5) * 5))
    : null;
  return {
    language,
    target: goal.target,
    deadline: goal.deadline,
    start_known: goal.start_known,
    created_at: goal.created_at,
    known,
    remaining,
    done: remaining === 0,
    days_left: daysBetween(t, goal.deadline),
    needed_per_day: Math.round(neededPerDay * 10) / 10,
    pace_per_day: Math.round(rates.pace * 10) / 10,
    projected,
    on_track: projected >= goal.target,
    quota,
    // At the ceiling and still short -- the date is out of reach at any
    // sane daily load; say so instead of quietly failing.
    quota_capped: quota === QUOTA_MAX && neededPerDay / rates.conversion > QUOTA_MAX,
    minutes_per_day: minutesPerDay,
    pace_days: PACE_DAYS
  };
}

// Today's new-cards quota from the goal, cached per day; null without a goal.
export function goalQuota(db, language) {
  const goal = getGoal(db, language);
  if (!goal) return null;
  const t = today();
  if (goal.quota_date === t && goal.quota != null) return goal.quota;
  const { quota } = goalStatus(db, language);
  db.prepare('UPDATE vocab_goals SET quota = ?, quota_date = ? WHERE language = ?').run(quota, t, language);
  return quota;
}

export function setGoal(db, language, target, deadline) {
  const known = computeVocab(db, language).known;
  db.prepare(
    `INSERT INTO vocab_goals (language, target, deadline, start_known) VALUES (?, ?, ?, ?)
     ON CONFLICT(language) DO UPDATE SET target = excluded.target, deadline = excluded.deadline,
       start_known = excluded.start_known, created_at = datetime('now'), quota = NULL, quota_date = NULL`
  ).run(language, target, deadline, known);
}

export function deleteGoal(db, language) {
  db.prepare('DELETE FROM vocab_goals WHERE language = ?').run(language);
}
