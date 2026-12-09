import { useEffect, useRef, useState } from 'react';
import { api } from '../api/client';
import { useLanguage } from '../context/LanguageContext';
import Breadcrumbs from '../components/Breadcrumbs';
import Button from '../components/ui/Button';

const BATCH_SIZE = 25;

// Same approach as the typing quiz: the input stays focused for the whole
// round so the phone keyboard never closes. Buttons don't take focus on
// tap (preventDefault on mousedown keeps it in the input; the click still
// fires), and the input is readOnly rather than disabled while the answer
// is shown, since disabling blurs it.
const keepInputFocus = { onMouseDown: (e) => e.preventDefault() };

// Basic-vocabulary placement test (2026-12-09): type the English word for
// a Russian prompt. Correct -> the word counts as known and never enters
// SRS; wrong or "Не знаю" -> it stays in the backlog and comes first in
// the daily drip. Each word is asked once. Server: routes/placement.js.
export default function Placement() {
  const { language } = useLanguage();
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState('');
  const [round, setRound] = useState(null); // { level, cards, index, results: [] }

  function loadSummary() {
    api.getPlacementSummary(language).then(setSummary).catch((e) => setError(e.message));
  }

  useEffect(loadSummary, [language]);

  async function startRound(level) {
    setError('');
    try {
      const cards = await api.getPlacementBatch(language, level, BATCH_SIZE);
      setRound({ level, cards, index: 0, results: [] });
    } catch (e) {
      setError(e.message);
    }
  }

  function finishRound() {
    setRound(null);
    loadSummary();
  }

  return (
    <div className="p-4 max-w-lg mx-auto space-y-5 lg:max-w-2xl lg:p-6">
      <Breadcrumbs items={[{ label: 'Обучение', to: '/learn' }, { label: 'Экзамены', to: '/learn/exams' }, { label: 'Базовый словарь' }]} />

      {error && <p className="text-sm text-red-400">{error}</p>}

      {round ? (
        <Round round={round} setRound={setRound} onFinish={finishRound} />
      ) : (
        <Overview summary={summary} onStart={startRound} />
      )}
    </div>
  );
}

function Overview({ summary, onStart }) {
  if (!summary) return <p className="text-sm text-neutral-500">Загрузка…</p>;

  return (
    <>
      <div>
        <h1 className="text-lg font-semibold">Тест базового словаря</h1>
        <p className="text-sm text-neutral-500 mt-1">
          Пиши английское слово по переводу. Знаешь — слово засчитается как выученное и не попадёт в повторения. Не знаешь — уйдёт в
          учёбу первым. Каждое слово спрашивается один раз, проходить можно пачками по {BATCH_SIZE}.
        </p>
      </div>

      {summary.levels.length === 0 && <p className="text-sm text-neutral-500">Для этого языка теста пока нет.</p>}

      {summary.levels.map((l) => {
        const testedPercent = Math.round((100 * l.tested) / l.total);
        return (
          <div key={l.level} className="rounded-xl border border-neutral-800 bg-neutral-900 p-4 space-y-3">
            <div className="flex items-baseline justify-between">
              <h2 className="font-medium">Уровень {l.level}</h2>
              <span className="text-sm text-neutral-400">
                проверено {l.tested} из {l.total}
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-neutral-800 overflow-hidden">
              <div className="h-full bg-indigo-500" style={{ width: `${testedPercent}%` }} />
            </div>
            {l.tested > 0 && (
              <p className="text-sm">
                Знаешь <span className="font-semibold text-emerald-400">{l.known}</span> из {l.tested} проверенных
                {l.tested > l.known && <span className="text-neutral-400"> · {l.tested - l.known} ушли в учёбу</span>}
              </p>
            )}
            {l.pending > 0 ? (
              <Button onClick={() => onStart(l.level)} className="w-full py-3">
                {l.tested === 0 ? 'Начать' : 'Продолжить'} · {Math.min(BATCH_SIZE, l.pending)} слов
              </Button>
            ) : (
              <p className="text-sm text-emerald-400">✓ Уровень полностью проверен</p>
            )}
          </div>
        );
      })}
    </>
  );
}

