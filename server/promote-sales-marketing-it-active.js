import { db } from './db/index.js';

// One-off (2026-09-12): activate the new sales/marketing/IT theme right
// away, rather than through the normal oldest-theme-first backlog drain
// (which would have surfaced other, older backlog themes first, or even
// resurfaced the cards just demoted in rebalance-en-active-sales-focus.js
// since their created_at predates this batch).
const THEME = 'продажи клиентам (маркетинг/IT)';

function run() {
  const ids = db
    .prepare("SELECT id FROM cards WHERE language = 'en' AND theme = ? AND status = 'backlog'")
    .all(THEME)
    .map((r) => r.id);

  const activate = db.prepare(`UPDATE cards SET status = 'active', activated_at = datetime('now') WHERE id = ?`);
  const addProgress = db.prepare('INSERT INTO progress (card_id) VALUES (?)');

  const run = db.transaction((ids) => {
    for (const id of ids) {
      activate.run(id);
      addProgress.run(id);
    }
  });
  run(ids);

  console.log(`Activated ${ids.length} cards in theme "${THEME}".`);
  console.log(
    'Active en cards now:',
    db.prepare("SELECT COUNT(*) c FROM cards WHERE language = 'en' AND status = 'active'").get().c
  );
}

run();
