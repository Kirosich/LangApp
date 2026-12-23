import crypto from 'node:crypto';
import { db, primaryDb, dbForUser, currentUsername, runWithDb } from '../db/index.js';
import { createTelegramClient } from './api.js';
import { getStatsSnapshot, getDueSnapshot, getWeeklyRecapSnapshot, hadSessionToday, enabledLanguages } from './queries.js';
import { buildMorningReminder, buildAfternoonReminder, buildEveningReminder, buildChallengeNudges, buildChallengeStatus, buildGoalsRecapLines, getChallengeStates } from './goals.js';
import { nextAlmatyOccurrence } from './almatyTime.js';
import { BADGE_DEFINITIONS } from '../gamification/badgeDefinitions.js';

const LANGUAGE_LABEL = { kz: 'Казахский', en: 'English' };

// Module-level state: set once by startTelegramBot() if credentials are
// configured. notifyLevelUp/notifyBadges below are safe no-ops otherwise,
// so routes can call them unconditionally without checking "is the bot
// running" themselves.
let client = null;
let primaryChatId = null; // TELEGRAM_CHAT_ID: the primary user's chat, linked via .env
let botUsername = null;

// Per-user chats (stage 6 of the social features): every user can link
// their own Telegram through a one-time /start code; the primary user is
// also linked through TELEGRAM_CHAT_ID. A link in telegram_links wins.
function chatFor(username) {
  const row = primaryDb.prepare('SELECT chat_id FROM telegram_links WHERE username = ?').get(username);
  if (row) return row.chat_id;
  return username === process.env.AUTH_USER ? primaryChatId : null;
}

function userForChat(chatId) {
  const row = primaryDb.prepare('SELECT username FROM telegram_links WHERE chat_id = ?').get(String(chatId));
  if (row) return row.username;
  return String(chatId) === primaryChatId ? process.env.AUTH_USER : null;
}

function linkedUsers() {
  const users = new Set(primaryDb.prepare('SELECT username FROM telegram_links').all().map((r) => r.username));
  if (primaryChatId) users.add(process.env.AUTH_USER);
  return [...users].filter((u) => chatFor(u) && dbForUser(u));
}

function appLink(path) {
  return process.env.APP_URL && path ? `\n${process.env.APP_URL.replace(/\/$/, '')}${path}` : '';
}

// Runs `action(chatId)` for every linked user inside that user's DB, so
// db-based queries see their data. One user's failure doesn't stop others.
async function forEachLinkedUser(action) {
  for (const username of linkedUsers()) {
    const chatId = chatFor(username);
    try {
      await runWithDb(dbForUser(username), () => action(chatId));
    } catch (err) {
      console.error(`[telegram] task for ${username} failed:`, err.message);
    }
  }
}

// One-time code for the "Подключить Telegram" button (routes/telegram.js).
export function createLinkCode(username) {
  const code = crypto.randomBytes(9).toString('base64url');
  primaryDb.prepare(`INSERT INTO telegram_link_codes (code, username, expires_at) VALUES (?, ?, datetime('now', '+1 day'))`).run(code, username);
  return { code, url: botUsername ? `https://t.me/${botUsername}?start=${code}` : null };
}

export function telegramStatus(username) {
  return { enabled: Boolean(client), linked: Boolean(chatFor(username)), bot: botUsername };
}

export function unlinkTelegram(username) {
  primaryDb.prepare('DELETE FROM telegram_links WHERE username = ?').run(username);
}

// Bot -> app linking (the main way): a token for this chat, sent as a link.
function chatLinkUrl(chatId) {
  if (!process.env.APP_URL) return null;
  const token = crypto.randomBytes(12).toString('base64url');
  primaryDb.prepare(`INSERT INTO telegram_chat_tokens (token, chat_id, expires_at) VALUES (?, ?, datetime('now', '+1 day'))`).run(token, chatId);
  return `${process.env.APP_URL.replace(/\/$/, '')}/tg/${token}`;
}

// Opening that link while logged in: link the chat to this user.
export function claimChatToken(token, username) {
  const row = primaryDb.prepare(`SELECT chat_id FROM telegram_chat_tokens WHERE token = ? AND expires_at > datetime('now')`).get(token);
  if (!row) return false;
  primaryDb.transaction(() => {
    primaryDb.prepare('DELETE FROM telegram_links WHERE username = ? OR chat_id = ?').run(username, row.chat_id);
    primaryDb.prepare('INSERT INTO telegram_links (username, chat_id) VALUES (?, ?)').run(username, row.chat_id);
    primaryDb.prepare('DELETE FROM telegram_chat_tokens WHERE token = ?').run(token);
  })();
  client?.sendMessage(row.chat_id, `Готово, ${username}! Буду напоминать позаниматься (10:00, 15:00, 20:00 — только если ещё не занимался) и писать о друзьях.\n\n${HELP_TEXT}`).catch(() => {});
  return true;
}

