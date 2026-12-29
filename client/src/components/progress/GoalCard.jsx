import { useEffect, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, ReferenceLine } from 'recharts';
import { api } from '../../api/client';
import { useChartColors } from '../../context/ThemeContext';

function addDays(iso, n) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
const todayIso = () => new Date().toISOString().slice(0, 10);
function shortDate(iso) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', timeZone: 'UTC' });
}
const fmt = (n) => String(n).replace('.', ',');
// «11,7 слова», «12 слов», «1 слово».
function words(n) {
  if (!Number.isInteger(n)) return `${fmt(n)} слова`;
  const m10 = n % 10;
  const m100 = n % 100;
  return `${n} ${m10 === 1 && m100 !== 11 ? 'слово' : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? 'слова' : 'слов'}`;
}

// «Знать N слов к дате» (server/goals/compute.js). Without a goal: a form
// with a live preview of what it takes. With one: where you are, what's
// needed per day against your real pace, and a forecast line.
export default function GoalCard({ language, h2, known }) {
  const [goal, setGoal] = useState(undefined);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    api
      .getGoal(language)
      .then((r) => !cancelled && setGoal(r.goal))
      .catch((e) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [language]);

  if (goal === undefined || (!goal && known == null)) return <div><h2 className={h2}>Цель</h2><p className={`text-sm ${error ? 'text-red-400' : 'text-neutral-500'}`}>{error || 'Загрузка…'}</p></div>;
  if (!goal || editing)
    return (
      <GoalForm
        key={known}
        language={language}
        h2={h2}
        known={known}
        initial={goal}
        onCancel={goal ? () => setEditing(false) : null}
        onSaved={(g) => {
          setGoal(g);
          setEditing(false);
        }}
      />
    );
  return (
    <GoalStatus
      goal={goal}
      h2={h2}
      onEdit={() => setEditing(true)}
      onDelete={async () => {
        if (!window.confirm('Убрать цель? Темп новых слов вернётся к обычному.')) return;
        await api.deleteGoal(language);
        setGoal(null);
      }}
    />
  );
}

