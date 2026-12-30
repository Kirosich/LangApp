import { useEffect, useState, useCallback, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, newRequestId } from '../api/client';
import { useLanguage } from '../context/LanguageContext';
import { useStudySession } from '../hooks/useStudySession';
import { useTheoryThemeLinks } from '../hooks/useTheoryThemeLinks';
import { celebrateLevelUp, celebrateBadge, celebrateSession } from '../utils/confetti';
import { useSessionSound } from '../hooks/useSessionSound';
import { playUiCue, playRatingSound } from '../utils/uiSounds.mjs';
import SparkReward from '../components/ui/SparkReward';
import CardFace, { DirectionToggle } from '../components/CardFace';
import Button from '../components/ui/Button';
import Breadcrumbs from '../components/Breadcrumbs';
import ContextCheck from '../components/ContextCheck';
import LearningFlow from '../components/LearningFlow';
import {flowTrack} from '../utils/productAnalytics';

const RATINGS = [
  { label: 'Заново', quality: 1, className: 'bg-red-600 hover:bg-red-500' },
  { label: 'Трудно', quality: 3, className: 'bg-amber-600 hover:bg-amber-500' },
  { label: 'Хорошо', quality: 4, className: 'bg-emerald-600 hover:bg-emerald-500' },
  { label: 'Легко', quality: 5, className: 'bg-sky-600 hover:bg-sky-500' }
];

const LANGUAGE_LABEL = { kz: 'Казахский', en: 'English' };

