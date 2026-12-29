// Issued question sets for exams (see the question_issues migration).
// issue() remembers which questions went out; redeem() accepts an answer
// sheet only if it answers exactly those questions, each once, for the
// same exam, within MAX_AGE_HOURS, and only the first time.
const MAX_AGE_HOURS = 6;

export function issue(db, kind, ref, keys) {
  return Number(db.prepare('INSERT INTO question_issues (kind, ref, keys_json) VALUES (?, ?, ?)').run(kind, ref, JSON.stringify(keys)).lastInsertRowid);
}

// -> null when accepted (and the issue is now used), or { status, error }.
export function redeem(db, issueId, kind, ref, answerKeys) {
  const row = db.prepare('SELECT * FROM question_issues WHERE id = ?').get(Number(issueId) || 0);
  if (!row || row.kind !== kind || row.ref !== ref) return { status: 400, error: 'Эти вопросы выдавались не для этого экзамена' };
  if (row.used_at) return { status: 409, error: 'Эти ответы уже засчитаны' };
  const ageHours = (Date.now() - Date.parse(`${row.created_at.replace(' ', 'T')}Z`)) / 3600000;
  if (ageHours > MAX_AGE_HOURS) return { status: 410, error: 'Вопросы устарели — начни заново' };

  const issued = JSON.parse(row.keys_json).map(String);
  const given = answerKeys.map(String);
  const distinct = new Set(given);
  if (distinct.size !== given.length) return { status: 400, error: 'Ответ на один вопрос отправлен дважды' };
  if (given.length !== issued.length || !issued.every((k) => distinct.has(k))) {
    return { status: 400, error: 'Ответы должны быть ровно на выданные вопросы' };
  }
  const { changes } = db.prepare(`UPDATE question_issues SET used_at = datetime('now') WHERE id = ? AND used_at IS NULL`).run(row.id);
  if (changes !== 1) return { status: 409, error: 'Эти ответы уже засчитаны' };
  return null;
}
