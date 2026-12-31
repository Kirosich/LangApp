import { useEffect, useRef, useState } from 'react';
import { api } from '../api/client';
import { useLanguage } from '../context/LanguageContext';
import Breadcrumbs from '../components/Breadcrumbs';
import Button from '../components/ui/Button';
import { useStudySession } from '../hooks/useStudySession';

const BATCH_SIZE = 50;

const SWIPE_THRESHOLD = 90; // px of horizontal drag that counts as a decision
const FLY_OUT_MS = 200;

// Basic-vocabulary placement test (2026-12-09): a Russian prompt with the
// English word's first letter + length. Since 2026-12-11 it's a swipe deck
// (the user found it faster than typing): right = знаю -> counts as known,
// never enters SRS; left = не знаю -> stays in the backlog, comes first in
// the daily drip, and is shown right away with its translation and
// example. Each word is asked once; the last swipe can be undone.
// Server: routes/placement.js.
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
      <Breadcrumbs items={[{ label: 'Практика', to: '/learn' }, { label: 'Экзамены', to: '/learn/exams' }, { label: 'Базовый словарь' }]} />

      {error && <p className="text-sm text-red-400">{error}</p>}

      {round ? (
        <Round round={round} setRound={setRound} onFinish={finishRound} language={language} />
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
          Вспомни английское слово по переводу и первой букве. Свайп вправо — знаешь: слово засчитается как выученное и не попадёт в
          повторения. Влево — не знаешь: покажу слово с примером, и оно придёт в учёбу первым. Каждое слово спрашивается один раз,
          пачками по {BATCH_SIZE}.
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

function Round({ round, setRound, onFinish, language }) {
  // One study session per batch, so test time counts toward minutes/streak.
  const { recordCard } = useStudySession('placement', language);
  const [reveal, setReveal] = useState(null); // answer shown after a "не знаю"
  const [last, setLast] = useState(null); // last answered { card, result } -- for undo
  const [dx, setDx] = useState(0);
  const [flying, setFlying] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [peekId, setPeekId] = useState(null); // card whose answer is shown on tap
  const drag = useRef(null);
  const card = round.cards[round.index];

  async function decide(known) {
    if (busy || reveal || !card) return;
    setBusy(true);
    setError('');
    setFlying(true);
    setDx(known ? window.innerWidth : -window.innerWidth);
    try {
      const [result] = await Promise.all([api.answerPlacement(card.id, known), new Promise((r) => setTimeout(r, FLY_OUT_MS))]);
      setLast({ card, result });
      recordCard();
      setRound((r) => ({ ...r, results: [...r.results, { id: card.id, prompt: card.prompt, ...result }] }));
      // Both answers go straight to the next card (2026-12-23): the answer
      // is a tap away on the card itself, so "не знаю" no longer stops on
      // a separate reveal screen.
      setRound((r) => ({ ...r, index: r.index + 1 }));
    } catch (e) {
      setError(e.message);
    } finally {
      setFlying(false);
      setDx(0);
      setBusy(false);
    }
  }

  function nextAfterReveal() {
    setReveal(null);
    setRound((r) => ({ ...r, index: r.index + 1 }));
  }

  async function undo() {
    if (!last || busy) return;
    setBusy(true);
    try {
      await api.undoPlacement(last.card.id);
      setReveal(null);
      setRound((r) => ({
        ...r,
        index: r.cards.indexOf(last.card),
        results: r.results.filter((x) => x.id !== last.card.id)
      }));
      setLast(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  // Arrow keys on desktop: → знаю, ← не знаю; Enter/Space moves on from a reveal.
  useEffect(() => {
    function onKey(e) {
      if (reveal) {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') nextAfterReveal();
        return;
      }
      if (e.key === 'ArrowRight') decide(true);
      if (e.key === 'ArrowLeft') decide(false);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  function onPointerDown(e) {
    if (busy || reveal) return;
    drag.current = { x: e.clientX, id: e.pointerId };
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function onPointerMove(e) {
    if (drag.current?.id !== e.pointerId) return;
    setDx(e.clientX - drag.current.x);
  }
  function onPointerUp(e) {
    if (drag.current?.id !== e.pointerId) return;
    drag.current = null;
    setDragging(false);
    if (dx > SWIPE_THRESHOLD) decide(true);
    else if (dx < -SWIPE_THRESHOLD) decide(false);
    else {
      // A tap, not a swipe: show / hide the English word.
      if (Math.abs(dx) < 8 && card) setPeekId((id) => (id === card.id ? null : card.id));
      setDx(0);
    }
  }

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
        <div className="flex gap-2">
          {last && (
            <Button variant="secondary" onClick={undo} disabled={busy} className="px-4 py-3">
              ↶ Отменить
            </Button>
          )}
          <Button onClick={onFinish} className="flex-1 py-3">
            Готово
          </Button>
        </div>
      </div>
    );
  }

  const lean = Math.max(-1, Math.min(1, dx / SWIPE_THRESHOLD));

  return (
    // Fills the screen down to the bottom nav and pushes the card and
    // buttons to the bottom, within thumb reach -- with no keyboard open
    // (swipe, not typing) a top-aligned card was a long stretch.
    <div className="flex flex-col gap-4 select-none overflow-x-hidden min-h-[calc(100dvh-13rem)] lg:min-h-0">
      <div className="flex justify-between text-xs text-neutral-500">
        <span>
          {round.level} · {card.theme}
        </span>
        <span>
          {round.index + 1} / {round.cards.length}
        </span>
      </div>

      <div className="flex-1" />

      {reveal ? (
        <button
          type="button"
          onClick={nextAfterReveal}
          className="w-full rounded-2xl border border-amber-500/40 bg-amber-500/10 p-6 space-y-3 text-center"
        >
          <div className="text-xs uppercase tracking-wide text-amber-300">На склад — придёт в учёбу первым</div>
          <div className="text-3xl font-semibold">{reveal.term}</div>
          <div className="text-neutral-300">{reveal.translation_ru}</div>
          {reveal.example_sentence && <div className="text-sm text-neutral-400 italic">{reveal.example_sentence}</div>}
          <div className="text-xs text-neutral-500 pt-2">Нажми, чтобы продолжить</div>
        </button>
      ) : (
        <div
          key={card.id}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          style={{
            transform: `translateX(${dx}px) rotate(${dx / 18}deg)`,
            transition: dragging ? 'none' : `transform ${FLY_OUT_MS}ms ease-out`,
            // 'none', not 'pan-y': with pan-y the browser still scrolled the
            // page on the vertical part of a slightly diagonal swipe, so the
            // screen jerked while flicking cards. The card sits at the
            // bottom of the screen, so nothing is lost by not scrolling on it.
            touchAction: 'none'
          }}
          className="relative rounded-2xl border border-neutral-800 bg-neutral-900 p-6 min-h-56 flex flex-col items-center justify-center gap-3 text-center cursor-grab active:cursor-grabbing"
        >
          <span
            className="absolute top-4 left-4 rounded-md border-2 border-emerald-400 px-2 py-0.5 text-sm font-bold text-emerald-400 -rotate-12"
            style={{ opacity: Math.max(lean, 0) }}
          >
            ЗНАЮ
          </span>
          <span
            className="absolute top-4 right-4 rounded-md border-2 border-amber-400 px-2 py-0.5 text-sm font-bold text-amber-400 rotate-12"
            style={{ opacity: Math.max(-lean, 0) }}
          >
            НЕ ЗНАЮ
          </span>
          <div className="text-2xl font-semibold">{card.prompt}</div>
          {peekId === card.id && card.term ? (
            <>
              <div className="text-2xl font-semibold text-indigo-400">{card.term}</div>
              {card.example && <div className="text-sm text-neutral-400 italic">{card.example}</div>}
            </>
          ) : (
            <>
              <div className="font-mono text-xl tracking-widest text-neutral-300">{card.hint}</div>
              {card.sentence && <div className="text-sm text-neutral-400 italic">{card.sentence}</div>}
              <div className="text-xs text-neutral-600">нажми, чтобы увидеть ответ</div>
            </>
          )}
        </div>
      )}

      {error && <p className="text-sm text-red-400">{error}</p>}

      {reveal ? (
        <Button onClick={nextAfterReveal} className="w-full py-3">
          Дальше
        </Button>
      ) : (
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => decide(false)} disabled={busy || flying} className="flex-1 py-3">
            ← Не знаю
          </Button>
          <Button onClick={() => decide(true)} disabled={busy || flying} className="flex-1 py-3">
            Знаю →
          </Button>
        </div>
      )}

      {last && (
        <button type="button" onClick={undo} disabled={busy} className="w-full text-center text-sm text-neutral-500 hover:text-neutral-300">
          ↶ Отменить: {last.card.prompt} → {last.result.term} ({last.result.correct ? 'знаю' : 'не знаю'})
        </button>
      )}
    </div>
  );
}
