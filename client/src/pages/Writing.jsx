import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { useLanguage } from '../context/LanguageContext';
import Breadcrumbs from '../components/Breadcrumbs';
import Button from '../components/ui/Button';
import Comments from '../components/Comments';

// «Письмо дня» (2026-12-18): a few sentences in English every day, then a
// one-minute self-check on the user's systematic errors. Nothing checks the
// text automatically -- the user asks Claude for feedback, which is written
// back into the entry and shown under it.
const CHECKS = [
  'Каждое существительное: a, the или ничего?',
  'every / each / audience / he / she → глагол с -s',
  'Русское «это» не переводится как it’s: «Первое — это…» → The first thing was…'
];

function formatDate(sqlDate) {
  return new Date(`${sqlDate.replace(' ', 'T')}Z`).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
}

const words = (t) => (t.trim() ? t.trim().split(/\s+/).length : 0);

export default function Writing() {
  const {language:phraseLanguage}=useLanguage();
  const [phrases,setPhrases]=useState([]);
  useEffect(()=>{let alive=true;api.getPracticePhrases(phraseLanguage).then(r=>{if(alive)setPhrases(r)}).catch(()=>{});return()=>{alive=false};},[phraseLanguage]);
  const [entries, setEntries] = useState(null);
  const [text, setText] = useState('');
  const [checked, setChecked] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  // Share new texts with friends by default once chosen (per-browser convenience).
  const [shareNew, setShareNew] = useState(() => {
    try {
      return localStorage.getItem('langapp_share_writing') === '1';
    } catch {
      return false;
    }
  });

  const [me, setMe] = useState(null);

  useEffect(() => {
    api.getWriting().then(setEntries).catch((e) => setError(e.message));
    api.getFriends().then((d) => setMe(d.me)).catch(() => {});
  }, []);

  async function save() {
    setBusy(true);
    setError('');
    try {
      const entry = await api.addWriting(text, shareNew);
      setEntries((es) => [entry, ...(es || [])]);
      setText('');
      setChecked([]);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  function toggleShareNew(v) {
    setShareNew(v);
    try {
      localStorage.setItem('langapp_share_writing', v ? '1' : '0');
    } catch {
      // private mode -- fine
    }
  }

  async function toggleShare(e) {
    try {
      const updated = e.shared_id ? await api.unshareWriting(e.id) : await api.shareWriting(e.id);
      setEntries((es) => es.map((x) => (x.id === e.id ? updated : x)));
    } catch (err) {
      setError(err.message);
    }
  }

  async function remove(id) {
    if (!window.confirm('Удалить этот текст?')) return;
    try {
      await api.deleteWriting(id);
      setEntries((es) => es.filter((e) => e.id !== id));
    } catch (e) {
      setError(e.message);
    }
  }

  const allChecked = checked.length === CHECKS.length;

  return (
    <div className="p-4 max-w-lg mx-auto space-y-5 lg:max-w-2xl lg:p-6">
      <Breadcrumbs items={[{ label: 'Обучение', to: '/learn' }, { label: 'Письмо дня' }]} />
      <div>
        <h1 className="text-lg font-semibold">Письмо дня</h1>
        <p className="text-sm text-neutral-500 mt-1">
          5–7 предложений по-английски без переводчика: о прочитанном, о работе, о музыке. Потом минута проверки — и сохрани.
          Разбор попроси у Claude: «посмотри письма».
        </p>
      </div>

      <div className="space-y-3">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={8}
          placeholder="Today I read…"
          className="w-full rounded-xl border border-neutral-800 bg-neutral-900 p-3 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <div className="text-xs text-neutral-500">Слов: {words(text)}</div>

        <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-3 space-y-2">
          <div className="text-xs uppercase tracking-wide text-neutral-500">Минута проверки</div>
          {CHECKS.map((c, i) => (
            <label key={c} className="flex items-start gap-2 text-sm text-neutral-300 cursor-pointer">
              <input
                type="checkbox"
                className="mt-1 accent-indigo-500"
                checked={checked.includes(i)}
                onChange={(e) => setChecked((cs) => (e.target.checked ? [...cs, i] : cs.filter((x) => x !== i)))}
              />
              <span>{c}</span>
            </label>
          ))}
        </div>

        <label className="flex items-center gap-2 text-sm text-neutral-400 cursor-pointer">
          <input type="checkbox" className="accent-indigo-500" checked={shareNew} onChange={(e) => toggleShareNew(e.target.checked)} />
          Показать друзьям — они смогут прокомментировать
        </label>

        <Button onClick={save} disabled={busy || !text.trim()} className="w-full py-3 text-sm">
          {allChecked ? 'Сохранить' : 'Сохранить (проверка не пройдена до конца)'}
        </Button>
        {error && <p className="text-sm text-red-400">{error}</p>}
      </div>

      {phrases.length > 0 && (
        <details className="rounded-2xl border border-neutral-800 bg-neutral-900 p-4">
          <summary className="cursor-pointer list-none text-sm font-medium flex justify-between gap-2">
            <span>Короткие фразы из занятий · {phraseLanguage === 'kz' ? 'KZ' : 'EN'}</span><span className="text-neutral-400">{phrases.length}</span>
          </summary>
          <div className="mt-3 divide-y divide-neutral-800">
            {phrases.map(p=><article key={p.id} className="py-3 space-y-1.5">
              <p className="text-xs text-neutral-400">{p.term} · {formatDate(p.created_at)}</p>
              <p className="text-sm whitespace-pre-wrap">{p.text}</p>
              {p.feedback ? <p className="text-sm text-neutral-300 whitespace-pre-wrap">Разбор: {p.feedback}</p> : <p className="text-xs text-neutral-500">Не проверено</p>}
            </article>)}
          </div>
        </details>
      )}

      <div className="space-y-3">
        <h2 className="text-sm font-medium text-neutral-500">Мои тексты</h2>
        {entries === null && <p className="text-sm text-neutral-500">Загрузка…</p>}
        {entries?.length === 0 && <p className="text-sm text-neutral-500">Пока ничего. Первый текст — твоя стартовая точка.</p>}
        {entries?.map((e) => (
          <article key={e.id} className="rounded-xl border border-neutral-800 bg-neutral-900 p-4 space-y-3">
            <div className="flex items-center justify-between text-xs text-neutral-500">
              <span>
                {formatDate(e.created_at)} · {words(e.text)} слов
              </span>
              <span className="flex gap-3">
                <button onClick={() => toggleShare(e)} className={e.shared_id ? 'text-teal-400' : 'hover:text-neutral-300'}>
                  {e.shared_id ? 'Видно друзьям ✓' : 'Показать друзьям'}
                </button>
                <button onClick={() => remove(e.id)} className="hover:text-red-400">
                  Удалить
                </button>
              </span>
            </div>
            <p className="text-sm leading-relaxed whitespace-pre-wrap">{e.text}</p>
            {e.feedback ? (
              <div className="border-t border-neutral-800 pt-3">
                <div className="text-xs uppercase tracking-wide text-indigo-400 mb-1">Разбор</div>
                <p className="text-sm text-neutral-300 leading-relaxed whitespace-pre-wrap">{e.feedback}</p>
              </div>
            ) : (
              <p className="text-xs text-neutral-600">Разбора пока нет</p>
            )}
            {e.shared_id && (
              <div className="border-t border-neutral-800 pt-3">
                <div className="text-xs uppercase tracking-wide text-teal-400 mb-2">Комментарии друзей</div>
                <Comments
                  sharedId={e.shared_id}
                  comments={e.comments}
                  me={me}
                  placeholder="Ответить…"
                  onChange={(comments) => setEntries((es) => es.map((x) => (x.id === e.id ? { ...x, comments } : x)))}
                />
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
