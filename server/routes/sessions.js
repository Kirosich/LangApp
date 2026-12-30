import { Router } from 'express';
import { db } from '../db/index.js';
import { onSessionEnd } from '../gamification/onSessionEnd.js';
import { BADGE_DEFINITIONS } from '../gamification/badgeDefinitions.js';
import { notifyBadges } from '../notifications/service.js';

export const sessionsRouter = Router();

const VALID_SESSION_TYPES = new Set([
  'study',
  'quiz_choice',
  'quiz_typing',
  'quiz_matching',
  'quiz_sentence',
  'theory_drill',
  'quiz_listening',
  'level_exam',
  'reading',
  'media_exam',
  'proficiency_test',
  'theory_read',
  'dialogue',
  'quiz_typing_reverse',
  // Allowed by the DB CHECK since 2026-09-28 but missing here until
  // 2026-12-11, so these sessions were rejected (400, swallowed by the
  // client) and their time never counted.
  'leech_drill',
  'daily_challenge',
  'placement',
  'context_check',
  'practice_phrase'
]);

sessionsRouter.post('/start', (req, res) => {
  const { session_type, language } = req.body;
  if (!VALID_SESSION_TYPES.has(session_type)) {
    return res.status(400).json({ error: `session_type must be one of: ${[...VALID_SESSION_TYPES].join(', ')}` });
  }
  // Only 'kz'/'en' get stored -- anything else (missing, '', a mixed
  // "Все" session) stays NULL, since there's no single language to
  // attribute a mixed session's time to.
  const sessionLanguage = language === 'kz' || language === 'en' ? language : null;

  const info = db.prepare('INSERT INTO study_sessions (session_type, language) VALUES (?, ?)').run(session_type, sessionLanguage);
  res.status(201).json({ id: info.lastInsertRowid });
});

sessionsRouter.post('/:id/end', (req, res) => {
  const { id } = req.params;
  const cardsReviewed = Number.isInteger(req.body.cards_reviewed) ? req.body.cards_reviewed : 0;
  const correctCount = Number.isInteger(req.body.correct_count) ? req.body.correct_count : null;
  // Seconds the client was backgrounded before this end call -- the
  // session is closed as of the moment it went hidden, not now, so the
  // idle gap isn't counted as study time. Clamped so ended_at never
  // lands before started_at.
  const idleSeconds = Number.isInteger(req.body.idle_seconds) && req.body.idle_seconds > 0 ? req.body.idle_seconds : 0;

  const updateAndCheck = db.transaction(() => {
    const existing = db.prepare('SELECT ended_at FROM study_sessions WHERE id = ?').get(id);
    if (!existing) return null;
    // Ended once already (a retried or doubled end call): keep the first
    // end -- a second one would push ended_at later and inflate the minutes.
    if (existing.ended_at) return [];
    db.prepare(`UPDATE study_sessions SET ended_at = MAX(started_at, datetime('now', ?)), cards_reviewed = ?, correct_count = ? WHERE id = ?`).run(
      `-${idleSeconds} seconds`,
      cardsReviewed,
      correctCount,
      id
    );

    const session = db.prepare('SELECT * FROM study_sessions WHERE id = ?').get(id);
    return onSessionEnd(db, session);
  });

  const newlyEarnedCodes = updateAndCheck();
  if (newlyEarnedCodes === null) return res.status(404).json({ error: 'Session not found' });

  notifyBadges(newlyEarnedCodes);

  const newlyEarnedBadges = newlyEarnedCodes.map((code) => BADGE_DEFINITIONS.find((b) => b.code === code));
  res.json({ newly_earned_badges: newlyEarnedBadges });
});
