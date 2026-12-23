import { useEffect, useRef, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { api, isTransientError } from '../api/client';
import Breadcrumbs from '../components/Breadcrumbs';
import Button from '../components/ui/Button';

// A duel (social stage 5): 10 questions, Russian meaning -> pick the
// English word. The server holds the key, so the page doesn't know the
// right answer while you play -- the choice is just recorded; the result
// and the word-by-word review come back after the last question.
export default function Duel() {
  const { id } = useParams();
  const [duel, setDuel] = useState(null);
  const [error, setError] = useState('');
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [busy, setBusy] = useState(false);
  const started = useRef(null);
  const navigate = useNavigate();
  const saveKey = `duel-progress-${id}`;

  const [unsent, setUnsent] = useState(null); // final answers that didn't get through
  // While waiting it polls -- a failed poll just waits for the next one.
  const loaded = useRef(false);
  const load = () =>
    api
      .getDuel(id)
      .then((d) => {
        loaded.current = true;
        setDuel(d);
      })
      .catch((e) => {
        if (!loaded.current || !isTransientError(e)) setError(e.message);
      });
  useEffect(() => {
    load();
    // Leaving mid-game used to throw the answers away -- pick up where you
    // stopped (the clock keeps counting from the first answer).
    try {
      const saved = JSON.parse(localStorage.getItem(saveKey) || 'null');
      if (saved?.answers?.length) {
        setAnswers(saved.answers);
        setIndex(saved.answers.length);
        started.current = saved.started;
      }
    } catch {
      /* no storage -- start over */
    }
  }, [id]);

  // Waiting for the friend: check every few seconds (and right away when a
  // notification arrives) so their result shows up without a reload.
  const waiting = duel && !duel.questions && !duel.their_done;
  useEffect(() => {
    if (!waiting) return;
    const t = setInterval(load, 4000);
    window.addEventListener('langapp:notification', load);
    return () => {
      clearInterval(t);
      window.removeEventListener('langapp:notification', load);
    };
  }, [waiting, id]);

  async function cancel() {
    if (!window.confirm(duel.by_me ? 'Отменить дуэль?' : 'Отказаться от дуэли?')) return;
    try {
      await api.deleteDuel(id);
      try { localStorage.removeItem(saveKey); } catch { /* ignore */ }
      navigate('/friends');
    } catch (e) {
      setError(e.message);
    }
  }

  async function choose(i) {
    if (busy) return;
    if (!started.current) started.current = Date.now();
    const next = [...answers, i];
    setAnswers(next);
    if (next.length < duel.questions.length) {
      try { localStorage.setItem(saveKey, JSON.stringify({ answers: next, started: started.current })); } catch { /* ignore */ }
      setIndex(next.length);
      return;
    }
    await submit(next, Date.now() - started.current);
  }

  async function submit(next, ms) {
    setBusy(true);
    setUnsent(null);
    try {
      await api.answerDuel(id, next, ms);
      try { localStorage.removeItem(saveKey); } catch { /* ignore */ }
      await load();
    } catch (e) {
      // Bad connection: keep the answers and the time, offer to resend.
      if (isTransientError(e)) setUnsent({ next, ms });
      else setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  const crumbs = <Breadcrumbs items={[{ label: 'Друзья', to: '/friends' }, { label: 'Дуэль' }]} />;
  if (error) return <div className="px-5 pt-4 max-w-lg mx-auto">{crumbs}<p className="mt-4 text-sm text-red-400">{error}</p></div>;
  if (!duel) return <div className="p-5 text-neutral-500">Загрузка…</div>;

  if (unsent) {
    return (
      <div className="px-5 pt-4 pb-6 max-w-lg mx-auto space-y-4">
        {crumbs}
        <p className="text-sm text-neutral-300">Связь прервалась — ответы сохранены, время тоже ({Math.round(unsent.ms / 1000)} с).</p>
        <Button onClick={() => submit(unsent.next, unsent.ms)} disabled={busy} className="w-full py-3">
          {busy ? 'Отправляю…' : 'Отправить ещё раз'}
        </Button>
      </div>
    );
  }

  // Playing
  if (duel.questions) {
    const q = duel.questions[Math.min(index, duel.questions.length - 1)];
    return (
      <div className="px-5 pt-4 pb-6 max-w-lg mx-auto space-y-5">
        {crumbs}
        <div className="flex items-center justify-between text-sm text-neutral-400">
          <span>Дуэль с {duel.other_name}</span>
          <span>
            {index + 1} / {duel.questions.length}
          </span>
        </div>
        <div className="h-1.5 rounded bg-neutral-800">
          <div className="h-1.5 rounded bg-indigo-400" style={{ width: `${(index / duel.questions.length) * 100}%` }} />
        </div>
        <div className="rounded-[22px] border border-neutral-800 bg-neutral-900 p-6 text-center">
          <div className="text-xs uppercase tracking-wide text-neutral-500 mb-2">Как по-английски?</div>
          <div className="text-2xl font-semibold">{q.prompt}</div>
        </div>
        <div className="grid gap-2.5">
          {q.options.map((o, i) => (
            <button
              key={o + i}
              onClick={() => choose(i)}
              disabled={busy}
              className="rounded-xl border border-neutral-800 bg-neutral-900 px-4 py-3.5 text-left text-base font-medium hover:border-indigo-500 active:scale-[0.98] transition disabled:opacity-50"
            >
              {o}
            </button>
          ))}
        </div>
        <p className="text-xs text-neutral-500 text-center">Время тоже считается — при равном счёте побеждает быстрый.</p>
        {index === 0 && (
          <button onClick={cancel} className="block mx-auto text-xs text-neutral-500 hover:text-red-400">
            {duel.by_me ? 'Отменить дуэль' : 'Отказаться'}
          </button>
        )}
      </div>
    );
  }

  // Played: result + review
  const secs = (ms) => (ms == null ? '' : `${Math.round(ms / 1000)} с`);
  let verdict = 'Ждём, пока сыграет ' + duel.other_name;
  if (duel.their_done) {
    const win = duel.my_score > duel.their_score || (duel.my_score === duel.their_score && duel.my_ms < duel.their_ms);
    const draw = duel.my_score === duel.their_score && duel.my_ms === duel.their_ms;
    verdict = draw ? 'Ничья' : win ? 'Победа! 🎉' : `Победил(а) ${duel.other_name}`;
  }
  return (
    <div className="px-5 pt-4 pb-6 max-w-lg mx-auto space-y-4">
      {crumbs}
      <h1 className="text-3xl font-bold tracking-tight">{verdict}</h1>
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-[22px] border border-indigo-500/40 bg-indigo-500/10 p-4">
          <div className="text-xs text-indigo-300">Ты</div>
          <div className="text-2xl font-bold">
            {duel.my_score} / {duel.total}
          </div>
          <div className="text-xs text-neutral-400">{secs(duel.my_ms)}</div>
        </div>
        <div className="rounded-[22px] border border-neutral-800 bg-neutral-900 p-4">
          <div className="text-xs text-neutral-400">{duel.other_name}</div>
          <div className="text-2xl font-bold">{duel.their_done ? `${duel.their_score} / ${duel.total}` : '…'}</div>
          <div className="text-xs text-neutral-400">{duel.their_done ? secs(duel.their_ms) : 'ещё не сыграл(а)'}</div>
        </div>
      </div>
      <div className="rounded-[22px] border border-neutral-800 bg-neutral-900 p-4">
        <h2 className="text-sm font-semibold text-neutral-400 mb-3">Разбор слов</h2>
        <ul className="space-y-3">
          {duel.review.map((r, i) => (
            <li key={i} className="text-sm">
              <div className="text-neutral-400">{r.translation}</div>
              <div className="font-semibold">{r.correct}</div>
              <div className="text-xs mt-0.5">
                <span className={r.mine === r.correct ? 'text-emerald-400' : 'text-red-400'}>ты: {r.mine ?? '—'}</span>
                {duel.their_done && (
                  <span className={`ml-3 ${r.theirs === r.correct ? 'text-emerald-400' : 'text-red-400'}`}>
                    {duel.other_name}: {r.theirs ?? '—'}
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>
      <Link to="/friends" className="block text-center text-sm text-indigo-400">
        ← К друзьям
      </Link>
    </div>
  );
}
