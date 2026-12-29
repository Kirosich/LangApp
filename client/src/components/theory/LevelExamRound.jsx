import { useEffect, useState } from 'react';
import { api } from '../../api/client';
import { useStudySession } from '../../hooks/useStudySession';
import { celebrateBadge } from '../../utils/confetti';
import Button from '../ui/Button';

// Unlike TheoryDrillRound, this doesn't reveal correct/incorrect per
// question -- it's a certification exam, not a practice round. Score
// and pass/fail only appear at the end, and the score itself is
// server-computed (POST /api/exam/attempts re-checks every answer
// against the DB, not the client's own tally).
export default function LevelExamRound({ language, level, onExit }) {
  const [questions, setQuestions] = useState(null);
  const [error, setError] = useState('');
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [issueId, setIssueId] = useState(null);

  const { recordCard, endNow } = useStudySession('level_exam', language);

  useEffect(() => {
    api
      .getExamQuestions(language, level)
      .then((data) => {
        setQuestions(data.questions);
        setIssueId(data.issue_id);
      })
      .catch((e) => setError(e.message));
  }, [language, level]);

  // The choice stays editable until «Далее» -- it's only committed (and
  // counted) there, like changing a mark on a paper test.
  function choose(option) {
    setSelected(option);
  }

  async function next() {
    recordCard();
    const updatedAnswers = [...answers, { drill_id: questions[index].id, selected }];
    setAnswers(updatedAnswers);

    if (index + 1 >= questions.length) {
      setSubmitting(true);
      try {
        const res = await api.submitExamAttempt(language, level, updatedAnswers, issueId);
        const sessionResult = await endNow();
        if (res.passed || sessionResult?.newly_earned_badges?.length) celebrateBadge();
        setResult(res);
      } catch (e) {
        setError(e.message);
      } finally {
        setSubmitting(false);
      }
      return;
    }
    setSelected(null);
    setIndex((i) => i + 1);
  }

  if (error) return <div className="text-sm text-red-400">{error}</div>;
  if (!questions) return <div className="text-sm text-neutral-400">Загрузка…</div>;

  if (result) {
    return (
      <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-6 text-center space-y-3">
        <div className={`text-2xl ${result.passed ? '' : 'grayscale'}`}>{result.passed ? '🏆' : '📚'}</div>
        <div className="text-lg font-semibold">
          {result.score} / {result.total}
        </div>
        <div className={`text-sm ${result.passed ? 'text-emerald-400' : 'text-neutral-400'}`}>
          {result.passed ? `Уровень ${level} сдан!` : 'Нужно 100% правильных ответов — попробуй ещё раз.'}
        </div>
        <Button onClick={onExit} variant="secondary" radius="lg" className="px-4 py-2 text-sm">
          Назад
        </Button>
      </div>
    );
  }

  const question = questions[index];

  return (
    <div className="flex flex-col gap-3">
      <div className="text-xs text-neutral-500 text-center">
        Вопрос {index + 1} из {questions.length} · {language === 'kz' ? 'Казахский' : 'English'} · {level}
      </div>

      <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-4 text-center">{question.prompt}</div>

      <div className="grid grid-cols-1 gap-2">
        {question.options.map((option) => {
          const isThisSelected = option === selected;
          const cls = isThisSelected
            ? 'border-indigo-500 bg-indigo-500/20'
            : 'border-neutral-800 bg-neutral-900 hover:bg-neutral-800';
          return (
            <button key={option} onClick={() => choose(option)} className={`rounded-xl border px-4 py-3 text-left transition-colors ${cls}`}>
              {option}
            </button>
          );
        })}
      </div>

      {selected && (
        <Button onClick={next} disabled={submitting} className="py-3 font-medium">
          {submitting ? 'Проверяю…' : index + 1 >= questions.length ? 'Завершить экзамен' : 'Далее'}
        </Button>
      )}
    </div>
  );
}
