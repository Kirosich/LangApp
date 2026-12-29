// «Письмо дня» for Claude: read the user's texts and write feedback back.
//   docker exec langapp-app-1 node scripts/writing.js pending        -- texts without feedback
//   docker exec langapp-app-1 node scripts/writing.js all            -- every text, with feedback
//   docker exec -i langapp-app-1 node scripts/writing.js feedback <id> < feedback.txt
// Primary user's DB by default; DB_PATH=/app/data/users/<name>.db for another.
import { db } from '../db/index.js';

const [cmd, id] = process.argv.slice(2);

function show(e) {
  console.log(`\n=== #${e.id} · ${e.created_at} · ${e.language} · ${e.text.split(/\s+/).length} words ===\n${e.text}`);
  if (e.feedback) console.log(`\n--- feedback (${e.feedback_at}) ---\n${e.feedback}`);
}

if (cmd === 'phrases') {
  const rows = db.prepare(`SELECT p.*, c.term FROM practice_phrases p JOIN cards c ON c.id=p.card_id
    WHERE p.feedback IS NULL ORDER BY p.id`).all();
  for (const row of rows) console.log(`\n=== Phrase #${row.id} · ${row.language} · target: ${row.term} ===\n${row.text}`);
  if (!rows.length) console.log('No unchecked phrases.');
} else if (cmd === 'phrase-feedback' && id) {
  const chunks = [];
  for await (const c of process.stdin) chunks.push(c);
  const feedback = Buffer.concat(chunks).toString('utf8').trim();
  if (!feedback) throw new Error('Feedback text expected on stdin');
  const info = db.prepare("UPDATE practice_phrases SET feedback=?, feedback_at=datetime('now') WHERE id=?").run(feedback,id);
  if (!info.changes) throw new Error(`No phrase #${id}`);
  console.log(`Feedback saved for phrase #${id}.`);
} else if (cmd === 'pending' || cmd === 'all') {
  const rows = db.prepare(`SELECT * FROM writing_entries ${cmd === 'pending' ? 'WHERE feedback IS NULL' : ''} ORDER BY created_at, id`).all();
  if (rows.length === 0) console.log(cmd === 'pending' ? 'No texts waiting for feedback.' : 'No texts yet.');
  rows.forEach(show);
} else if (cmd === 'feedback' && id) {
  const chunks = [];
  for await (const c of process.stdin) chunks.push(c);
  const feedback = Buffer.concat(chunks).toString('utf8').trim();
  if (!feedback) throw new Error('Feedback text expected on stdin');
  const info = db.prepare(`UPDATE writing_entries SET feedback = ?, feedback_at = datetime('now') WHERE id = ?`).run(feedback, id);
  if (info.changes === 0) throw new Error(`No entry #${id}`);
  console.log(`Feedback saved for #${id}.`);
} else {
  console.log('Usage: node scripts/writing.js pending | all | feedback <id> < file | phrases | phrase-feedback <id> < file');
  process.exit(1);
}
