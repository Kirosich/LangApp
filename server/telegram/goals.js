import { GOALS, LIFE_CHALLENGES_ENABLED } from '../config/lifeChallenges.js';
import { goalStatus } from '../goals/compute.js';
import { listLifeChallengeStates } from '../lifeChallenges/state.js';
import { computeVocab } from '../vocab/compute.js';
import { almatyDateString, almatyDayBoundsUtc } from './almatyTime.js';

// Goal-tied reminder texts (2026-12-09). The primary user finds streaks
// and minutes meaningless; what motivates is real ability and real-world
// use of the language toward their goals. So reminders talk about the
// real-life challenge in progress (server/config/lifeChallenges.js), its
// next prep step, and vocabulary growth -- never the streak.

const APP_URL = process.env.APP_URL || '';

// Messages go out with parse_mode HTML (telegram/api.js).
export function escapeHtml(text) {
  return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function goalLabel(key) {
  const goal = GOALS.find((g) => g.key === key);
  return goal ? `${goal.icon} ${goal.label}` : '';
}

function challengeLink(slug) {
  return APP_URL ? `\n${APP_URL}/challenges/${slug}` : '';
}

function daysSince(sqlUtc, now = new Date()) {
  return Math.floor((now.getTime() - Date.parse(`${sqlUtc.replace(' ', 'T')}Z`)) / 86400000);
}

function nextPrepStep(challenge) {
  return challenge.prep.find((p) => !p.done) ?? null;
}

function stepText(step) {
  return escapeHtml(step.type === 'words' ? `${step.label} — ${step.detail}` : step.label);
}

export function getChallengeStates(db, languages) {
  if (!LIFE_CHALLENGES_ENABLED) return [];
  return languages.flatMap((language) => listLifeChallengeStates(db, language));
}

// When nothing is in progress: one not-yet-done challenge from the easiest
// remaining tier, rotating by Almaty date so the suggestion changes daily
// but stays the same across reminders within one day.
export function pickSuggestion(states, date = new Date()) {
  const fresh = states.filter((c) => !c.started_at && c.times_done === 0);
  if (fresh.length === 0) return null;
  const minDifficulty = Math.min(...fresh.map((c) => c.difficulty));
  const tier = fresh.filter((c) => c.difficulty === minDifficulty);
  const dayNumber = Math.floor(Date.parse(`${almatyDateString(date)}T00:00:00Z`) / 86400000);
  return tier[dayNumber % tier.length];
}

function inProgressLines(challenge) {
  const lines = [`🌍 В работе: «${escapeHtml(challenge.title)}»`];
  const step = nextPrepStep(challenge);
  if (step) {
    lines.push(`Следующий шаг подготовки (${challenge.prep_done}/${challenge.prep.length} готово): ${stepText(step)}`);
  } else {
    lines.push('Подготовка готова — осталось сделать по-настоящему.');
  }
  return lines;
}

function suggestionLines(challenge) {
  return [`🌍 Задание к цели ${goalLabel(challenge.goal)}: <b>${escapeHtml(challenge.title)}</b>`, escapeHtml(challenge.task)];
}

// Three reminders a day (2026-12-19, the user asked for ~3), each only
// while nothing has been done today -- the first session or text silences
// the rest of the day. Morning: the day's plan; afternoon: the shortest
// way in; evening (below): words due plus the real-life challenge.
export function buildMorningReminder({ totalDue }) {
  return [
    'Доброе утро! План на сегодня:',
    totalDue > 0 ? `📚 Повторить слова: ${totalDue}` : '📚 Новые слова ждут в «Учить слова»',
    '✍️ Письмо дня: 5–7 предложений по-английски',
    'Хватит и 15 минут.'
  ].join('\n');
}

export function buildAfternoonReminder({ totalDue }) {
  return [
    'Сегодня ещё не было занятия.',
    `Самое короткое — 15 минут: ${totalDue > 0 ? `${totalDue} слов к повторению` : 'карточки'} и письмо дня.`
  ].join('\n');
}

// 20:00, only if there was no session today.
export function buildEveningReminder({ totalDue, states, date = new Date() }) {
  const blocks = [['Сегодня ещё не было занятия.', totalDue > 0 ? `📚 Слов к повторению: ${totalDue}` : null]];
  const started = states.filter((c) => c.started_at);
  if (started.length > 0) {
    blocks.push(...started.map((c) => [...inProgressLines(c), challengeLink(c.slug).trim()]));
  } else {
    const suggestion = pickSuggestion(states, date);
    if (suggestion) blocks.push([...suggestionLines(suggestion), challengeLink(suggestion.slug).trim()]);
  }
  return blocks.map((b) => b.filter(Boolean).join('\n')).join('\n\n');
}

// 13:00 nudge for challenges in progress, on day 1, 3 and 7 after taking
// one on -- a gentle cadence without storing "last nudged" anywhere.
const NUDGE_DAYS = new Set([1, 3, 7]);

export function buildChallengeNudges(states, now = new Date()) {
  return states
    .filter((c) => c.started_at && NUDGE_DAYS.has(daysSince(c.started_at, now)))
    .map((c) => {
      const days = daysSince(c.started_at, now);
      const step = nextPrepStep(c);
      const lines = step
        ? [
            `🌍 «${escapeHtml(c.title)}» в работе уже ${days} дн.`,
            `Следующий шаг подготовки: ${stepText(step)}.`,
            'Или делай сразу — подготовка не обязательна.'
          ]
        : [`🌍 Всё готово для «${escapeHtml(c.title)}». Осталось сделать по-настоящему:`, escapeHtml(c.task), c.tip ? `💡 ${escapeHtml(c.tip)}` : ''];
      return [...lines, challengeLink(c.slug).trim()].filter(Boolean).join('\n');
    });
}

// /challenge command: what's in progress, or today's suggestion.
export function buildChallengeStatus(states, date = new Date()) {
  if (!LIFE_CHALLENGES_ENABLED) return 'Задания из жизни пока отключены.';
  const started = states.filter((c) => c.started_at);
  if (started.length > 0) {
    return started.map((c) => [...inProgressLines(c), challengeLink(c.slug).trim()].filter(Boolean).join('\n')).join('\n\n');
  }
  const suggestion = pickSuggestion(states, date);
  if (!suggestion) return 'Все задания из жизни уже выполнены хотя бы раз 🎉';
  return ['Сейчас ничего не в работе. Предложение на сегодня:', ...suggestionLines(suggestion), challengeLink(suggestion.slug).trim()]
    .filter(Boolean)
    .join('\n');
}

function shortDate(iso) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', timeZone: 'UTC' });
}

