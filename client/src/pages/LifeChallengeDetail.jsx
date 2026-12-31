import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api/client';
import Breadcrumbs from '../components/Breadcrumbs';
import Button from '../components/ui/Button';
import { DifficultyDots } from './LifeChallenges';

function formatDate(sqlDate) {
  return new Date(`${sqlDate.replace(' ', 'T')}Z`).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
}

export default function LifeChallengeDetail() {
  const { slug } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [completing, setCompleting] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [justDone, setJustDone] = useState(false);

  useEffect(() => {
    api.getLifeChallenge(slug).then(setData).catch((e) => setError(e.message));
  }, [slug]);

  async function run(action) {
    setBusy(true);
    setError('');
    try {
      const challenge = await action();
      setData((d) => ({ ...d, challenge }));
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function complete() {
    await run(() => api.completeLifeChallenge(slug, note));
    setCompleting(false);
    setNote('');
    setJustDone(true);
  }

  if (error && !data) return <p className="p-4 text-sm text-red-400">{error}</p>;
  if (!data) return <p className="p-4 text-sm text-neutral-500">Загрузка…</p>;

  const { goal, challenge: c } = data;

  return (
    <div className="p-4 max-w-lg mx-auto space-y-5 lg:max-w-2xl lg:p-6">
      <Breadcrumbs items={[{ label: 'Практика', to: '/learn' }, { label: 'Задания из жизни', to: '/challenges' }, { label: c.title }]} />

      <div>
        <div className="flex items-center justify-between gap-3 text-xs text-neutral-500">
          <span>
            {goal?.icon} {goal?.label}
          </span>
          <DifficultyDots level={c.difficulty} />
        </div>
        <h1 className="text-xl font-semibold mt-1">{c.title}</h1>
      </div>

      <div className="rounded-xl border border-indigo-500/40 bg-indigo-500/10 p-4 space-y-2">
        <div className="text-xs uppercase tracking-wide text-indigo-300">Задание</div>
        <p>{c.task}</p>
        {c.tip && <p className="text-sm text-neutral-400">💡 {c.tip}</p>}
      </div>

      {justDone && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm">
          ✅ Засчитано. Это настоящий шаг — не упражнение, а реальное использование языка.
        </div>
      )}

      {c.prep.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-sm text-neutral-400">
            Что нужно знать · {c.prep_done}/{c.prep.length}
          </h2>
          <p className="text-xs text-neutral-500">Необязательно — можно сразу идти делать.</p>
          {c.prep.map((p) => (
            <PrepItem key={p.index} item={p} busy={busy} onActivate={() => run(async () => (await api.activateLifeChallengeWords(slug, p.index)).challenge)} />
          ))}
        </section>
      )}

      {error && <p className="text-sm text-red-400">{error}</p>}

      {completing ? (
        <div className="space-y-2">
          <label className="text-sm text-neutral-400" htmlFor="note">
            Как прошло? Что было трудно? (необязательно)
          </label>
          <textarea
            id="note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={4}
            className="w-full rounded-xl bg-neutral-900 border border-neutral-800 p-3 text-sm"
            placeholder="Например: не мог вспомнить, как сказать «сроки», написал deadline"
          />
          <div className="flex gap-2">
            <Button onClick={complete} disabled={busy} className="flex-1 py-3">
              Засчитать ✅
            </Button>
            <Button variant="secondary" onClick={() => setCompleting(false)} disabled={busy} className="px-4 py-3">
              Отмена
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <Button onClick={() => setCompleting(true)} className="w-full py-3">
            {c.times_done > 0 ? 'Сделал ещё раз ✅' : 'Я сделал ✅'}
          </Button>
          {c.started_at ? (
            <Button variant="secondary" onClick={() => run(() => api.postponeLifeChallenge(slug))} disabled={busy} className="w-full py-3">
              Отложить
            </Button>
          ) : (
            <Button variant="secondary" onClick={() => run(() => api.startLifeChallenge(slug))} disabled={busy} className="w-full py-3">
              Взять в работу
            </Button>
          )}
          {c.started_at && <p className="text-xs text-neutral-500 text-center">В работе с {formatDate(c.started_at)}</p>}
        </div>
      )}

      {c.completions.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-sm text-neutral-400">Выполнено</h2>
          {c.completions.map((done) => (
            <div key={done.id} className="rounded-xl border border-neutral-800 bg-neutral-900 p-3">
              <div className="text-xs text-emerald-400">✓ {formatDate(done.completed_at)}</div>
              {done.note && <p className="text-sm mt-1 whitespace-pre-wrap">{done.note}</p>}
            </div>
          ))}
        </section>
      )}
    </div>
  );
}

function PrepItem({ item, busy, onActivate }) {
  const body = (
    <div className="flex items-start gap-3">
      <span className={`mt-0.5 ${item.done ? 'text-emerald-400' : 'text-neutral-600'}`}>{item.done ? '✓' : '○'}</span>
      <div className="min-w-0 flex-1">
        <div className="text-sm">{item.label}</div>
        {item.detail && <div className="text-xs text-neutral-500 mt-0.5">{item.detail}</div>}
      </div>
      {item.link && <span className="text-neutral-500">→</span>}
    </div>
  );

  return (
    <div className="rounded-xl border border-neutral-800 bg-neutral-900">
      {item.link ? (
        <Link to={item.link} className="block p-3 hover:bg-neutral-800 rounded-xl transition-colors">
          {body}
        </Link>
      ) : (
        <div className="p-3">{body}</div>
      )}
      {item.can_activate > 0 && (
        <div className="px-3 pb-3">
          <Button variant="secondary" radius="lg" onClick={onActivate} disabled={busy} className="w-full py-2 text-sm">
            Взять {item.can_activate} сл. со склада в учёбу
          </Button>
        </div>
      )}
    </div>
  );
}
