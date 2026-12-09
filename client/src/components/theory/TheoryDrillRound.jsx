import { useEffect, useState } from 'react';
import { api } from '../../api/client';
import { useStudySession } from '../../hooks/useStudySession';
import { celebrateBadge } from '../../utils/confetti';
import DrillQuestion from './DrillQuestion';
import Button from '../ui/Button';

// One drill round for a theory topic: multiple choice, explanation shown
// right after answering (the point is to learn the mechanism, not just
// get scored), tracked as its own session_type so it counts toward
// streak/time like everything else.
export default function TheoryDrillRound({ slug, language, onExit }) {
  const [drills, setDrills] = useState(null);
  const [error, setError] = useState('');
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);

  const { recordCard, endNow } = useStudySession('theory_drill', language);

  useEffect(() => {
    api
      .getTheoryDrills(slug)
      .then((data) => setDrills(data.drills))
      .catch((e) => setError(e.message));
  }, [slug]);

  function choose(option) {
    if (selected) return;
    setSelected(option);
    const correct = option === drills[index].correct_answer;
    if (correct) setScore((s) => s + 1);
    recordCard();
  }

  async function next() {
    if (index + 1 >= drills.length) {
      const result = await endNow();
      if (result?.newly_earned_badges?.length) celebrateBadge();
      setDone(true);
      return;
    }
    setSelected(null);
    setIndex((i) => i + 1);
  }

  if (error) return <div className="text-sm text-red-400">{error}</div>;
  if (!drills) return <div className="text-sm text-neutral-400">Загрузка…</div>;

  if (drills.length === 0) {
    return (
      <div className="text-sm text-neutral-500">
        Для этой темы пока нет дриллов.{' '}
        <button onClick={onExit} className="text-indigo-400 hover:text-indigo-300">
          Назад
        </button>
      </div>
    );
  }

  if (done) {
    return (
      <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-6 text-center space-y-3">
        <div className="text-lg font-semibold">
          {score} / {drills.length}
        </div>
        <Button onClick={onExit} variant="secondary" radius="lg" className="px-4 py-2 text-sm">
          К теме
        </Button>
      </div>
    );
  }

  const drill = drills[index];
  return (
    <div className="flex flex-col gap-3">
      <div className="text-xs text-neutral-500 text-center">
        Дрилл {index + 1} из {drills.length}
      </div>

      <DrillQuestion drill={drill} selected={selected} onChoose={choose} />

      {selected && (
        <Button onClick={next} className="py-3 font-medium">
          {index + 1 >= drills.length ? 'Завершить' : 'Далее'}
        </Button>
      )}
    </div>
  );
}
