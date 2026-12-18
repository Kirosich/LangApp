// Time spent in the active language: today / this week / all time. Moved
// from Дашборд to Прогресс in the 2026-12-18 redesign (time is a
// reflection number, not a "what do I do now" one).
function formatMinutes(totalMinutes) {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes} мин`;
  return `${hours} ч ${minutes} мин`;
}

export default function TimeCard({ stats, language }) {
  const minutes = stats.minutes_by_language[language];
  return (
    <div className="grid grid-cols-3 gap-3">
      {[
        ['Сегодня', minutes.today],
        ['За неделю', minutes.this_week],
        ['Всего', minutes.all_time]
      ].map(([label, value]) => (
        <div key={label} className="rounded-xl border border-neutral-800 bg-neutral-950 p-3">
          <div className="text-base font-semibold leading-tight whitespace-nowrap">{formatMinutes(value)}</div>
          <div className="text-xs text-neutral-400 mt-1">{label}</div>
        </div>
      ))}
    </div>
  );
}