function shuffle(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function drawRound(pool, limit) {
  const shuffled = shuffle(pool);
  return limit ? shuffled.slice(0, limit) : shuffled;
}

export default function Study() {
  const { language } = useLanguage();
  const [params] = useSearchParams();
  return <StudyBody key={language + ':' + params.toString()} language={language} />;
}
function StudyBody({language}) {
  const sounds = useSessionSound(language);
  const [searchParams] = useSearchParams();
  const cardIds = searchParams.get('cards') || '';
  const themeFilter = searchParams.get('theme') || '';
  const practiceParam = searchParams.get('practice');
  const themeLinks = useTheoryThemeLinks();
  // Direct entry from the dashboard: "Тренировка" drills a random batch of
  // active cards, independent of what's due today — SM-2 schedule untouched.
  const practiceCount = practiceParam ? parseInt(practiceParam, 10) || 100 : null;
  const guided = searchParams.get('flow') === '1' && !practiceCount;
  const [flowId]=useState(newRequestId);
  const flowSource=searchParams.get('from')==='quest'?'quest':searchParams.get('from')==='home'?'home_study':'study_direct';
  useEffect(()=>{if(guided)flowTrack(flowId,language,'flow_start',{surface:flowSource},'start');},[guided,flowId,language,flowSource]);

  const [cards, setCards] = useState(null);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  // Opened «Подсказка» on the current recall card (logged with the rating).
  const [hintUsed, setHintUsed] = useState(false);
  const [nextDirection, setNextDirection] = useState(null);
  const [actionError, setActionError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [flowEvents, setFlowEvents] = useState([]);
  const [flowExit, setFlowExit] = useState(false);
  const [ending, setEnding] = useState(false);
  const { recordCard, endNow } = useStudySession('study', language, { enabled: !guided || (cards?.length ?? 0) > 0 });
  const sessionEndedForUiRef = useRef(false);

  const [practiceMode, setPracticeMode] = useState(false);
  const [practicePool, setPracticePool] = useState([]);
  const [practiceLimit, setPracticeLimit] = useState(null);
  const [practiceCards, setPracticeCards] = useState([]);
  const [practiceIndex, setPracticeIndex] = useState(0);
  const [practiceFlipped, setPracticeFlipped] = useState(false);

  useEffect(() => {
    if (practiceCount) return;
    sounds.begin();
    const request = cardIds ? api.getCards({ ids: cardIds }) : api.getDueCards({ language, theme: themeFilter });
    request.then(setCards).catch((e) => setError(e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language, cardIds, themeFilter, practiceCount]);

  useEffect(() => {
    if (!practiceCount) return;
    api
      .getCards({ language, status: 'active' })
      .then((pool) => {
        setPracticePool(pool);
        setPracticeLimit(practiceCount);
        setPracticeCards(drawRound(pool, practiceCount));
        setPracticeIndex(0);
        setPracticeFlipped(false);
        setPracticeMode(true);
      })
      .catch((e) => setError(e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language, practiceCount]);

  useEffect(() => {
    if (!cards || cards.length === 0 || index < cards.length || sessionEndedForUiRef.current) return;
    sessionEndedForUiRef.current = true;
    const ended = endNow();
    sounds.finish(ended);
    celebrateSession();
    ended.then((result) => {
      if (result?.newly_earned_badges?.length) celebrateBadge();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cards, index]);

  useEffect(()=>{
    if(guided&&cards&&index>=cards.length)flowTrack(flowId,language,'study_done',{outcome:cards.length?'complete':'empty',answered:flowEvents.length},'study_done');
  },[guided,cards,index,flowEvents.length,flowId,language]);

  const flip = useCallback(() => { playUiCue('flip'); setFlipped((f) => !f); }, []);
  const practiceFlip = useCallback(() => { playUiCue('flip'); setPracticeFlipped((f) => !f); }, []);

  useEffect(() => {
    function onKey(e) {
      if (e.target?.closest?.('input, textarea, button, [contenteditable=true]')) return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (practiceMode) {
          practiceFlip();
        } else {
          flip();
        }
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [flip, practiceFlip, practiceMode]);

  function startPractice() {
    playUiCue('next');
    setPracticePool(cards);
    setPracticeLimit(null);
    setPracticeCards(drawRound(cards, null));
    setPracticeIndex(0);
    setPracticeFlipped(false);
    setPracticeMode(true);
  }

  function nextPractice() {
    playUiCue('next');
    recordCard();
    setPracticeFlipped(false);
    setPracticeIndex((i) => {
      const next = i + 1;
      if (next >= practiceCards.length) {
        // loop back around with a fresh shuffle so the drill never runs out
        setPracticeCards(drawRound(practicePool, practiceLimit));
        return 0;
      }
      return next;
    });
  }

  // One idempotency key per card on screen, kept until its rating goes
  // through: if a response is lost and the button is pressed again, the
  // server recognises the same press instead of reviewing the card twice.
  const pressRef = useRef(null);
  const busyRef = useRef(false);

  function advanceCard(card) {
    if (nextDirection?.id === card.id) {
      setCards((cs) => cs.map((c) => c.id === card.id
        ? { ...c, direction: nextDirection.direction, recall: nextDirection.recall } : c));
    }
    setNextDirection(null);
    setActionError('');
    setHintUsed(false);
    setFlipped(false);
    setIndex((i) => i + 1);
  }

  async function rate(quality) {
    if (busyRef.current) return;
    const card = cards[index];
    const key = `${card.id}:${index}`;
    if (pressRef.current?.key !== key) {
      if (quality == null) return;
      playRatingSound(quality);
      pressRef.current = {
        key, id: newRequestId(), quality, hintUsed,
        askedDirection: card.direction || 'recognize'
      };
    }
    const press = pressRef.current;
    if (quality == null) playUiCue('tap');
    busyRef.current = true;
    setActionError('');
    setSubmitting(true);
    try {
      const result = await api.reviewCard(card.id, press.quality, press.id, press.hintUsed, press.askedDirection);
      pressRef.current = null;
      recordCard();
      if (guided) setFlowEvents(old=>[...old,{kind:'study',cardId:card.id,term:card.term,translation:card.translation_ru,
        direction:press.askedDirection,hintUsed:press.hintUsed,quality:press.quality}]);
      if (result.leveled_up) celebrateLevelUp();
      advanceCard(card);
    } catch (e) {
      // Keep the exact rating and the card available after a lost response.
      setActionError(e.message);
    } finally {
      busyRef.current = false;
      setSubmitting(false);
    }
  }

  // Save the NEXT preference without altering the prompt already answered.
  async function changeDirection(direction) {
    if (busyRef.current || pressRef.current) return;
    const card = cards[index];
    playUiCue('next');
    busyRef.current = true;
    setSubmitting(true);
    setActionError('');
    try {
      const updated = await api.setCardDirection(card.id, direction);
      setNextDirection({ id: card.id, direction: updated.direction, recall: updated.recall });
    } catch (e) {
      setActionError(e.message);
    } finally {
      busyRef.current = false;
      setSubmitting(false);
    }
  }

  async function master() {
    if (busyRef.current || pressRef.current) return;
    const card = cards[index];
    playRatingSound(5);
    busyRef.current = true;
    setSubmitting(true);
    try {
      const result = await api.masterCard(card.id);
      recordCard();
      if (guided) setFlowEvents(old=>[...old,{kind:'master',cardId:card.id,term:card.term,translation:card.translation_ru}]);
      if (result.leveled_up) celebrateLevelUp();
      advanceCard(card);
    } catch (e) {
      setActionError(e.message);
    } finally {
      busyRef.current = false;
      setSubmitting(false);
    }
  }

  async function leaveCore() {
    if (ending || submitting) return;
    setEnding(true);
    if(guided)flowTrack(flowId,language,'study_done',{outcome:'stop',answered:flowEvents.length},'study_done');
    sessionEndedForUiRef.current = true;
    sounds.cancel();
    await endNow();
    setFlowExit(true);
  }

  if (guided && flowExit) return <LearningFlow flowId={flowId} language={language} studyEvents={flowEvents} initialStop />;
  if (error) return <div className="p-4 space-y-4 text-red-400"><p>{error}</p>{guided&&<Button to="/" variant="secondary" className="block text-center p-3">На сегодня всё</Button>}</div>;

  if (practiceCount) {
    if (!practiceMode) return <div className="p-4 text-neutral-400">Загрузка…</div>;
    if (practiceCards.length === 0) {
      return (
        <EmptyState
          title="Нет карточек для тренировки"
          subtitle="Добавьте карточки в этом языке или переключитесь на другой."
        />
      );
    }
    return (
      <PracticeCard
        card={practiceCards[practiceIndex]}
        index={practiceIndex}
        total={practiceCards.length}
        flipped={practiceFlipped}
        onFlip={practiceFlip}
        onNext={nextPractice}
        exitTo="/"
        exitLabel="Закончить тренировку"
        themeLinks={themeLinks}
      />
    );
  }

  if (!cards) return <div className="p-4 text-neutral-400">Загрузка…</div>;

  if (cards.length === 0) {
    if (guided) return <LearningFlow flowId={flowId} language={language} studyEvents={flowEvents} />;
    return (
      <EmptyState
        title="Нет карточек к повторению"
        subtitle="Все выучено на сегодня — загляните позже, или добавьте новые карточки."
        actions={language === 'en' ? <ContextCheck /> : null}
      />
    );
  }

  if (index >= cards.length) {
    if (guided) return <LearningFlow flowId={flowId} language={language} studyEvents={flowEvents}/>;
    if (practiceMode) {
      return (
        <PracticeCard
          card={practiceCards[practiceIndex]}
          index={practiceIndex}
          total={practiceCards.length}
          flipped={practiceFlipped}
          onFlip={practiceFlip}
          onNext={nextPractice}
          onExit={() => setPracticeMode(false)}
          exitLabel="Закончить тренировку"
          themeLinks={themeLinks}
        />
      );
    }

    return (
      <EmptyState
        title="Сессия завершена"
        celebrate
        subtitle={`Повторено карточек: ${cards.length}`}
        actions={
          <div className="flex flex-col gap-4 items-center">
          {language === 'en' && <ContextCheck />}
          <button
            onClick={startPractice}
            className="rounded-lg bg-sky-700 hover:bg-sky-600 px-4 py-2 text-sm text-white"
          >
            Ещё раз (тренировка, без влияния на расписание)
          </button>
          </div>
        }
      />
    );
  }

  const card = cards[index];
  const pendingReview = pressRef.current?.key === `${card.id}:${index}`;
  const preferredDirection = nextDirection?.id === card.id ? nextDirection.direction : card.direction;

  return (
    <div className="p-4 max-w-lg mx-auto flex flex-col gap-4">
      <Breadcrumbs items={[{ label: 'Обучение', to: '/learn' }, { label: 'Dictionary', to: '/learn/vocabulary' }, { label: 'Учить' }]} />

      <div className="text-sm text-neutral-400 text-center">
        Карточка {index + 1} из {cards.length}
      </div>

      <div
        role="button"
        tabIndex={0}
        onClick={flip}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && e.target === e.currentTarget) {
            e.preventDefault();
            flip();
          }
        }}
        className="w-full min-h-[220px] rounded-2xl border border-neutral-800 bg-neutral-900 p-6 flex flex-col items-center justify-center gap-3 text-center cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500"
      >
        <span className="text-xs uppercase tracking-wide text-neutral-500">
          {LANGUAGE_LABEL[card.language]} · {card.theme}
          <TheoryLink link={themeLinks[`${card.language}::${card.theme}`]} />
        </span>
        <CardFace card={card} flipped={flipped} hintShown={hintUsed} onHint={() => { if (!pendingReview && !submitting && !hintUsed) { playUiCue('hint'); setHintUsed(true); } }} />
        {!flipped && <span className="text-xs text-neutral-600 mt-4">нажмите или Space, чтобы перевернуть</span>}
      </div>

      {flipped && (
        <>
          <div className="grid grid-cols-4 gap-2">
            {RATINGS.map((r) => (
              <button
                key={r.quality}
                disabled={submitting || pendingReview || (r.quality === 5 && hintUsed && card.direction === 'recall')}
                title={r.quality === 5 && hintUsed && card.direction === 'recall' ? 'С подсказкой — не «легко»' : undefined}
                onClick={() => rate(r.quality)}
                className={`rounded-xl py-3 text-sm font-medium text-white transition-[background-color,transform] motion-safe:active:scale-95 disabled:opacity-50 ${r.className}`}
              >
                {r.label}
              </button>
            ))}
          </div>
          <DirectionToggle card={{ ...card, direction: preferredDirection }} onChange={changeDirection} disabled={submitting || pendingReview} />
          <button
            onClick={master}
            disabled={submitting || pendingReview}
            className="text-xs text-neutral-600 hover:text-emerald-500 disabled:opacity-50 self-center"
          >
            Знаю досконально, больше не показывать
          </button>
        </>
      )}
      {guided && <button type="button" disabled={submitting||ending} onClick={leaveCore} className="py-3 text-sm text-neutral-400 disabled:opacity-50">На сегодня всё</button>}
      {actionError && (
        <div role="alert" className="rounded-xl border border-amber-800 bg-neutral-900 p-3 text-sm text-neutral-300 text-center">
          {pendingReview ? 'Не удалось подтвердить сохранение оценки. Повтори отправку — оценка не задвоится.' : actionError}
          {pendingReview && (
            <button type="button" disabled={submitting} onClick={() => rate()}
              className="mt-3 block mx-auto rounded-lg bg-sky-700 px-4 py-2 text-white disabled:opacity-50">
              Повторить отправку
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function PracticeCard({ card, index, total, flipped, onFlip, onNext, onExit, exitTo, exitLabel, themeLinks = {} }) {
  return (
    <div className="p-4 max-w-lg mx-auto flex flex-col gap-4">
      <Breadcrumbs items={[{ label: 'Обучение', to: '/learn' }, { label: 'Dictionary', to: '/learn/vocabulary' }, { label: 'Учить' }]} />

      <div className="text-sm text-neutral-400 text-center">
        Тренировка · карточка {index + 1} из {total}
      </div>

      <div
        role="button"
        tabIndex={0}
        onClick={onFlip}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && e.target === e.currentTarget) {
            e.preventDefault();
            onFlip();
          }
        }}
        className="w-full min-h-[220px] rounded-2xl border border-neutral-800 bg-neutral-900 p-6 flex flex-col items-center justify-center gap-3 text-center cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500"
      >
        <span className="text-xs uppercase tracking-wide text-neutral-500">
          {LANGUAGE_LABEL[card.language]} · {card.theme}
          <TheoryLink link={themeLinks[`${card.language}::${card.theme}`]} />
        </span>
        <CardFace card={card} flipped={flipped} />
        {!flipped && <span className="text-xs text-neutral-600 mt-4">нажмите или Space, чтобы перевернуть</span>}
      </div>

      {flipped && (
        <Button onClick={onNext} variant="secondary" className="py-3 text-sm font-medium">
          Дальше
        </Button>
      )}

      {exitTo ? (
        <Link to={exitTo} className="text-xs text-neutral-600 hover:text-neutral-400 self-center">
          {exitLabel}
        </Link>
      ) : (
        <button onClick={onExit} className="text-xs text-neutral-600 hover:text-neutral-400 self-center">
          {exitLabel}
        </button>
      )}
    </div>
  );
}

function TheoryLink({ link }) {
  if (!link) return null;
  return (
    <Link
      to={`/theory/topics/${link.topic_slug}`}
      title={link.topic_title}
      className="ml-2 text-indigo-400 hover:text-indigo-300 normal-case"
    >
      Теория
    </Link>
  );
}

function EmptyState({ title, subtitle, actions, celebrate = false }) {
  return (
    <div className="p-4 max-w-lg mx-auto flex flex-col gap-3">
      <Breadcrumbs items={[{ label: 'Обучение', to: '/learn' }, { label: 'Dictionary', to: '/learn/vocabulary' }, { label: 'Учить' }]} />
      <div className="text-center flex flex-col items-center gap-3 mt-12">
      {celebrate && <SparkReward />}
      <div className="text-xl font-semibold">{title}</div>
      <div className="text-neutral-400">{subtitle}</div>
      {actions && <div className="mt-4">{actions}</div>}
      <Button to="/" variant="secondary" radius="lg" className="mt-2 px-4 py-2 text-sm">
        На дашборд
      </Button>
      </div>
    </div>
  );
}