function Round({ round, setRound, onFinish }) {
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState(null); // { correct, term }
  const [busy, setBusy] = useState(false);
  const inputRef = useRef(null);
  const card = round.cards[round.index];

  useEffect(() => {
    inputRef.current?.focus();
  }, [round.index]);

  if (!card) {
    const known = round.results.filter((r) => r.correct).length;
    const missed = round.results.filter((r) => !r.correct);
    return (
      <div className="space-y-4">
        <h1 className="text-lg font-semibold">Пачка пройдена</h1>
        <p>
          Знаешь <span className="font-semibold text-emerald-400">{known}</span> из {round.results.length}.
        </p>
        {missed.length > 0 && (
          <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-4">
            <h2 className="text-sm text-neutral-400 mb-2">Ушли в учёбу — придут первыми</h2>
            <div className="flex flex-wrap gap-1.5">
              {missed.map((r) => (
                <span key={r.id} className="rounded-md bg-neutral-800 px-2 py-0.5 text-sm">
                  {r.term} <span className="text-neutral-500">— {r.prompt}</span>
                </span>
              ))}
            </div>
          </div>
        )}
        <Button onClick={onFinish} className="w-full py-3">
          Готово
        </Button>
      </div>
    );
  }

  async function submit(given) {
    if (busy) return;
    setBusy(true);
    try {
      const result = await api.answerPlacement(card.id, given);
      setFeedback(result);
      setRound((r) => ({ ...r, results: [...r.results, { id: card.id, prompt: card.prompt, ...result }] }));
      // A correct answer moves on by itself; a miss stays on screen so the
      // right word can be read.
      if (result.correct) setTimeout(next, 700);
    } catch (e) {
      setFeedback({ correct: false, term: '?', error: e.message });
    } finally {
      setBusy(false);
    }
  }

  function next() {
    setFeedback(null);
    setAnswer('');
    setRound((r) => ({ ...r, index: r.index + 1 }));
    inputRef.current?.focus();
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between text-xs text-neutral-500">
        <span>
          {round.level} · {card.theme}
        </span>
        <span>
          {round.index + 1} / {round.cards.length}
        </span>
      </div>

      <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-5 space-y-3 text-center">
        <div className="text-2xl font-semibold">{card.prompt}</div>
        <div className="font-mono tracking-widest text-neutral-400">{card.hint}</div>
        {card.sentence && <div className="text-sm text-neutral-400 italic">{card.sentence}</div>}
      </div>

      {feedback && (
        <div
          className={`rounded-xl p-4 text-center ${feedback.correct ? 'bg-emerald-500/10 border border-emerald-500/40' : 'bg-amber-500/10 border border-amber-500/40'}`}
        >
          {feedback.correct ? '✓ Знаешь' : 'Правильно:'} <span className="font-semibold">{feedback.term}</span>
          {feedback.error && <div className="text-xs text-red-400 mt-1">{feedback.error}</div>}
        </div>
      )}

      {/* The input stays mounted (read-only during feedback) so the phone
          keyboard doesn't close and reopen between words. */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (feedback) {
            if (!feedback.correct) next();
          } else if (answer.trim()) {
            submit(answer);
          }
        }}
        className="space-y-2"
      >
        <input
          ref={inputRef}
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          readOnly={Boolean(feedback)}
          autoCapitalize="none"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          className="w-full rounded-xl bg-neutral-950 border border-neutral-800 px-4 py-3 text-lg"
          placeholder="Слово по-английски"
        />
        {feedback ? (
          !feedback.correct && (
            <Button type="submit" className="w-full py-3" {...keepInputFocus}>
              Дальше
            </Button>
          )
        ) : (
          <div className="flex gap-2">
            <Button type="submit" disabled={busy || !answer.trim()} className="flex-1 py-3" {...keepInputFocus}>
              Проверить
            </Button>
            <Button type="button" variant="secondary" disabled={busy} onClick={() => submit(null)} className="px-4 py-3" {...keepInputFocus}>
              Не знаю
            </Button>
          </div>
        )}
      </form>
    </div>
  );
}
