import { useState } from 'react';
import SpeakButton from './SpeakButton';

const CONTEXT = {
  work: { icon: '💼', label: 'Работа' },
  music: { icon: '🎵', label: 'Музыка' },
  stream: { icon: '🎥', label: 'Стримы' },
  life: { icon: '🏠', label: 'Жизнь' },
};

// Extra usage material on the back of a card (card_usage, 2026-12-17):
// several examples in different situations so a word gets something to
// hang on to, not just one short sentence. The Russian of each example is
// hidden until tapped -- reading the English first is the point.
// Clicks stop here so they don't flip the card back.
export default function CardUsage({ usage, language }) {
  const [shown, setShown] = useState({});
  if (!usage?.examples?.length) return null;

  return (
    <div
      className="w-full mt-3 pt-3 border-t border-neutral-800 text-left space-y-3 cursor-default"
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      {usage.note && <p className="text-sm text-neutral-400 leading-snug">{usage.note}</p>}

      <ul className="space-y-1.5">
        {usage.examples.map((ex, i) => {
          const ctx = CONTEXT[ex.ctx];
          return (
            <li key={i} className="flex gap-2 items-start">
              <span className="shrink-0 text-sm leading-6" title={ctx?.label} aria-label={ctx?.label}>
                {ctx?.icon ?? '•'}
              </span>
              <div className="min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => setShown((s) => ({ ...s, [i]: !s[i] }))}
                  className="text-left text-sm text-neutral-200 leading-6 hover:text-neutral-50"
                  aria-expanded={!!shown[i]}
                  title="Показать перевод"
                >
                  {ex.en}
                </button>
                {shown[i] && ex.ru && <div className="text-xs text-neutral-500 leading-snug">{ex.ru}</div>}
              </div>
              <SpeakButton text={ex.en} language={language} className="shrink-0 text-sm leading-6" />
            </li>
          );
        })}
      </ul>

      {usage.collocations?.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {usage.collocations.map((c) => (
            <span key={c} className="rounded-full border border-neutral-700 px-2 py-0.5 text-xs text-neutral-300">
              {c}
            </span>
          ))}
        </div>
      )}
      <p className="text-[11px] text-neutral-600">Нажми на пример, чтобы увидеть перевод</p>
    </div>
  );
}
