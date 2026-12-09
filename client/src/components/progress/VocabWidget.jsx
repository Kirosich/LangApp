import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { useChartColors } from '../../context/ThemeContext';

function wordsLabel(n) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return 'слово';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'слова';
  return 'слов';
}

function formatDate(iso) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', timeZone: 'UTC' });
}

// "Real vocabulary" counter -- words actually known (learned in SRS or
// marked «уже знаю»), by CEFR level, with week-over-week growth from
// server/routes/vocab.js. `compact` is the Dashboard tile; the full
// version (Progress page) adds per-level bars and the weekly history.
export default function VocabWidget({ vocab, compact }) {
  if (!vocab) return <p className="text-sm text-neutral-500">Загрузка…</p>;

  const levels = vocab.by_level.filter((l) => l.total > 0);

  return (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between gap-3">
        <div>
          <span className="text-3xl font-semibold">{vocab.known}</span>{' '}
          <span className="text-sm text-neutral-400">{wordsLabel(vocab.known)} знаешь</span>
        </div>
        <WeekDelta vocab={vocab} />
      </div>

      {compact ? (
        <div className="flex flex-wrap gap-1.5">
          {levels.map((l) => (
            <span key={l.level} className="rounded-md bg-neutral-800 px-2 py-0.5 text-xs text-neutral-300">
              {l.level}: {l.known}
            </span>
          ))}
        </div>
      ) : (
        <>
          <div className="space-y-2">
            {levels.map((l) => {
              const percent = Math.round((100 * l.known) / l.total);
              return (
                <div key={l.level}>
                  <div className="flex justify-between text-xs text-neutral-400 mb-1">
                    <span>{l.level}</span>
                    <span>
                      {l.known} из {l.total}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-neutral-800 overflow-hidden">
                    <div className="h-full bg-indigo-500" style={{ width: `${percent}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
          <WeeklyHistory vocab={vocab} />
          <Link to="/placement" className="block text-sm text-indigo-400 hover:text-indigo-300">
            Проверить базовые слова — тест A1 →
          </Link>
        </>
      )}
    </div>
  );
}

function WeekDelta({ vocab }) {
  if (!vocab.week) {
    return <span className="text-xs text-neutral-500 text-right">рост считаю с {formatDate(vocab.tracking_since)}</span>;
  }
  const { delta } = vocab.week;
  const color = delta > 0 ? 'text-emerald-400' : delta < 0 ? 'text-amber-400' : 'text-neutral-400';
  return (
    <span className={`text-sm font-medium whitespace-nowrap ${color}`}>
      {delta > 0 ? '+' : ''}
      {delta} за неделю
    </span>
  );
}

function WeeklyHistory({ vocab }) {
  const c = useChartColors();
  if (vocab.history.length < 2) {
    return <p className="text-xs text-neutral-500">График по неделям появится, когда наберётся хотя бы две недели данных.</p>;
  }
  const data = vocab.history.map((s) => ({ week: formatDate(s.date), known: s.known }));
  return (
    <div className="h-36">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={c.grid} vertical={false} />
          <XAxis dataKey="week" tick={{ fontSize: 10, fill: c.tick }} tickLine={false} axisLine={{ stroke: c.axis }} />
          <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: c.tick }} tickLine={false} axisLine={false} width={30} />
          <Tooltip
            contentStyle={{ background: c.tooltipBg, border: `1px solid ${c.tooltipBorder}`, borderRadius: 8, fontSize: 12 }}
            labelStyle={{ color: c.tooltipText }}
            formatter={(value) => [value, 'Знаешь слов']}
          />
          <Bar dataKey="known" fill={c.accent} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