function linkByCode(code, chatId) {
  const row = primaryDb.prepare(`SELECT username FROM telegram_link_codes WHERE code = ? AND expires_at > datetime('now')`).get(code);
  if (!row) return null;
  primaryDb.transaction(() => {
    primaryDb.prepare('DELETE FROM telegram_links WHERE username = ? OR chat_id = ?').run(row.username, String(chatId));
    primaryDb.prepare('INSERT INTO telegram_links (username, chat_id) VALUES (?, ?)').run(row.username, String(chatId));
    primaryDb.prepare('DELETE FROM telegram_link_codes WHERE code = ?').run(code);
  })();
  return row.username;
}

function byLanguage(counts) {
  return Object.entries(counts)
    .map(([lang, count]) => `${LANGUAGE_LABEL[lang] ?? lang}: ${count}`)
    .join(', ');
}

function formatStats(s) {
  return [
    `Уровень ${s.level} (${s.level_name.ru}) — ${s.total_xp} XP`,
    `Streak: ${s.streak} дн.`,
    `Выучено слов: ${byLanguage(s.learned_by_language)}`,
    `Время сегодня: ${s.minutes_today} мин, за неделю: ${s.minutes_week} мин`
  ].join('\n');
}

function formatDue(d) {
  return [
    `К повторению сейчас: ${byLanguage(d.due_by_language)}`,
    `Новых из склада сегодня ещё введётся: ${byLanguage(d.new_remaining_by_language)}`
  ].join('\n');
}

// Leads with real ability (vocabulary growth, real-life challenges done);
// streak and minutes were dropped 2026-12-09 -- the user finds them
// meaningless as a measure of progress.
function formatRecap(r, goalLines) {
  return ['📊 Неделя', ...goalLines, `📚 Карточек повторено: ${r.cards_reviewed} · активных дней: ${r.days_active} / 7`].join('\n');
}

const HELP_TEXT = [
  '/challenge — задание из жизни в работе или предложение на сегодня',
  '/stats — уровень, XP, streak, слов выучено, время',
  '/due — сколько карточек ждёт сегодня',
  '/help — этот список'
].join('\n');

function handleCommand(text) {
  const command = text.trim().split(/\s+/)[0].toLowerCase().replace(/@.*$/, '');
  if (command === '/stats') return formatStats(getStatsSnapshot(db));
  if (command === '/due') return formatDue(getDueSnapshot(db));
  if (command === '/challenge') return buildChallengeStatus(getChallengeStates(db, enabledLanguages(db)));
  if (command === '/help' || command === '/start') return HELP_TEXT;
  return null; // unknown command -- stay silent rather than guessing what was meant
}

async function pollLoop() {
  let offset = 0;
  for (;;) {
    let updates;
    try {
      updates = await client.getUpdates(offset, 30);
    } catch (err) {
      console.error('[telegram] getUpdates failed:', err.message);
      await new Promise((resolve) => setTimeout(resolve, 5000));
      continue;
    }

    for (const update of updates) {
      offset = update.update_id + 1;
      const message = update.message;
      if (!message?.text) continue;

      const chatId = String(message.chat.id);
      const [command, arg] = message.text.trim().split(/\s+/);

      // Linking: the "Подключить Telegram" button opens /start <code>.
      if (command === '/start' && arg) {
        const linked = linkByCode(arg, chatId);
        const text = linked
          ? `Готово, ${linked}! Буду напоминать позаниматься (10:00, 15:00, 20:00 — только если ещё не занимался) и писать о друзьях.\n\n${HELP_TEXT}`
          : 'Ссылка устарела. Открой LangApp → Настройки → Telegram и нажми «Подключить» ещё раз.';
        await client.sendMessage(chatId, text).catch((err) => console.error('[telegram] sendMessage failed:', err.message));
        continue;
      }

      // Everyone else: only linked chats get answers, from their own data.
      const username = userForChat(chatId);
      if (!username) {
        // Not linked yet: reply with a link that links this chat in the app.
        const url = chatLinkUrl(chatId);
        const text = url
          ? `Привет! Чтобы связать этот чат с LangApp, открой ссылку (если попросит — войди в свой аккаунт):\n${url}`
          : 'Чтобы подключить бота, открой LangApp → Настройки → Telegram → «Подключить».';
        await client.sendMessage(chatId, text).catch(() => {});
        continue;
      }

      let reply;
      try {
        reply = runWithDb(dbForUser(username), () => handleCommand(message.text));
      } catch (err) {
        console.error('[telegram] command handling failed:', err.message);
        continue;
      }
      if (!reply) continue;

      await client.sendMessage(chatId, reply).catch((err) => console.error('[telegram] sendMessage failed:', err.message));
    }
  }
}

// Self-rescheduling timer: each firing recomputes the next occurrence
// from the current real time rather than relying on any persisted
// state, so a container restart just re-derives the correct delay --
// there's nothing to "recover".
function scheduleRecurring({ hour, minute, weekday = null }, action) {
  function fire() {
    action().catch((err) => console.error('[telegram] scheduled task failed:', err.message));
    scheduleRecurring({ hour, minute, weekday }, action);
  }
  const delay = nextAlmatyOccurrence({ hour, minute, weekday }).getTime() - Date.now();
  setTimeout(fire, delay);
}

