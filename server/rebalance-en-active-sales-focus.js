import { db } from './db/index.js';

// One-off data fix (2026-09-12): user wants the active English deck more
// focused on sales-to-clients vocab for marketing/IT work (see
// seed-vocab-en-sales-marketing-it.js). Rather than growing the active set
// further, trim it first by moving back to backlog:
//  - a handful of stray single-word A1 leftovers with no real theme fit
//    (Run/Bread/Water/Tree/Sun/One/Today) from an early seed batch
//  - about half of "связки речи" (30 -> 15), which was overrepresented and
//    had redundant near-synonyms (nevertheless/nonetheless, thereby/
//    thereafter, ...) -- kept the higher-frequency half
//  - a handful of the least work-relevant "синонимы", "эмоции" and
//    "абстракции" items
//  - two "устойчивые сочетания" that overlapped least with client work
const IDS_TO_BACKLOG = [
  // stray A1 leftovers (глаголы/еда/природа/числа-время, no thematic fit)
  9, 7, 6, 10, 8, 13, 15,
  // связки речи -- trimmed to the 15 highest-frequency connectors
  242, 265, 263, 262, 254, 266, 259, 257, 252, 268, 256, 258, 248, 269, 261,
  // синонимы
  24, 18, 23, 17, 20,
  // эмоции
  41, 42,
  // абстракции
  27, 31,
  // устойчивые сочетания
  279, 280,
];

function run() {
  const clearProgress = db.prepare('DELETE FROM progress WHERE card_id = ?');
  const backlogCard = db.prepare(
    `UPDATE cards SET status = 'backlog', activated_at = NULL
     WHERE id = ? AND language = 'en' AND status = 'active'`
  );

  let moved = 0;
  const migrate = db.transaction((ids) => {
    for (const id of ids) {
      const info = backlogCard.run(id);
      if (info.changes > 0) {
        clearProgress.run(id);
        moved += 1;
      }
    }
  });
  migrate(IDS_TO_BACKLOG);

  console.log(`Moved ${moved} of ${IDS_TO_BACKLOG.length} cards back to backlog.`);
  console.log(
    'Active en cards remaining:',
    db.prepare("SELECT COUNT(*) c FROM cards WHERE language = 'en' AND status = 'active'").get().c
  );
}

run();
