import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { playAnswerSound } from '../utils/uiSounds.mjs';

const LIMIT = 5;
const messages = {
  target: 'Вспомнил нужное слово',
  alternate: 'Подходит и другой вариант',
  other: 'Другое слово. Без штрафа',
  skipped: 'Пропущено. Без штрафа'
};

// Intentionally embedded at the end of Study instead of a new obligatory tab.
export default function ContextCheck({ initialQuestion = null, onAnswer, onComplete, onStop } = {}) {
  const [available, setAvailable] = useState(0);
  const [started, setStarted] = useState(Boolean(initialQuestion));
  const [question, setQuestion] = useState(initialQuestion);
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [results, setResults] = useState([]);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [retryValue, setRetryValue] = useState(null);
  const [stale, setStale] = useState(false);
  useEffect(() => {
    if (initialQuestion) return;
    let alive = true;
    api.contextCheckAvailable().then(r => { if (alive) setAvailable(r.count); }).catch(() => {});
    return () => { alive = false; };
  }, [initialQuestion]);
  if (!started && !available) return null;

  async function next() {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const r = await api.contextCheckNext();
      setStarted(true);
      setAnswer('');
      setRetryValue(null);
      setStale(false);
      setFeedback(null);
      setQuestion(r.question);
      if (!r.question) { if (onComplete) onComplete(); else setDone(true); }
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  async function submit(value) {
    if (busy || !question || feedback || stale) return;
    const submitted = retryValue ?? value;
    setRetryValue(submitted);
    setBusy(true);
    setError('');
    try {
      const r = await api.contextCheckAnswer(question.id, submitted);
      setRetryValue(null);
      setFeedback(r);
      if (r.outcome === 'target' || r.outcome === 'other') playAnswerSound(r.outcome === 'target');
      onAnswer?.(r);
      setResults(old => old.some(item => item.id === r.id) ? old : [...old, r]);
    } catch (e) { setError(e.message); if (e.status === 409) setStale(true); }
    finally { setBusy(false); }
  }
  const target = results.filter(r => r.outcome === 'target').length;
  const alternate = results.filter(r => r.outcome === 'alternate').length;
  const skipped = results.filter(r => r.outcome === 'skipped').length;
  const answered = results.length - skipped;
  const btn = 'rounded-xl bg-emerald-700 px-4 py-3 text-sm font-medium text-white disabled:opacity-50';
  if (!started) return (
    <div className="space-y-2">
      <button type="button" className={btn} disabled={busy} onClick={next}>
        Продолжить · слова в новом контексте
      </button>
      <p className="text-xs text-neutral-400">До {Math.min(LIMIT, available)} слов · без влияния на расписание</p>
      {error && <p role="alert" className="text-xs text-amber-300">{error}</p>}
    </div>
  );
  if (done) return (
    <div className="rounded-2xl border border-neutral-800 bg-neutral-900 p-5 space-y-3 text-center">
      <div className="text-lg font-semibold">Хорошая работа</div>
      <div className="text-3xl font-semibold text-emerald-400 tabular-nums">{answered ? `${target} / ${answered}` : 'Готово'}</div>
      <p className="text-sm text-neutral-300">{answered ? 'Целевые слова вспомнил самостоятельно после 7+ дней с последнего Study.' : 'Сегодня проверка без ответов.'}</p>
      {(alternate > 0 || skipped > 0) && <p className="text-xs text-neutral-400">Другой подходящий вариант: {alternate} · пропущено: {skipped}</p>}
      <p className="text-xs text-neutral-500">Это пилотная проверка; FSRS и XP не изменились.</p>
    </div>
  );
  return (
    <div className="rounded-2xl border border-neutral-800 bg-neutral-900 p-5 space-y-4 text-left w-full max-w-sm">
      <div className="flex justify-between text-xs text-neutral-400"><span>Новый контекст</span><span>{Math.min(results.length, LIMIT)} / {LIMIT}</span></div>
      <div className="h-1 rounded-full bg-neutral-800 overflow-hidden"><div className="h-full bg-emerald-500 motion-safe:transition-all motion-safe:duration-500" style={{width: (results.length/LIMIT*100)+'%'}} /></div>
      {question && !feedback && <form className="space-y-3" onSubmit={e=>{ e.preventDefault(); if (answer.trim()) submit(answer); }}>
        <p className="text-lg leading-relaxed font-medium">{question.sentence}</p>
        <input aria-label="Пропущенное слово" value={answer} onChange={e=>setAnswer(e.target.value)} disabled={busy || retryValue !== null || stale} maxLength={150} autoComplete="off" spellCheck={false} autoCapitalize="off" className="w-full rounded-xl border border-neutral-700 bg-neutral-950 p-3 text-base text-neutral-100" placeholder="Введи слово"/>
        <div className="flex gap-2">
          <button type="submit" className={btn} disabled={busy || retryValue !== null || stale || !answer.trim()}>Проверить</button>
          <button type="button" disabled={busy || retryValue !== null || stale} onClick={()=>submit('')} className="px-3 text-sm text-neutral-400 disabled:opacity-50">Не помню</button>
        </div>
      </form>}
      {feedback && <div className="space-y-3" aria-live="polite">
        <p className={feedback.outcome === 'target' ? 'text-emerald-400 font-medium' : 'text-neutral-300 font-medium'}>{messages[feedback.outcome]}</p>
        <p className="text-lg">{feedback.sentence}</p>
        <p className="text-sm text-neutral-400">{feedback.expected} · {feedback.translation}</p>
        <button type="button" disabled={busy} className={btn} onClick={()=>results.length>=LIMIT ? (onComplete ? onComplete() : setDone(true)) : next()}>{results.length>=LIMIT ? 'Посмотреть итог' : 'Продолжить'}</button>
      </div>}
      {error && <div role="alert" className="space-y-2 text-xs text-amber-300">
        <p>{error}</p>
        <button type="button" disabled={busy} onClick={retryValue !== null && !stale ? ()=>submit(retryValue) : next} className="underline">
          {retryValue !== null && !stale ? 'Повторить отправку' : 'Обновить задание'}
        </button>
      </div>}
      <button type="button" disabled={busy} onClick={()=>onStop ? onStop() : setDone(true)} className="text-sm text-neutral-400 disabled:opacity-50">На сегодня всё</button>
    </div>
  );
}
