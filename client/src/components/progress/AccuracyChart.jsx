import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { useChartColors } from '../../context/ThemeContext';

export default function AccuracyChart({ data }) {
  const c = useChartColors();
  if (data.length === 0) {
    return <p className="text-sm text-neutral-500">Пройдите квиз, чтобы увидеть тренд точности.</p>;
  }

  return (
    <div className="h-48">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={c.grid} vertical={false} />
          <XAxis dataKey="week_start" tick={{ fontSize: 10, fill: c.tick }} tickLine={false} axisLine={{ stroke: c.axis }} />
          <YAxis
            domain={[0, 100]}
            tick={{ fontSize: 10, fill: c.tick }}
            tickLine={false}
            axisLine={false}
            width={30}
            unit="%"
          />
          <Tooltip
            contentStyle={{ background: c.tooltipBg, border: `1px solid ${c.tooltipBorder}`, borderRadius: 8, fontSize: 12 }}
            labelStyle={{ color: c.tooltipText }}
            formatter={(value) => [`${value}%`, 'Точность']}
          />
          <Bar dataKey="accuracy_percent" fill={c.accent} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
