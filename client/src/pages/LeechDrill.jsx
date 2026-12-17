import { useEffect, useRef, useState } from 'react';
import { api } from '../api/client';
import { useLanguage } from '../context/LanguageContext';
import { useStudySession } from '../hooks/useStudySession';
import { celebrateBadge } from '../utils/confetti';
import SpeakButton from '../components/SpeakButton';
import CardUsage from '../components/CardUsage';
import Button from '../components/ui/Button';
import Breadcrumbs from '../components/Breadcrumbs';

// "Добивка слов" (2026-09-28): a sub-SRS reinforcement loop over the
// leech pool, separate from the main FSRS-scheduled Study cycle (rating
// here never touches progress.fsrs_*/easiness_factor -- see
// server/routes/cards.js). Two tiers of "done":
//   - THIS SESSION: a card leaves the active rotation once rated
//     Хорошо or Легко; Заново/Трудно always requeue it, closer for
//     Заново than for Трудно, so the hardest ones resurface more often
//     within the same session.
//   - FOR GOOD: only Легко counts toward the lifetime graduation bar
//     (5 Легко ratings in this mode specifically, tracked server-side)
//     -- reaching it excludes the card from future Добивка sessions
//     entirely, regardless of what the real FSRS difficulty says.
const RATINGS = [
  { label: 'Заново', rating: 'again', requeueAt: 2, className: 'bg-red-600 hover:bg-red-500' },
  { label: 'Трудно', rating: 'hard', requeueAt: 5, className: 'bg-amber-600 hover:bg-amber-500' },
  { label: 'Хорошо', rating: 'good', requeueAt: null, className: 'bg-emerald-600 hover:bg-emerald-500' },
  { label: 'Легко', rating: 'easy', requeueAt: null, className: 'bg-sky-600 hover:bg-sky-500' }
];

const BREADCRUMB = [
  { label: 'Обучение', to: '/learn' },
  { label: 'Словарный запас', to: '/learn/vocabulary' },
  { label: 'Добивка слов' }
];

export default function LeechDrill() {
  const { language } = useLanguage();
  const [queue, setQueue] = useState(null);
  const [total, setTotal] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [error, setError] = useState('');
  const [resolvedCount, setResolvedCount] = useState(0);
  const [graduatedCount, setGraduatedCount] = useState(0);
  const seenCards = useRef(new Set());

  const { recordCard, endNow } = useStudySession('leech_drill', language);
  const sessionEndedForUiRef = useRef(false);

  useEffect(() => {
    setQueue(null);
    setFlipped(false);
    setResolvedCount(0);
    setGraduatedCount(0);
    seenCards.current = new Set();
    sessionEndedForUiRef.current = false;
    api
      .getLeechDrillCards({ language, count: 20 })
      .then((cards) => {
        setQueue(cards);
        setTotal(cards.length);
      })
      .catch((e) => setError(e.message));
  }, [language]);

  useEffect(() => {
    if (!queue || queue.length > 0 || total === 0 || sessionEndedForUiRef.current) return;
    sessionEndedForUiRef.current = true;
    endNow().then((result) => {
      if (result?.newly_earned_badges?.length) celebrateBadge();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queue, total]);

  async function rate(option) {
    const card = queue[0];
    setFlipped(false);
    recordCard();

    let result = null;
    try {
      result = await api.rateLeechDrillCard(card.id, option.rating);
    } catch {
      // keep going even if the rating call fails -- this mode never
      // touches the real schedule, so a lost rating just means one less
      // step toward graduating that card, not a broken review
    }

    setQueue((prev) => {
      const rest = prev.slice(1);
      if (option.requeueAt == null) {
        // Хорошо/Легко: leaves the active rotation for this session.
        if (!seenCards.current.has(card.id)) {
          seenCards.current.add(card.id);
          setResolvedCount((c) => c + 1);
        }
        if (result?.graduated) setGraduatedCount((c) => c + 1);
        return rest;
      }
      const next = [...rest];
      next.splice(Math.min(option.requeueAt, next.length), 0, card);
      return next;
    });
  }

  if (error) return <div className="p-4 text-red-400">{error}</div>;
  if (!queue) return <div className="p-4 text-neutral-400">Загрузка…</div>;

  if (queue.length === 0 && total === 0) {
    return (
      <div className="p-4 max-w-lg mx-auto space-y-4">
        <Breadcrumbs items={BREADCRUMB} />
        <div className="text-center flex flex-col items-center gap-3 mt-12">
          <div className="text-xl font-semibold">Застрявших слов нет 🎉</div>
          <div className="text-neutral-400">Всё, что плохо закреплено, уже либо в норме, либо добито раньше.</div>
          <Button to="/learn/vocabulary" variant="secondary" radius="lg" className="mt-2 px-4 py-2 text-sm">
            К словарному запасу
          </Button>
        </div>
      </div>
    );
  }

  if (queue.length === 0) {
    return (
      <div className="p-4 max-w-lg mx-auto space-y-4">
        <Breadcrumbs items={BREADCRUMB} />
        <div className="text-center flex flex-col items-center gap-3 mt-12">
          <div className="text-xl font-semibold">Сессия завершена 🎉</div>
          <div className="text-neutral-400">
            Слов закреплено: {resolvedCount}
            {graduatedCount > 0 && ` · насовсем выбито из добивки: ${graduatedCount}`}
          </div>
          <Button to="/learn/vocabulary" variant="secondary" radius="lg" className="mt-2 px-4 py-2 text-sm">
            К словарному запасу
          </Button>
        </div>
      </div>
    );
  }

  const card = queue[0];

  return (
    <div className="p-4 max-w-lg mx-auto flex flex-col gap-4">
      <Breadcrumbs items={BREADCRUMB} />

      <div className="text-sm text-neutral-400 text-center">
        Закреплено {resolvedCount} · в очереди ещё {new Set(queue.map((c) => c.id)).size}
      </div>

      <div
        role="button"
        tabIndex={0}
        onClick={() => setFlipped((f) => !f)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            setFlipped((f) => !f);
          }
        }}
        className="w-full min-h-[220px] rounded-2xl border border-neutral-800 bg-neutral-900 p-6 flex flex-col items-center justify-center gap-3 text-center cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500"
      >
        <span className="text-xs uppercase tracking-wide text-neutral-500">
          {card.theme} · легко: {card.leech_drill_easy_count}/5
        </span>
        <span className="text-3xl font-semibold flex items-center gap-2">
          {card.term}
          <SpeakButton text={card.term} language={card.language} />
        </span>

        {flipped && (
          <div className="mt-2 space-y-1 text-neutral-300 w-full">
            <div className="text-xl">{card.translation_ru}</div>
            {card.transcription && <div className="text-sm text-neutral-500">[{card.transcription}]</div>}
            {card.example_sentence && <div className="text-sm italic text-neutral-400 mt-2">{card.example_sentence}</div>}
            <CardUsage usage={card.usage} language={card.language} />
          </div>
        )}
        {!flipped && <span className="text-xs text-neutral-600 mt-4">нажмите или Space, чтобы перевернуть</span>}
      </div>

      {flipped && (
        <div className="grid grid-cols-2 gap-2">
          {RATINGS.map((r) => (
            <button
              key={r.rating}
              onClick={() => rate(r)}
              className={`rounded-xl py-3 text-sm font-medium text-white transition-colors ${r.className}`}
            >
              {r.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