function totalDueNow() {
  const due = getDueSnapshot(db);
  return Object.values(due.due_by_language).reduce((sum, n) => sum + n, 0);
}

// Each reminder only fires if nothing was done today (Almaty) yet.
// Every scheduled message goes to each linked user, built from their DB.
const sendMorningReminderIfNeeded = () =>
  forEachLinkedUser(async (chatId) => {
    if (hadSessionToday(db)) return;
    await client.sendMessage(chatId, buildMorningReminder({ totalDue: totalDueNow() }));
  });

const sendAfternoonReminderIfNeeded = () =>
  forEachLinkedUser(async (chatId) => {
    if (hadSessionToday(db)) return;
    await client.sendMessage(chatId, buildAfternoonReminder({ totalDue: totalDueNow() }));
  });

const sendEveningReminderIfNeeded = () =>
  forEachLinkedUser(async (chatId) => {
    if (hadSessionToday(db)) return; // studied already today (Almaty) -- stay quiet
    const states = getChallengeStates(db, enabledLanguages(db));
    await client.sendMessage(chatId, buildEveningReminder({ totalDue: totalDueNow(), states }));
  });

// Midday: real-life challenges in progress, on day 1/3/7 after starting.
const sendChallengeNudges = () =>
  forEachLinkedUser(async (chatId) => {
    for (const text of buildChallengeNudges(getChallengeStates(db, enabledLanguages(db)))) {
      await client.sendMessage(chatId, text);
    }
  });

const sendWeeklyRecap = () =>
  forEachLinkedUser(async (chatId) => {
    const goalLines = buildGoalsRecapLines(db, enabledLanguages(db), LANGUAGE_LABEL);
    await client.sendMessage(chatId, formatRecap(getWeeklyRecapSnapshot(db), goalLines));
  });

// Both notify* functions are safe to call unconditionally from routes,
// bot or no bot -- they're no-ops until startTelegramBot() has actually
// configured a client. Hooks into the *existing* XP/badge logic
// (cards.js /review and /master, theoryReference.js /read, sessions.js
// /:id/end) rather than recomputing level-up or badge state separately.
// Level-ups and badges go to the chat of whoever earned them -- the user
// of the current request (2026-12-23: before, every user's went to the
// primary chat).
export function notifyLevelUp(newLevel) {
  notifyUser(currentUsername(), `🎉 Новый уровень: ${newLevel}!`, undefined, { app: false });
}

export function notifyBadges(badgeCodes) {
  if (!badgeCodes?.length) return;
  const username = currentUsername();
  for (const code of badgeCodes) {
    const badge = BADGE_DEFINITIONS.find((b) => b.code === code);
    if (badge) notifyUser(username, `${badge.icon} Новый бейдж: ${badge.title} — ${badge.description}`, undefined, { app: false });
  }
}

// A message to one user, if they've linked Telegram (friend events etc.).
// Friend events go both to Telegram and to the site (a pop-up, see
// routes/notifications.js); your own level-ups/badges only to Telegram --
// the app celebrates those on the spot already.
export function notifyUser(username, text, path, { app = true } = {}) {
  if (!username) return;
  if (app) {
    try {
      primaryDb.prepare('INSERT INTO app_notifications (username, text, path) VALUES (?, ?, ?)').run(username, text, path || null);
    } catch (err) {
      console.error('[notify] in-app insert failed:', err.message);
    }
  }
  if (!client) return;
  const chatId = chatFor(username);
  if (!chatId) return;
  client.sendMessage(chatId, text + appLink(path)).catch((err) => console.error('[telegram] notify failed:', err.message));
}

export function startTelegramBot() {
  const token = process.env.TELEGRAM_BOT_TOKEN;

  if (!token) {
    console.warn('[telegram] TELEGRAM_BOT_TOKEN not set -- bot disabled, app runs normally.');
    return;
  }

  client = createTelegramClient(token);
  primaryChatId = process.env.TELEGRAM_CHAT_ID ? String(process.env.TELEGRAM_CHAT_ID) : null;
  client
    .getMe()
    .then((me) => {
      botUsername = me.username;
    })
    .catch((err) => console.error('[telegram] getMe failed:', err.message));

  pollLoop();
  scheduleRecurring({ hour: 13, minute: 0 }, sendChallengeNudges);
  scheduleRecurring({ hour: 10, minute: 0 }, sendMorningReminderIfNeeded);
  scheduleRecurring({ hour: 15, minute: 0 }, sendAfternoonReminderIfNeeded);
  scheduleRecurring({ hour: 20, minute: 0 }, sendEveningReminderIfNeeded);
  scheduleRecurring({ hour: 10, minute: 0, weekday: 1 }, sendWeeklyRecap); // 1 = Monday

  console.log('[telegram] bot started (long polling)');
}
