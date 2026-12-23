// What a profile can look like and what unlocks each piece (2026-12-23).
// Unlocks are earned by real work only -- XP level, words actually known,
// a passed level exam, duel wins -- never by time or streaks. The client
// gets this list with the progress numbers and greys out what's locked;
// the server re-checks on save.
//
// need: { level } English XP level, { words } known English words,
//       { exam } passed English level exam, { duelWins } won duels.

export const COLORS = [
  { key: 'indigo', label: 'Индиго' },
  { key: 'teal', label: 'Бирюза' },
  { key: 'rose', label: 'Роза', need: { level: 3 } },
  { key: 'amber', label: 'Янтарь', need: { words: 300 } },
  { key: 'emerald', label: 'Изумруд', need: { exam: 'A2' } },
  { key: 'violet', label: 'Фиалка', need: { duelWins: 3 } },
  { key: 'sky', label: 'Небо', need: { level: 8 } },
  { key: 'gold', label: 'Золото', need: { exam: 'B1' } },
];

export const AVATARS = [
  { emoji: '🙂' },
  { emoji: '🐱' },
  { emoji: '🐶' },
  { emoji: '🦊' },
  { emoji: '🐼', need: { level: 2 } },
  { emoji: '🎧', need: { level: 3 } },
  { emoji: '🎸', need: { level: 4 } },
  { emoji: '🎤', need: { level: 5 } },
  { emoji: '📚', need: { words: 200 } },
  { emoji: '🧠', need: { words: 500 } },
  { emoji: '🦉', need: { words: 1000 } },
  { emoji: '⚔️', need: { duelWins: 1 } },
  { emoji: '🥷', need: { duelWins: 5 } },
  { emoji: '🏆', need: { duelWins: 10 } },
  { emoji: '🗽', need: { exam: 'A2' } },
  { emoji: '🚀', need: { exam: 'B1' } },
  { emoji: '👑', need: { exam: 'B2' } },
  { emoji: '🐉', need: { level: 10 } },
];

export function needLabel(need) {
  if (!need) return null;
  if (need.level) return `уровень ${need.level}`;
  if (need.words) return `${need.words} слов`;
  if (need.exam) return `экзамен ${need.exam}`;
  if (need.duelWins) return `${need.duelWins} побед в дуэлях`;
  return null;
}

export function isUnlocked(need, stats) {
  if (!need) return true;
  if (need.level) return stats.level >= need.level;
  if (need.words) return stats.words >= need.words;
  if (need.exam) return stats.exams.includes(need.exam);
  if (need.duelWins) return stats.duelWins >= need.duelWins;
  return false;
}
