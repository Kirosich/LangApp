const CREDENTIALS_KEY = 'langapp_credentials';

export function getStoredCredentials() {
  return localStorage.getItem(CREDENTIALS_KEY);
}

export function setStoredCredentials(username, password) {
  const encoded = btoa(`${username}:${password}`);
  localStorage.setItem(CREDENTIALS_KEY, encoded);
  return encoded;
}

export function clearStoredCredentials() {
  localStorage.removeItem(CREDENTIALS_KEY);
}

export function newRequestId() {
  if (globalThis.crypto?.randomUUID) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`;
}

class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

// A deploy restarts the server for a few seconds, and nginx answers 502/503
// meanwhile -- the request never reached the app, so it's safe to repeat
// (any method). A GET is also repeated after a dropped connection or a
// 504. Up to ~10 s, then the error goes to the page as before.
const RETRY_DELAYS = [700, 1200, 2000, 3000, 3500];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchWithRetry(path, init) {
  const isGet = !init.method || init.method === 'GET';
  for (let attempt = 0; ; attempt++) {
    const canRetry = attempt < RETRY_DELAYS.length && navigator.onLine !== false;
    try {
      const res = await fetch(path, init);
      if (canRetry && (res.status === 502 || res.status === 503 || (isGet && res.status === 504))) {
        await sleep(RETRY_DELAYS[attempt]);
        continue;
      }
      return res;
    } catch (err) {
      if (!(canRetry && isGet)) throw err;
      await sleep(RETRY_DELAYS[attempt]);
    }
  }
}

export function isTransientError(e) {
  return !e?.status || e.status >= 500;
}

async function apiFetch(path, options = {}) {
  const credentials = getStoredCredentials();
  const headers = { ...(options.headers || {}) };
  if (credentials) headers.Authorization = `Basic ${credentials}`;
  if (options.body) headers['Content-Type'] = 'application/json';

  const res = await fetchWithRetry(path, { ...options, headers });

  // A response from an older login must never invalidate the current login
  // or deliver its data to a screen now operating under another account.
  if (getStoredCredentials() !== credentials) throw new ApiError('Сессия изменилась', 409);
  if (res.status === 401) {
    clearStoredCredentials();
    throw new ApiError('Unauthorized', 401);
  }
  if (!res.ok) {
    let message = `Request failed: ${res.status}`;
    try {
      const data = await res.json();
      if (data?.error) message = data.error;
      if (data?.errors) message = data.errors.join(', ');
    } catch {
      // response wasn't JSON, keep default message
    }
    throw new ApiError(message, res.status);
  }
  if (res.status === 204) return null;
  const data = await res.json();
  if (getStoredCredentials() !== credentials) throw new ApiError('Сессия изменилась', 409);
  return data;
}

export async function verifyCredentials(username, password) {
  const encoded = btoa(`${username}:${password}`);
  const res = await fetch('/api/stats', { headers: { Authorization: `Basic ${encoded}` } });
  if (!res.ok) return false;
  setStoredCredentials(username, password);
  return true;
}

function withQuery(path, params = {}) {
  const qs = new URLSearchParams(Object.fromEntries(Object.entries(params).filter(([, v]) => v)));
  const suffix = qs.toString() ? `?${qs}` : '';
  return `${path}${suffix}`;
}

export const api = {
  getAnalyticsSettings: () => apiFetch('/api/product-analytics/settings'),
  setAnalyticsSettings: (enabled) => apiFetch('/api/product-analytics/settings',{method:'PUT',body:JSON.stringify({enabled})}),
  getStats: (params = {}) => apiFetch(withQuery('/api/stats', params)),
  getTimeSeries: (language, range) => apiFetch(withQuery('/api/stats/time', { language, range })),
  getDueCards: (params = {}) => apiFetch(withQuery('/api/cards/due', params)),
  getWorkout: (params = {}) => apiFetch(withQuery('/api/cards/workout', params)),
  getLeechDrillCards: (params = {}) => apiFetch(withQuery('/api/cards/leech-drill', params)),
  rateLeechDrillCard: (id, rating) => apiFetch(`/api/cards/${id}/leech-drill-rating`, { method: 'POST', body: JSON.stringify({ rating }) }),
  getCards: (params = {}) => apiFetch(withQuery('/api/cards', params)),
  createCard: (card) => apiFetch('/api/cards', { method: 'POST', body: JSON.stringify(card) }),
  updateCard: (id, card) => apiFetch(`/api/cards/${id}`, { method: 'PUT', body: JSON.stringify(card) }),
  deleteCard: (id) => apiFetch(`/api/cards/${id}`, { method: 'DELETE' }),
  // request_id: one per rating press, unchanged on retries -- the server
  // applies a press once (server/routes/cards.js, review_requests).
  reviewCard: (id, quality, request_id = newRequestId(), hint_used = false, asked_direction) =>
    apiFetch(`/api/cards/${id}/review`, { method: 'POST', body: JSON.stringify({ quality, request_id, hint_used, asked_direction }) }),
  contextCheckAvailable: () => apiFetch('/api/context-check/available'),
  contextCheckSummary: () => apiFetch('/api/context-check/summary'),
  getWritingFocus: (language) => apiFetch(withQuery('/api/writing-focus', { language })),
  addWritingFocus: (source_type,source_id,topic_slug) => apiFetch('/api/writing-focus',{method:'POST',body:JSON.stringify({source_type,source_id,topic_slug})}),
  startWritingFocus: (id) => apiFetch('/api/writing-focus/'+id+'/start',{method:'POST'}),
  submitWritingFocus: (id,stage,answers) => apiFetch('/api/writing-focus/'+id+'/submit',{method:'POST',body:JSON.stringify({stage,answers})}),
  removeWritingFocus: (id) => apiFetch('/api/writing-focus/'+id,{method:'DELETE'}),
  getPracticePhrases: (language) => apiFetch(withQuery('/api/practice-phrases', { language })),
  savePracticePhrase: (card_id, text, request_id) => apiFetch('/api/practice-phrases', { method: 'POST', body: JSON.stringify({ card_id, text, request_id }) }),
  contextCheckNext: () => apiFetch('/api/context-check/next', { method: 'POST', body: '{}' }),
  contextCheckAnswer: (id, answer) => apiFetch(`/api/context-check/${id}/answer`, { method: 'POST', body: JSON.stringify({ answer }) }),
  getQuiz: (params = {}) => apiFetch(withQuery('/api/quiz', params)),
  startSession: (sessionType, language) =>
    apiFetch('/api/sessions/start', { method: 'POST', body: JSON.stringify({ session_type: sessionType, language }) }),
  endSession: (id, cardsReviewed, correctCount = null, idleSeconds = 0) =>
    apiFetch(`/api/sessions/${id}/end`, {
      method: 'POST',
      body: JSON.stringify({ cards_reviewed: cardsReviewed, correct_count: correctCount, idle_seconds: idleSeconds })
    }),
  getTheoryCourses: () => apiFetch('/api/theory/courses'),
  getTheoryCourse: (id) => apiFetch(`/api/theory/courses/${id}`),
  createTheoryCourse: (course) => apiFetch('/api/theory/courses', { method: 'POST', body: JSON.stringify(course) }),
  updateTheoryCourse: (id, course) => apiFetch(`/api/theory/courses/${id}`, { method: 'PUT', body: JSON.stringify(course) }),
  deleteTheoryCourse: (id) => apiFetch(`/api/theory/courses/${id}`, { method: 'DELETE' }),
  getTheoryBlock: (id) => apiFetch(`/api/theory/blocks/${id}`),
  createTheoryBlock: (courseId, block) =>
    apiFetch(`/api/theory/courses/${courseId}/blocks`, { method: 'POST', body: JSON.stringify(block) }),
  updateTheoryBlock: (id, block) => apiFetch(`/api/theory/blocks/${id}`, { method: 'PUT', body: JSON.stringify(block) }),
  deleteTheoryBlock: (id) => apiFetch(`/api/theory/blocks/${id}`, { method: 'DELETE' }),
  createTheoryItem: (blockId, item) =>
    apiFetch(`/api/theory/blocks/${blockId}/items`, { method: 'POST', body: JSON.stringify(item) }),
  updateTheoryItem: (id, item) => apiFetch(`/api/theory/items/${id}`, { method: 'PUT', body: JSON.stringify(item) }),
  deleteTheoryItem: (id) => apiFetch(`/api/theory/items/${id}`, { method: 'DELETE' }),
  getGamificationSummary: (language) => apiFetch(withQuery('/api/gamification/summary', { language })),
  getHeatmap: (days = 90) => apiFetch(withQuery('/api/gamification/heatmap', { days })),
  getCumulative: () => apiFetch('/api/gamification/cumulative'),
  getTopicsBreakdown: () => apiFetch('/api/gamification/topics-breakdown'),
  getBadges: (language) => apiFetch(withQuery('/api/gamification/badges', { language })),
  getAccuracyTrend: () => apiFetch('/api/gamification/accuracy-trend'),
  getListeningAccuracyTrend: () => apiFetch('/api/gamification/listening-accuracy-trend'),
  getProblemCards: (language) => apiFetch(withQuery('/api/gamification/problem-cards', { language })),
  getMilestones: () => apiFetch('/api/gamification/milestones'),
  getVocab: (language) => apiFetch(withQuery('/api/vocab', { language })),
  getLearnedSeries: (language, range) => apiFetch(withQuery('/api/vocab/learned', { language, range })),
  getGoal: (language) => apiFetch(withQuery('/api/goals', { language })),
  previewGoal: (language, target, deadline) => apiFetch(withQuery('/api/goals/preview', { language, target, deadline })),
  setGoal: (language, target, deadline) => apiFetch('/api/goals', { method: 'PUT', body: JSON.stringify({ language, target, deadline }) }),
  deleteGoal: (language) => apiFetch(withQuery('/api/goals', { language }), { method: 'DELETE' }),
  getPlacementSummary: (language) => apiFetch(withQuery('/api/placement', { language })),
  getPlacementBatch: (language, level, size) => apiFetch(withQuery('/api/placement/batch', { language, level, size })),
  answerPlacement: (cardId, known) => apiFetch('/api/placement/answer', { method: 'POST', body: JSON.stringify({ card_id: cardId, known }) }),
  undoPlacement: (cardId) => apiFetch('/api/placement/undo', { method: 'POST', body: JSON.stringify({ card_id: cardId }) }),
  getLifeChallenges: (language) => apiFetch(withQuery('/api/life-challenges', { language })),
  getWriting: () => apiFetch('/api/writing'),
  getFriends: () => apiFetch('/api/friends'),
  setMyName: (name) => apiFetch('/api/friends/me', { method: 'PUT', body: JSON.stringify({ name }) }),
  updateMyProfile: (patch) => apiFetch('/api/friends/me', { method: 'PUT', body: JSON.stringify(patch) }),
  getAppearance: () => apiFetch('/api/appearance'),
  setAppearance: (accent) => apiFetch('/api/appearance', {method:'PUT',body:JSON.stringify({accent})}),
  getNotifications: () => apiFetch('/api/notifications'),
  getNotificationInbox: (full=true) => apiFetch('/api/notifications/inbox?limit='+(full?'50':'0')),
  readNotification: (id) => apiFetch('/api/notifications/read', {method:'POST',body:JSON.stringify({id})}),
  readAllNotifications: (through_id) => apiFetch('/api/notifications/read', {method:'POST',body:JSON.stringify({through_id})}),
  getProfile: (username) => apiFetch(`/api/friends/profile/${encodeURIComponent(username)}`),
  createInvite: () => apiFetch('/api/friends/invites', { method: 'POST' }),
  deleteInvite: (code) => apiFetch(`/api/friends/invites/${code}`, { method: 'DELETE' }),
  acceptInvite: (code) => apiFetch(`/api/friends/accept/${code}`, { method: 'POST' }),
  removeFriend: (username) => apiFetch(`/api/friends/${encodeURIComponent(username)}`, { method: 'DELETE' }),
  getInvite: (code) => apiFetch(`/api/join/${code}`),
  joinWithInvite: (code, username, password) => apiFetch(`/api/join/${code}`, { method: 'POST', body: JSON.stringify({ username, password }) }),
  addWriting: (text, share = false) => apiFetch('/api/writing', { method: 'POST', body: JSON.stringify({ text, share }) }),
  shareWriting: (id) => apiFetch(`/api/writing/${id}/share`, { method: 'POST' }),
  unshareWriting: (id) => apiFetch(`/api/writing/${id}/share`, { method: 'DELETE' }),
  getFriendsFeed: () => apiFetch('/api/friends/feed'),
  getFriendsWeek: () => apiFetch('/api/friends/week'),
  getRoomInvites: () => apiFetch('/api/rooms'),
  createRoom: (guest) => apiFetch('/api/rooms', { method: 'POST', body: JSON.stringify({ guest }) }),
  getRoom: (id) => apiFetch(`/api/rooms/${id}`),
  rematchRoom: (id) => apiFetch(`/api/rooms/${id}/rematch`, { method: 'POST' }),
  readyRoom: (id, ready) => apiFetch(`/api/rooms/${id}/ready`, { method: 'POST', body: JSON.stringify({ ready }) }),
  answerRoom: (id, q, choice) => apiFetch(`/api/rooms/${id}/answer`, { method: 'POST', body: JSON.stringify({ q, choice }) }),
  getTelegram: () => apiFetch('/api/telegram'),
  claimTelegram: (token) => apiFetch(`/api/telegram/claim/${token}`, { method: 'POST' }),
  linkTelegram: () => apiFetch('/api/telegram/link', { method: 'POST' }),
  unlinkTelegram: () => apiFetch('/api/telegram/link', { method: 'DELETE' }),
  getDuel: (id) => apiFetch(`/api/duels/${id}`),
  deleteDuel: (id) => apiFetch(`/api/duels/${id}`, { method: 'DELETE' }),
  answerDuel: (id, answers, ms) => apiFetch(`/api/duels/${id}/answers`, { method: 'POST', body: JSON.stringify({ answers, ms }) }),
  addComment: (sharedId, body) => apiFetch(`/api/friends/feed/${sharedId}/comments`, { method: 'POST', body: JSON.stringify({ body }) }),
  deleteComment: (id) => apiFetch(`/api/friends/comments/${id}`, { method: 'DELETE' }),
  deleteWriting: (id) => apiFetch(`/api/writing/${id}`, { method: 'DELETE' }),
  getLifeChallenge: (slug) => apiFetch(`/api/life-challenges/${slug}`),
  startLifeChallenge: (slug) => apiFetch(`/api/life-challenges/${slug}/start`, { method: 'POST' }),
  postponeLifeChallenge: (slug) => apiFetch(`/api/life-challenges/${slug}/start`, { method: 'DELETE' }),
  completeLifeChallenge: (slug, note) =>
    apiFetch(`/api/life-challenges/${slug}/complete`, { method: 'POST', body: JSON.stringify({ note }) }),
  activateLifeChallengeWords: (slug, index) => apiFetch(`/api/life-challenges/${slug}/prep/${index}/activate`, { method: 'POST' }),
  getWeeklyRecap: () => apiFetch('/api/gamification/weekly-recap'),
  getTheoryTopics: (language) => apiFetch(withQuery('/api/theory', { language })),
  getTheoryThemeLinks: () => apiFetch('/api/theory/theme-links'),
  getParadigmTypes: (language) => apiFetch(withQuery('/api/theory/paradigms/types', { language })),
  getRandomParadigm: (language, type) => apiFetch(withQuery('/api/theory/paradigms/random', { language, type })),
  getTheoryDrills: (slug) => apiFetch(`/api/theory/${slug}/drills`),
  getDialogues: (language) => apiFetch(withQuery('/api/dialogues', { language })),
  getDialogue: (slug) => apiFetch(`/api/dialogues/${slug}`),
  markDialogueRead: (slug) => apiFetch(`/api/dialogues/${slug}/read`, { method: 'POST' }),
  getQuests: (language) => apiFetch(withQuery('/api/quests', { language })),
  getRandomTheoryDrills: (params) => apiFetch(withQuery('/api/theory/drills/random', params)),
  getTheoryCategories: (language) => apiFetch(withQuery('/api/theory/categories', { language })),
  getTheoryTopic: (slug) => apiFetch(`/api/theory/${slug}`),
  markTheoryTopicRead: (slug) => apiFetch(`/api/theory/${slug}/read`, { method: 'POST' }),
  getKnownCards: (language) => apiFetch(withQuery('/api/cards/known', { language })),
  masterCard: (id) => apiFetch(`/api/cards/${id}/master`, { method: 'POST' }),
  setCardDirection: (id, direction) =>
    apiFetch(`/api/cards/${id}/direction`, { method: 'POST', body: JSON.stringify({ direction }) }),
  unmasterCard: (id) => apiFetch(`/api/cards/${id}/unmaster`, { method: 'POST' }),
  demoteCard: (id) => apiFetch(`/api/cards/${id}/demote`, { method: 'POST' }),
  getBacklogSummary: () => apiFetch('/api/backlog/summary'),
  getBacklogSettings: () => apiFetch('/api/backlog/settings'),
  updateBacklogSettings: (language, newCardsPerDay) =>
    apiFetch('/api/backlog/settings', { method: 'PUT', body: JSON.stringify({ language, new_cards_per_day: newCardsPerDay }) }),
  setLanguageEnabled: (language, enabled) =>
    apiFetch('/api/backlog/settings', { method: 'PUT', body: JSON.stringify({ language, enabled }) }),
  boostBacklog: (language, count) =>
    apiFetch('/api/backlog/boost', { method: 'POST', body: JSON.stringify({ language, count }) }),
  getExamLevels: (language) => apiFetch(withQuery('/api/exam/levels', { language })),
  getExamQuestions: (language, level) => apiFetch(withQuery('/api/exam/questions', { language, level })),
  submitExamAttempt: (language, level, answers, issue_id) =>
    apiFetch('/api/exam/attempts', { method: 'POST', body: JSON.stringify({ language, level, answers, issue_id }) }),
  getCoachingSummary: (language) => apiFetch(withQuery('/api/coaching/summary', { language })),
  getReadingTexts: (language) => apiFetch(withQuery('/api/reading', { language })),
  getReadingText: (slug) => apiFetch(`/api/reading/${slug}`),
  markReadingRead: (slug) => apiFetch(`/api/reading/${slug}/read`, { method: 'POST' }),
  submitReadingExercises: (slug, answers) =>
    apiFetch(`/api/reading/${slug}/exercises`, { method: 'POST', body: JSON.stringify({ answers }) }),
  getMediaList: (languageFocus) => apiFetch(withQuery('/api/media', { language_focus: languageFocus })),
  getMediaEntry: (id) => apiFetch(`/api/media/${id}`),
  getMediaExamQuestions: (id) => apiFetch(`/api/media/${id}/exam/questions`),
  submitMediaExamAttempt: (id, answers) =>
    apiFetch(`/api/media/${id}/exam/attempts`, { method: 'POST', body: JSON.stringify({ answers }) }),
  getProficiencyTests: () => apiFetch('/api/proficiency-tests'),
  startProficiencyTest: (language, target_level) =>
    apiFetch('/api/proficiency-tests', { method: 'POST', body: JSON.stringify({ language, target_level }) }),
  getProficiencyTest: (id) => apiFetch(`/api/proficiency-tests/${id}`),
  getProficiencyVocabQuestions: (id) => apiFetch(`/api/proficiency-tests/${id}/sections/vocabulary/questions`),
  submitProficiencyVocab: (id, answers, issue_id) =>
    apiFetch(`/api/proficiency-tests/${id}/sections/vocabulary`, { method: 'POST', body: JSON.stringify({ answers, issue_id }) }),
  getProficiencyGrammarQuestions: (id) => apiFetch(`/api/proficiency-tests/${id}/sections/grammar/questions`),
  submitProficiencyGrammar: (id, answers, issue_id) =>
    apiFetch(`/api/proficiency-tests/${id}/sections/grammar`, { method: 'POST', body: JSON.stringify({ answers, issue_id }) }),
  completeProficiencyTest: (id) => apiFetch(`/api/proficiency-tests/${id}/complete`, { method: 'POST' }),
  getProficiencyListeningQuestions: (id) => apiFetch(`/api/proficiency-tests/${id}/sections/listening/questions`),
  submitProficiencyListening: (id, answers, issue_id) =>
    apiFetch(`/api/proficiency-tests/${id}/sections/listening`, { method: 'POST', body: JSON.stringify({ answers, issue_id }) }),
  skipProficiencyListening: (id, reason) =>
    apiFetch(`/api/proficiency-tests/${id}/sections/listening/skip`, { method: 'POST', body: JSON.stringify({ reason }) })
};

export function endSessionOnUnload(id, cardsReviewed, correctCount = null, idleSeconds = 0) {
  const credentials = getStoredCredentials();
  if (!credentials) return;
  fetch(`/api/sessions/${id}/end`, {
    method: 'POST',
    keepalive: true,
    headers: { Authorization: `Basic ${credentials}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ cards_reviewed: cardsReviewed, correct_count: correctCount, idle_seconds: idleSeconds })
  }).catch(() => {});
}

export { ApiError };
