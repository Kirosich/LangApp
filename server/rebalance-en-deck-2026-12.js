// One-off (2026-12-09), PRIMARY DB ONLY -- changes personal learning state,
// never run via scripts/for-each-db.js.
//
// Lightens the active English deck now that English is the only language
// being studied. 70% of English reviews were Again; the worst offenders
// were B2/C1 cards activated back in Aug-Sep (before the Kazakh focus put
// English on hold) that have never once been rated above Again. Those go
// back to the backlog -- same effect as POST /api/cards/:id/demote (status
// backlog, progress row removed); review_log history is kept. With the
// backlog now handing out the easiest CEFR level first (backlog/introduce.js),
// they come back only after the B1/B2 material.
//
// Cards the user added on request in December are left alone. Also lowers
// the English daily intro quota from 8 to 5 (agreed with the user).
import { db } from './db/index.js';

const CUTOFF = '2026-12-01';

const candidates = db
  .prepare(
    `SELECT c.id, c.term, c.level FROM cards c
     WHERE c.language = 'en' AND c.status = 'active' AND c.mastered_at IS NULL
       AND c.activated_at < ?
       AND EXISTS (SELECT 1 FROM review_log r WHERE r.card_id = c.id)
       AND NOT EXISTS (SELECT 1 FROM review_log r WHERE r.card_id = c.id AND r.rating > 1)
     ORDER BY c.id`
  )
  .all(CUTOFF);

const demote = db.prepare(`UPDATE cards SET status = 'backlog', activated_at = NULL WHERE id = ?`);
const dropProgress = db.prepare('DELETE FROM progress WHERE card_id = ?');

db.transaction(() => {
  for (const card of candidates) {
    demote.run(card.id);
    dropProgress.run(card.id);
  }
  db.prepare(`UPDATE intro_settings SET new_cards_per_day = 5 WHERE language = 'en'`).run();
})();

console.log(`Moved ${candidates.length} English cards back to the backlog:`);
console.log(candidates.map((c) => `${c.term} (${c.level})`).join(', '));
const active = db
  .prepare(`SELECT COUNT(*) AS n FROM cards WHERE language = 'en' AND status = 'active' AND mastered_at IS NULL`)
  .get().n;
console.log(`Active English cards now: ${active}. English new cards/day: 5.`);
