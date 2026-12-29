import { LEARNED_CONDITION_SQL } from '../db/learned.js';

// When each currently known word became known: its second review (the
// learned condition needs 2+ reviews) or a manual «уже знаю». Words the
// placement test marked as known are left out -- they were known before.
// review_log only goes back to 2026-10-04 (see CLAUDE.md), so older SRS
// learning has no date and is skipped. Returns ISO timestamps.
export function learnedDates(db, language) {
  return db
    .prepare(
      `SELECT COALESCE(c.mastered_at,
         (SELECT r.reviewed_at FROM review_log r WHERE r.card_id = c.id ORDER BY r.reviewed_at LIMIT 1 OFFSET 1)) AS at
       FROM cards c LEFT JOIN progress p ON p.card_id = c.id
       WHERE c.language = ? AND ${LEARNED_CONDITION_SQL}
         AND NOT (c.mastered_at IS NOT NULL AND EXISTS (SELECT 1 FROM placement_results pr WHERE pr.card_id = c.id AND pr.correct = 1))`
    )
    .all(language)
    .filter((r) => r.at)
    .map((r) => new Date(r.at.includes('T') ? r.at : `${r.at.replace(' ', 'T')}Z`).toISOString());
}
