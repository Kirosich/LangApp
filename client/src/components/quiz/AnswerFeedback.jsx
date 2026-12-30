// Keep this live region mounted so the answer is announced even when sounds
// are muted or the learner cannot distinguish the answer colors.
export default function AnswerFeedback({ selected, correctAnswer }) {
  const answered = selected !== null;
  const correct = selected === correctAnswer;
  return (
    <div role="status" aria-atomic="true" className={answered ? 'flex items-start gap-2 rounded-xl border border-neutral-800 bg-neutral-900 px-4 py-3 text-sm' : 'sr-only'}>
      {answered && <>
        <span aria-hidden="true" className={correct ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>{correct ? '✓' : '×'}</span>
        <span>{correct ? 'Верно!' : <>Правильный ответ: <strong>{correctAnswer}</strong></>}</span>
      </>}
    </div>
  );
}
