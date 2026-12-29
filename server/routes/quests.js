import { Router } from 'express';
import { db } from '../db/index.js';
import { sumMinutes } from './stats.js';
import { mondayOf, weekTotals } from './gamification.js';
import { goalStatus } from '../goals/compute.js';
import { learnedDates } from '../vocab/learnedDates.js';

export const questsRouter = Router();

// Quests are computed on the fly from study_sessions/cards/xp_events --
// the same tables and aggregate patterns every other stats endpoint
// already uses (weekTotals, sumMinutes). No new progress-tracking table:
// there's nothing to get out of sync, and nothing to migrate later.
const DAILY_CARDS_GOAL = 15;
const DAILY_MINUTES_GOAL = 15;
const WEEKLY_DAYS_GOAL = 5;
const WEEKLY_CARDS_GOAL = 80;
const WEEKLY_WORDS_GOAL = 10;
// Reading theory/dialogues and other non-question activities can be valid
// without a card counter, but opening and instantly exiting a quiz is not.
const MEANINGFUL_SESSION = "(cards_reviewed > 0 OR (session_type IN ('reading','media_exam','theory_read','dialogue') AND ended_at > started_at))";

function quest(code, title, progress, goal) {
  return { code, title, progress: Math.min(progress, goal), goal, done: progress >= goal };
}

// One rotating "practice something other than cards" slot, cycling daily
// through grammar drills / reading / dialogues so all three show up over
// time without permanently adding 3 more quests to grind every single day.
// Deterministic on the date (not random per request) so it doesn't flicker
// across reloads or multiple sessions in the same day.
const ROTATING_ACTIVITIES = [
  { code: 'daily_grammar', title: 'Пройти дриллы по грамматике', sessionType: 'theory_drill' },
  { code: 'daily_reading', title: 'Пройти текст для чтения', sessionType: 'reading' },
  { code: 'daily_dialogue', title: 'Пройти диалог', sessionType: 'dialogue' }
];

function daysSinceEpoch(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
}

// language omitted -> exact old behavior (mixed across both languages).
// Passed -> every underlying query is scoped to study_sessions.language
// (session-level metrics: cards/minutes/session-count) or cards.language
// (word-level metric: weekTotals' words_learned, which doesn't depend on
// session tagging at all). Sessions without a language (pre-existing
// history, or the "Все" tab) don't count toward either language's
// session-level quests -- same "unattributed" boundary as everywhere
// else per-language tracking was added today.
questsRouter.get('/', (req, res) => {
  const { language } = req.query;
  const today = new Date().toISOString().slice(0, 10);
  const thisWeekMonday = mondayOf(today);
  const languageClause = language ? 'AND language = ?' : '';
  const languageParam = language ? [language] : [];

  const cardsToday = db
    .prepare(
      `SELECT COALESCE(SUM(cards_reviewed), 0) AS c FROM study_sessions WHERE ended_at IS NOT NULL AND date(started_at) = ? ${languageClause}`
    )
    .get(today, ...languageParam).c;
  const minutesToday = sumMinutes(`AND date(started_at) = ? ${languageClause}`, [today, ...languageParam]);
  const sessionsToday = db
    .prepare(
      `SELECT COUNT(*) AS c FROM study_sessions WHERE ended_at IS NOT NULL AND ${MEANINGFUL_SESSION} AND date(started_at) = ? ${languageClause}`
    )
    .get(today, ...languageParam).c;

  const todaysActivity = ROTATING_ACTIVITIES[daysSinceEpoch(today) % ROTATING_ACTIVITIES.length];
  const rotatingCount = db
    .prepare(
      `SELECT COUNT(*) AS c FROM study_sessions
       WHERE ended_at IS NOT NULL AND ${MEANINGFUL_SESSION} AND session_type = ? AND date(started_at) = ? ${languageClause}`
    )
    .get(todaysActivity.sessionType, today, ...languageParam).c;

  // «Письмо дня» (2026-12-18): a daily goal of its own, not part of the
  // rotation -- writing every day is the point (the user's article and
  // agreement errors only fade with regular output, see writing.js).
  const writingToday = db
    .prepare(`SELECT COUNT(*) AS c FROM writing_entries WHERE date(created_at) = ? ${languageClause}`)
    .get(today, ...languageParam).c;

  const week = weekTotals(db, thisWeekMonday, today, language);
  const cardsThisWeek = db
    .prepare(
      `SELECT COALESCE(SUM(cards_reviewed), 0) AS c FROM study_sessions
       WHERE ended_at IS NOT NULL AND date(started_at) BETWEEN ? AND ? ${languageClause}`
    )
    .get(thisWeekMonday, today, ...languageParam).c;
  const daysActiveThisWeek = db
    .prepare(
      `SELECT COUNT(DISTINCT date(started_at)) AS c FROM study_sessions
       WHERE ended_at IS NOT NULL AND ${MEANINGFUL_SESSION} AND date(started_at) BETWEEN ? AND ? ${languageClause}`
    )
    .get(thisWeekMonday, today, ...languageParam).c;

  // A vocabulary goal (server/goals/compute.js) sets the numbers: minutes
  // from the user's own minutes per learned word, cards so the day's new
  // ones get their first two looks, new words for the week from the needed
  // daily pace. Never below the fixed defaults.
  const goal = language ? goalStatus(db, language) : null;
  // New words this week, counted like the «Новые слова» chart (became known
  // this week; placement-test words left out). Without a language, the old
  // weekTotals count.
  const newWordsThisWeek = language
    ? learnedDates(db, language).filter((at) => at.slice(0, 10) >= thisWeekMonday).length
    : week.words_learned;
  const cardsGoal = goal && !goal.done ? Math.max(DAILY_CARDS_GOAL, goal.quota * 2) : DAILY_CARDS_GOAL;
  const minutesGoal = goal && !goal.done && goal.minutes_per_day ? Math.max(DAILY_MINUTES_GOAL, goal.minutes_per_day) : DAILY_MINUTES_GOAL;
  const wordsGoal = goal && !goal.done ? Math.max(WEEKLY_WORDS_GOAL, Math.ceil(goal.needed_per_day * 7)) : WEEKLY_WORDS_GOAL;

  res.json({
    daily: [
      quest('daily_cards', `Выполнить ${cardsGoal} заданий сегодня`, cardsToday, cardsGoal),
      quest('daily_minutes', `Позаниматься ${minutesGoal} минут сегодня`, minutesToday, minutesGoal),
      quest('daily_session', 'Завершить хотя бы одно занятие сегодня', sessionsToday, 1),
      quest(todaysActivity.code, todaysActivity.title, rotatingCount, 1),
      quest('daily_writing', 'Написать письмо дня', writingToday, 1)
    ],
    weekly: [
      quest('weekly_days', `Заниматься ${WEEKLY_DAYS_GOAL} дней на этой неделе`, daysActiveThisWeek, WEEKLY_DAYS_GOAL),
      quest('weekly_cards', `Выполнить ${WEEKLY_CARDS_GOAL} заданий на этой неделе`, cardsThisWeek, WEEKLY_CARDS_GOAL),
      quest('weekly_words', `Выучить ${wordsGoal} новых слов на этой неделе`, newWordsThisWeek, wordsGoal)
    ]
  });
});
