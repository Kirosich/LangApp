import { useRef, useState } from 'react';
import { levenshtein } from '../../utils/levenshtein';
import Button from '../ui/Button';

// translation_ru often lists more than one accepted answer -- "вариант1 /
// вариант2" or "вариант1, вариант2" (both conventions are already used
// across the deck), sometimes with a parenthetical note that isn't part
// of the answer itself, e.g. "идти, ехать (куда-то)" or "рубашка
// (мужская)". Split on both separators and strip parentheticals so any
// one of the real alternatives counts as correct.
function acceptableAnswers(expected) {
  return expected
    .replace(/\([^)]*\)/g, '')
    .split(/[,/]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

const TARGET_LABEL = { kz: 'Переведите на казахский', en: 'Переведите на английский' };

export default function TypingQuiz({ questions, onFinish, onProgress, strictTarget = false }) {
  const [index, setIndex] = useState(0);
  const [value, setValue] = useState('');
  const [checked, setChecked] = useState(null); // null | 'correct' | 'typo' | 'incorrect'
  const [score, setScore] = useState(0);
  const inputRef = useRef(null);

  const question = questions[index];
  const isLast = index === questions.length - 1;

  function submit(e) {
    e.preventDefault();
    if (checked || !value.trim()) return;
    const normalizeTarget = text => text.toLowerCase().trim().replace(/[’`]/g, "'").replace(/[.!?,;:]+$/g, '').replace(/\s+/g, ' ').replace(/^to /, '');
    const alternatives = acceptableAnswers(question.expected_answer);
    const input = strictTarget ? normalizeTarget(value) : value;
    const expected = strictTarget ? alternatives.map(normalizeTarget) : alternatives;
    const bestDistance = Math.min(...expected.map(alt => levenshtein(input, alt)));
    const allowTypo = !strictTarget || expected.some(alt => alt.length >= 4 && levenshtein(input, alt) === 1);
    const result = bestDistance === 0 ? 'correct' : bestDistance === 1 && allowTypo ? 'typo' : 'incorrect';
    setChecked(result);
    const correct = strictTarget ? result === 'correct' : result !== 'incorrect';
    if (correct) setScore((s) => s + 1);
    onProgress?.(correct, question);
    // Tapping the "Проверить" button itself moves focus onto the button
    // and closes the on-screen keyboard, same as "Далее" below -- pull
    // focus back to the (now edit-blocked but not readOnly/disabled) input
    // so the keyboard stays open through to the next question. Must be
    // synchronous (not requestAnimationFrame/setTimeout): iOS Safari only
    // honors a programmatic focus() as "keyboard-worthy" while it's still
    // inside the original tap's call stack -- deferred by even one frame,
    // it silently sets DOM focus but leaves the keyboard closed.
    inputRef.current?.focus();
  }

  function next() {
    if (isLast) {
      onFinish(score);
      return;
    }
    setValue('');
    setChecked(null);
    setIndex((i) => i + 1);
    // Tapping "Далее" moves focus to the button and closes the on-screen
    // keyboard on mobile -- pull focus back so it's already open for the
    // next question instead of the user having to tap the field again.
    // Synchronous for the same reason as in submit() above.
    inputRef.current?.focus();
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="text-sm text-neutral-400 text-center">
        Вопрос {index + 1} из {questions.length}
      </div>

      <div className="rounded-2xl border border-neutral-800 bg-neutral-900 p-6 text-center">
        <div className="text-xs uppercase tracking-wide text-neutral-500 mb-2">
          {question.prompt_language === 'ru' ? TARGET_LABEL[question.language] || 'Переведите' : 'Переведите на русский'}
        </div>
        <div className="text-2xl font-semibold">{question.term}</div>
        {question.transcription && <div className="text-sm text-neutral-500 mt-1">[{question.transcription}]</div>}
      </div>

      <form onSubmit={submit} className="flex flex-col gap-3">
        <input
          autoFocus
          ref={inputRef}
          value={value}
          onChange={(e) => {
            // Blocking edits via onChange (instead of readOnly/disabled) is
            // deliberate: marking a focused input readOnly hides the
            // on-screen keyboard on mobile even though DOM focus stays put,
            // so "Проверить" would close the keyboard immediately. Silently
            // ignoring changes keeps the input fully interactive and the
            // keyboard open through to the next question.
            if (checked) return;
            setValue(e.target.value);
          }}
          placeholder="Ваш ответ…"
          className={`w-full rounded-xl border px-4 py-3 bg-neutral-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
            checked === 'correct'
              ? 'border-emerald-500'
              : checked === 'typo'
              ? 'border-amber-500'
              : checked === 'incorrect'
              ? 'border-red-500'
              : 'border-neutral-800'
          }`}
        />

        {checked === 'incorrect' && (
          <div className="text-sm text-red-400">Правильный ответ: {question.expected_answer}</div>
        )}
        {checked === 'typo' && (
          <div className="text-sm text-amber-400">Почти! Небольшая опечатка. Правильный ответ: {question.expected_answer}</div>
        )}
        {checked === 'correct' && <div className="text-sm text-emerald-400">Верно!</div>}

        {!checked ? (
          <>
            <Button type="submit" className="py-3 font-medium" disabled={!value.trim()}>
              Проверить
            </Button>
            {strictTarget && <button type="button" className="text-sm text-neutral-400" onClick={() => {
              setChecked('incorrect');
              onProgress?.(false, question);
            }}>Не помню</button>}
          </>
        ) : (
          <Button type="button" onClick={next} className="py-3 font-medium">
            {isLast ? 'Завершить' : 'Далее'}
          </Button>
        )}
      </form>
    </div>
  );
}
