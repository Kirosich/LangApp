// Buckets for the Неделя / Месяц / Год charts on Прогресс: week -> last 7
// days, month -> last 30 days (both by UTC day), year -> last 12 months.
export function rangeBuckets(range) {
  const now = new Date();
  if (range === 'year') {
    const keys = [];
    for (let i = 11; i >= 0; i--) keys.push(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1)).toISOString().slice(0, 7));
    return { range, unit: 'month', keys, keyOf: (iso) => iso.slice(0, 7) };
  }
  const days = range === 'month' ? 30 : 7;
  const keys = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setUTCDate(d.getUTCDate() - i);
    keys.push(d.toISOString().slice(0, 10));
  }
  return { range: range === 'month' ? 'month' : 'week', unit: 'day', keys, keyOf: (iso) => iso.slice(0, 10) };
}

// { key -> value } into the chart payload, zero-filled.
export function seriesPayload(b, values, field) {
  const points = b.keys.map((key) => ({ key, [field]: Math.round(values[key] || 0) }));
  return { range: b.range, unit: b.unit, points, total: points.reduce((a, p) => a + p[field], 0) };
}
