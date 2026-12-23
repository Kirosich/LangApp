import { useState } from 'react';
import { api } from '../api/client';

// Comments under a letter shared with friends (social stage 3). The hint
// nudges toward useful feedback: point at a mistake and suggest the fix.
function formatTime(sqlDate) {
  return new Date(`${sqlDate.replace(' ', 'T')}Z`).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
}

export default function Comments({ sharedId, comments, me, onChange, placeholder = 'Комментарий или исправление…' }) {
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function send() {
    if (!draft.trim()) return;
    setBusy(true);
    setError('');
    try {
      onChange(await api.addComment(sharedId, draft.trim()));
      setDraft('');
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(id) {
    await api.deleteComment(id).catch(() => {});
    onChange(comments.filter((c) => c.id !== id));
  }

  return (
    <div className="space-y-2">
      {comments.map((c) => (
        <div key={c.id} className="rounded-lg bg-neutral-950 px-3 py-2">
          <div className="flex items-center justify-between text-xs text-neutral-500">
            <span>
              <b className="text-neutral-300">{c.name}</b> · {formatTime(c.created_at)}
            </span>
            {c.author === me && (
              <button onClick={() => remove(c.id)} className="hover:text-red-400">
                Удалить
              </button>
            )}
          </div>
          <p className="text-sm whitespace-pre-wrap mt-0.5">{c.body}</p>
        </div>
      ))}
      <div className="flex gap-2">
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          rows={1}
          placeholder={placeholder}
          className="min-w-0 flex-1 rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <button onClick={send} disabled={busy || !draft.trim()} className="shrink-0 rounded-lg bg-indigo-600 px-3 text-sm font-medium text-white disabled:opacity-50">
          ➤
        </button>
      </div>
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
}
