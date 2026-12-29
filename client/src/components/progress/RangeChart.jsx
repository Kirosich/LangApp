import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { useChartColors } from '../../context/ThemeContext';

const RANGES = [
  ['week', 'Неделя'],
  ['month', 'Месяц'],
  ['year', 'Год']
];

function label(key, unit, range) {
  if (unit === 'month') return new Date(`${key}-01T00:00:00Z`).toLocaleDateString('ru-RU', { month: 'short', timeZone: 'UTC' }).replace('.', '');
  const d = new Date(`${key}T00:00:00Z`);
  if (range === 'week') return d.toLocaleDateString('ru-RU', { weekday: 'short', timeZone: 'UTC' });
  return String(d.getUTCDate());
}

function fullLabel(key, unit) {
  if (unit === 'month') return new Date(`${key}-01T00:00:00Z`).toLocaleDateString('ru-RU', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  return new Date(`${key}T00:00:00Z`).toLocaleDateString('ru-RU', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
}

// A bar chart with Неделя / Месяц / Год tabs on Прогресс: by day for the
// week and the last 30 days, by month for the year. `load(range)` returns
// { range, unit, points: [{ key, [field]: n }], total } (server/utils/rangeBuckets.js).
export default function RangeChart({ title, h2, load, field, format, tooltipName }) {
  const c = useChartColors();
  const [range, setRange] = useState('week');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    load(range)
      .then((d) => {
        if (cancelled) return;
        setData(d);
        setError('');
      })
      .catch((e) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [load, range]);

  const points = data && data.range === range ? data.points : null;
  const active = points ? points.filter((p) => p[field] > 0).length : 0;
  const rows = points?.map((p) => ({ ...p, x: label(p.key, data.unit, range), full: fullLabel(p.key, data.unit) }));

  return (
    <div className="space-y-3">
      <h2 className={h2}>{title}</h2>
      <div className="flex rounded-xl bg-neutral-800 p-1" role="tablist">
        {RANGES.map(([key, name]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={range === key}
            onClick={() => setRange(key)}
            className={`flex-1 rounded-lg py-1.5 text-sm font-medium transition-colors ${range === key ? 'bg-neutral-950 text-neutral-50' : 'text-neutral-400'}`}
          >
            {name}
          </button>
        ))}
      </div>
      {error && <p className="text-sm text-red-400">{error}</p>}
      {!points && !error && <p className="text-sm text-neutral-500">Загрузка…</p>}
      {points && (
        <>
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-3xl font-semibold">{format(data.total)}</span>
            <span className="text-sm text-neutral-400 whitespace-nowrap">
              {data.unit === 'day' ? `${active} из ${points.length} дн.` : `в среднем ${format(Math.round(data.total / 12))}/мес`}
            </span>
          </div>
          <div className="h-44">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rows} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={c.grid} vertical={false} />
                <XAxis dataKey="x" tick={{ fontSize: 10, fill: c.tick }} tickLine={false} axisLine={{ stroke: c.axis }} interval={range === 'month' ? 4 : 0} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: c.tick }} tickLine={false} axisLine={false} width={34} />
                <Tooltip
                  cursor={{ fill: c.grid, opacity: 0.4 }}
                  contentStyle={{ background: c.tooltipBg, border: `1px solid ${c.tooltipBorder}`, borderRadius: 8, fontSize: 12 }}
                  labelStyle={{ color: c.tooltipText }}
                  labelFormatter={(_, p) => p?.[0]?.payload?.full || ''}
                  formatter={(value) => [format(value), tooltipName]}
                />
                <Bar dataKey={field} fill={c.accent} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </div>
  );
}
