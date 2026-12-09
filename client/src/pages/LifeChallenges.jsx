import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useLanguage } from '../context/LanguageContext';
import Breadcrumbs from '../components/Breadcrumbs';

// Real-life challenges (2026-12-09): direct instructions to do something
// in English outside the app (email a client, post, talk to someone),
// grouped by the user's goals. Content: server/config/lifeChallenges.js.
export default function LifeChallenges() {
  const { language } = useLanguage();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.getLifeChallenges(language).then(setData).catch((e) => setError(e.message));
  }, [language]);

  const inProgress = data?.challenges.filter((c) => c.started_at) ?? [];

  return (
    <div className="p-4 max-w-lg mx-auto space-y-5 lg:max-w-3xl lg:p-6">
      <Breadcrumbs items={[{ label: 'Обучение', to: '/learn' }, { label: 'Задания из жизни' }]} />
      <div>
        <h1 className="text-lg font-semibold">Задания из жизни</h1>
        <p className="text-sm text-neutral-500 mt-1">
          Сделай что-то настоящее на языке. Подготовка в приложении — по желанию, засчитывается само действие.
        </p>
      </div>

      {error && <p className="text-sm text-red-400">{error}</p>}
      {!data && !error && <p className="text-sm text-neutral-500">Загрузка…</p>}
      {data && data.challenges.length === 0 && <p className="text-sm text-neutral-500">Для этого языка заданий пока нет.</p>}

      {inProgress.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-sm text-neutral-400">В работе</h2>
          {inProgress.map((c) => (
            <ChallengeRow key={c.slug} challenge={c} />
          ))}
        </section>
      )}

      {data?.goals.map((goal) => {
        const items = data.challenges.filter((c) => c.goal === goal.key && !c.started_at);
        if (items.length === 0) return null;
        return (
          <section key={goal.key} className="space-y-2">
            <h2 className="text-sm text-neutral-400">
              {goal.icon} {goal.label}
            </h2>
            {items.map((c) => (
              <ChallengeRow key={c.slug} challenge={c} />
            ))}
          </section>
        );
      })}
    </div>
  );
}

export function DifficultyDots({ level }) {
  return (
    <span className="text-xs text-neutral-500 whitespace-nowrap" title={`Сложность ${level} из 3`}>
      {'●'.repeat(level)}
      <span className="text-neutral-700">{'●'.repeat(3 - level)}</span>
    </span>
  );
}

function ChallengeRow({ challenge: c }) {
  const done = c.times_done > 0;
  return (
    <Link
      to={`/challenges/${c.slug}`}
      className={`block rounded-xl border p-4 transition-colors ${
        c.started_at
          ? 'border-indigo-500/40 bg-indigo-500/10 hover:bg-indigo-500/15'
          : done
            ? 'border-emerald-500/30 bg-emerald-500/5 hover:bg-emerald-500/10'
            : 'border-neutral-800 bg-neutral-900 hover:bg-neutral-800'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="font-medium">
          {done && <span className="text-emerald-400 mr-1">✓</span>}
          {c.title}
        </div>
        <DifficultyDots level={c.difficulty} />
      </div>
      <div className="text-xs text-neutral-500 mt-1">
        {c.prep.length > 0 && `Подготовка ${c.prep_done}/${c.prep.length}`}
        {done && ` · выполнено${c.times_done > 1 ? ` ×${c.times_done}` : ''}`}
      </div>
    </Link>
  );
}