function GoalForm({ language, h2, known, initial, onCancel, onSaved }) {
  const base = known ?? 0;
  const [target, setTarget] = useState(initial?.target ?? Math.ceil((base + 500) / 100) * 100);
  const [deadline, setDeadline] = useState(initial?.deadline ?? addDays(todayIso(), 90));
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const t = setTimeout(() => {
      api
        .previewGoal(language, target, deadline)
        .then((r) => {
          if (cancelled) return;
          setPreview(r.goal);
          setError('');
        })
        .catch((e) => {
          if (cancelled) return;
          setPreview(null);
          setError(e.message);
        });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [language, target, deadline]);

  async function save() {
    setSaving(true);
    try {
      const r = await api.setGoal(language, target, deadline);
      onSaved(r.goal);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  const chip = 'rounded-lg bg-neutral-800 px-2.5 py-1 text-xs text-neutral-300 hover:bg-neutral-700';
  const input = 'w-full rounded-xl border border-neutral-700 bg-neutral-950 px-3 py-2 text-base';
  return (
    <div className="space-y-3">
      <h2 className={h2}>Цель</h2>
      <p className="text-sm text-neutral-400">Сколько слов хочешь знать и к какому дню. Сейчас знаешь {base}.</p>
      <label className="block space-y-1.5">
        <span className="text-xs text-neutral-400">Слов</span>
        <input type="number" inputMode="numeric" className={input} value={target} onChange={(e) => setTarget(parseInt(e.target.value, 10) || 0)} />
        <span className="flex flex-wrap gap-1.5">
          {[300, 500, 1000].map((n) => (
            <button key={n} type="button" className={chip} onClick={() => setTarget(Math.ceil((base + n) / 100) * 100)}>
              +{n}
            </button>
          ))}
        </span>
      </label>
      <label className="block space-y-1.5">
        <span className="text-xs text-neutral-400">К дате</span>
        {/* iOS Safari gives date inputs an intrinsic min width that ignores
            w-full -- appearance-none + min-w-0 keep it inside the card. */}
        <input type="date" className={`${input} block min-w-0 max-w-full appearance-none text-left [&::-webkit-date-and-time-value]:text-left`} value={deadline} min={addDays(todayIso(), 1)} onChange={(e) => setDeadline(e.target.value)} />
        <span className="flex flex-wrap gap-1.5">
          {[
            [30, '1 мес'],
            [90, '3 мес'],
            [180, '6 мес']
          ].map(([d, l]) => (
            <button key={d} type="button" className={chip} onClick={() => setDeadline(addDays(todayIso(), d))}>
              {l}
            </button>
          ))}
        </span>
      </label>
      {preview && (
        <div className="rounded-xl bg-neutral-950 p-3 text-sm space-y-1">
          <div>
            Нужно в день: <b>{words(preview.needed_per_day)}</b>
            {preview.minutes_per_day ? <> · ~{preview.minutes_per_day} мин</> : null}
          </div>
          <div className="text-neutral-400">
            Твой темп за {preview.pace_days} дн.: {fmt(preview.pace_per_day)}/день → к сроку ~{preview.projected}
          </div>
          <div className={preview.on_track ? 'text-emerald-400' : 'text-amber-400'}>
            {preview.quota_capped ? 'Не успеть даже на 25 новых в день — сдвинь дату' : preview.on_track ? 'В нынешнем темпе успеваешь' : 'Нужно ускориться — темп подстроится сам'}
          </div>
        </div>
      )}
      {error && <p className="text-sm text-red-400">{error}</p>}
      <div className="flex gap-2">
        <button type="button" disabled={!preview || saving} onClick={save} className="flex-1 rounded-xl bg-indigo-500 py-2.5 text-sm font-semibold text-white disabled:opacity-40">
          {initial ? 'Сохранить' : 'Поставить цель'}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="rounded-xl bg-neutral-800 px-4 py-2.5 text-sm">
            Отмена
          </button>
        )}
      </div>
    </div>
  );
}

function GoalStatus({ goal: g, h2, onEdit, onDelete }) {
  const c = useChartColors();
  const span = Math.max(1, g.target - g.start_known);
  const pct = Math.min(100, Math.max(0, Math.round(((g.known - g.start_known) / span) * 100)));
  const t = todayIso();
  const startDate = g.created_at ? g.created_at.slice(0, 10) : t;
  const data = [
    ...(startDate < t ? [{ x: shortDate(startDate), Было: g.start_known }] : []),
    { x: 'сейчас', Было: g.known, Темп: g.known, Нужно: g.known },
    { x: shortDate(g.deadline), Темп: g.projected, Нужно: g.target }
  ];
  return (
    <div className="space-y-3">
      <h2 className={h2}>Цель</h2>
      <div className="flex items-baseline justify-between gap-3">
        <div>
          <span className="text-3xl font-semibold">{g.known}</span> <span className="text-sm text-neutral-400">из {g.target} слов</span>
        </div>
        <span className="text-sm text-neutral-400 whitespace-nowrap">к {shortDate(g.deadline)}</span>
      </div>
      <div className="h-1.5 rounded-full bg-neutral-800 overflow-hidden">
        <div className="h-full bg-indigo-500" style={{ width: `${pct}%` }} />
      </div>
      {g.done ? (
        <p className="text-sm text-emerald-400">Цель достигнута 🎉 Поставь следующую.</p>
      ) : (
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div className="rounded-xl bg-neutral-950 p-3">
            <div className="text-lg font-semibold">{fmt(g.needed_per_day)}/день</div>
            <div className="text-xs text-neutral-400">нужно, ещё {g.remaining} за {Math.max(0, g.days_left)} дн.</div>
          </div>
          <div className="rounded-xl bg-neutral-950 p-3">
            <div className={`text-lg font-semibold ${g.on_track ? 'text-emerald-400' : 'text-amber-400'}`}>{fmt(g.pace_per_day)}/день</div>
            <div className="text-xs text-neutral-400">твой темп → ~{g.projected}</div>
          </div>
        </div>
      )}
      {!g.done && (
        <>
          <div className="h-36">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={c.grid} vertical={false} />
                <XAxis dataKey="x" tick={{ fontSize: 10, fill: c.tick }} tickLine={false} axisLine={{ stroke: c.axis }} />
                <YAxis domain={['dataMin - 50', 'dataMax + 50']} allowDecimals={false} tick={{ fontSize: 10, fill: c.tick }} tickLine={false} axisLine={false} width={38} />
                <Tooltip contentStyle={{ background: c.tooltipBg, border: `1px solid ${c.tooltipBorder}`, borderRadius: 8, fontSize: 12 }} labelStyle={{ color: c.tooltipText }} />
                <ReferenceLine y={g.target} stroke={c.tick} strokeDasharray="4 4" />
                <Line dataKey="Было" stroke={c.accent} strokeWidth={2} dot={{ r: 3 }} connectNulls />
                <Line dataKey="Темп" stroke={g.on_track ? '#34d399' : '#fbbf24'} strokeWidth={2} strokeDasharray="5 4" dot={false} connectNulls />
                <Line dataKey="Нужно" stroke={c.tick} strokeWidth={1.5} strokeDasharray="2 4" dot={false} connectNulls />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="text-xs text-neutral-500">
            Новых слов со склада сегодня: {g.quota}
            {g.minutes_per_day ? ` · занятия ~${g.minutes_per_day} мин` : ''} — подстраивается под цель каждый день.
            {g.quota_capped && ' Даже на максимуме не успеть — лучше сдвинуть дату.'}
          </p>
        </>
      )}
      <div className="flex gap-4 text-sm">
        <button type="button" onClick={onEdit} className="text-indigo-400">
          {g.done ? 'Новая цель' : 'Изменить'}
        </button>
        <button type="button" onClick={onDelete} className="text-neutral-500">
          Убрать
        </button>
      </div>
    </div>
  );
}
