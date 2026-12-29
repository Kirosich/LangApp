import { useState } from 'react';
import DrillQuestion from '../theory/DrillQuestion';
import Button from '../ui/Button';

// Mixed grammar review inside Упражнения: random drills across topics.
// Session tracking lives in Quiz.jsx (as theory_drill), same as the
// other quiz types; this just runs the questions.
export default function GrammarMixQuiz({ drills, onFinish, onProgress }) {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState(null);
  const [score, setScore] = useState(0);

  const drill = drills[index];

  function choose(option) {
    if (selected) return;
    setSelected(option);
    const correct = option === drill.correct_answer;
    if (correct) setScore((s) => s + 1);
    onProgress(correct, drill, option);
  }

  function next() {
    if (index + 1 >= drills.length) {
      onFinish(score, drills.length);
      return;
    }
    setSelected(null);
    setIndex((i) => i + 1);
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="text-xs text-neutral-500 text-center">
        Вопрос {index + 1} из {drills.length}
      </div>
      <DrillQuestion drill={drill} selected={selected} onChoose={choose} showTopic />
      {selected && (
        <Button onClick={next} className="py-3 font-medium">
          {index + 1 >= drills.length ? 'Завершить' : 'Далее'}
        </Button>
      )}
    </div>
  );
}
