import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { useChartColors } from '../../context/ThemeContext';

export default function CumulativeChart({ data }) {
  const c = useChartColors();
  if (data.length === 0) {
    return <p className="text-sm text-neutral-500">Пока недостаточно данных.</p>;
  }

  return (
    <div className="h-48">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={c.grid} vertical={false} />
          <XAxis dataKey="date" tick={{ fontSize: 10, fill: c.tick }} tickLine={false} axisLine={{ stroke: c.axis }} />
          <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: c.tick }} tickLine={false} axisLine={false} width={30} />
          <Tooltip
            contentStyle={{ background: c.tooltipBg, border: `1px solid ${c.tooltipBorder}`, borderRadius: 8, fontSize: 12 }}
            labelStyle={{ color: c.tooltipText }}
            formatter={(value) => [value, 'Слов выучено']}
          />
          <Line type="monotone" dataKey="total_words_learned" stroke={c.accent} strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