// «🎯 Цель 2500 к 1 мар.: ещё 725 за 62 дн. — нужно 11.7/день, твой темп 14/день, успеваешь»
export function goalLine(g) {
  if (g.done) return `🎯 Цель ${g.target} слов достигнута 🎉`;
  const n = (x) => String(x).replace('.', ',');
  const head = `🎯 Цель ${g.target} к ${shortDate(g.deadline)}: ещё ${g.remaining} за ${Math.max(0, g.days_left)} дн. — нужно ${n(g.needed_per_day)}/день, твой темп ${n(g.pace_per_day)}/день`;
  return `${head}, ${g.on_track ? 'успеваешь ✅' : `к сроку будет ~${g.projected} — нужно быстрее`}`;
}

// Monday recap block: vocabulary growth per enabled language plus the
// real-life challenges done in the last 7 days.
export function buildGoalsRecapLines(db, languages, labels, now = new Date()) {
  const lines = [];
  for (const language of languages) {
    const vocab = computeVocab(db, language);
    const delta = vocab.week ? `, ${vocab.week.delta >= 0 ? '+' : ''}${vocab.week.delta} за неделю` : '';
    lines.push(`📖 Словарь (${labels[language] ?? language}): ${vocab.known}${delta}`);
    const g = goalStatus(db, language);
    if (g) lines.push(goalLine(g));
  }

  if (!LIFE_CHALLENGES_ENABLED) return lines;
  const weekStart = almatyDayBoundsUtc(new Date(now.getTime() - 6 * 86400000)).start;
  const done = db
    .prepare('SELECT slug FROM life_challenge_completions WHERE completed_at >= ? ORDER BY completed_at')
    .all(weekStart)
    .map((r) => r.slug);
  if (done.length > 0) {
    const states = getChallengeStates(db, languages);
    const titles = done.map((slug) => states.find((c) => c.slug === slug)?.title ?? slug);
    lines.push(`🌍 Заданий из жизни выполнено: ${done.length} — ${titles.map((t) => `«${escapeHtml(t)}»`).join(', ')}`);
  } else {
    lines.push('🌍 Заданий из жизни на этой неделе не было — /challenge подскажет, с чего начать');
  }
  return lines;
}
