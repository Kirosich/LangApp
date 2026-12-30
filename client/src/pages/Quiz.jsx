import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, endSessionOnUnload } from '../api/client';
import { HIDDEN_TIMEOUT_MS, idleSecondsSince } from '../hooks/useStudySession';
import { useLanguage } from '../context/LanguageContext';
import ChoiceQuiz from '../components/quiz/ChoiceQuiz';
import TypingQuiz from '../components/quiz/TypingQuiz';
import MatchingQuiz from '../components/quiz/MatchingQuiz';
import SentenceQuiz from '../components/quiz/SentenceQuiz';
import ListeningQuiz from '../components/quiz/ListeningQuiz';
import ParadigmTable from '../components/quiz/ParadigmTable';
import GrammarMixQuiz from '../components/quiz/GrammarMixQuiz';
import Breadcrumbs from '../components/Breadcrumbs';
import Button from '../components/ui/Button';
import { celebrateBadge, celebrateSession } from '../utils/confetti';
import SparkReward from '../components/ui/SparkReward';
import { playAnswerSound } from '../utils/uiSounds.mjs';
import { useSessionSound } from '../hooks/useSessionSound';

const TYPE_OPTIONS = [
  { value: 'choice', label: 'Выбор варианта' },
  { value: 'typing', label: 'Ввод с клавиатуры' },
  { value: 'matching', label: 'Сопоставление пар' },
  { value: 'sentence', label: 'Собери предложение' },
  { value: 'listening', label: 'Аудирование (на слух)' },
  { value: 'table', label: 'Таблица (склонение/спряжение)' },
  { value: 'grammar', label: 'Грамматика вперемешку' }
];

const SESSION_TYPE_FOR_QUIZ = {
  choice: 'quiz_choice',
  typing: 'quiz_typing',
  matching: 'quiz_matching',
  sentence: 'quiz_sentence',
  listening: 'quiz_listening',
  table: 'theory_drill',
  grammar: 'theory_drill'
};

const LANG_LABEL = { kz: 'казахский', en: 'английский' };
const LANG_LABEL_GEN = { kz: 'казахского', en: 'английского' };

export default function Quiz() {
  const [searchParams] = useSearchParams();
  const { language } = useLanguage();
  const sounds = useSessionSound(language);

  const [stage, setStage] = useState('settings'); // settings | playing | result
  const [themes, setThemes] = useState([]);
  const [type, setType] = useState(searchParams.get('type') || 'choice');
  const [theme, setTheme] = useState('');
  const [count, setCount] = useState(10);
  const [includeMastered, setIncludeMastered] = useState(false);
  const [includeBacklog, setIncludeBacklog] = useState(false);
  const [typingDirection, setTypingDirection] = useState('lang_to_ru');
  const [paradigmTypes, setParadigmTypes] = useState([]);
  const [paradigmType, setParadigmType] = useState('');
  const [grammarCategories, setGrammarCategories] = useState([]);
  const [grammarCategory, setGrammarCategory] = useState('');
  const [grammarOnlyRead, setGrammarOnlyRead] = useState(false);
  const [quizData, setQuizData] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const sessionIdRef = useRef(null);
  const cardsReviewedRef = useRef(0);
  const correctCountRef = useRef(0);
  const sessionEndedRef = useRef(true);
  const sessionTypeRef = useRef(null);
  const sessionLanguageRef = useRef(null);
  const hiddenTimerRef = useRef(null);
  const hiddenAtRef = useRef(null);

  useEffect(() => {
    setTheme('');
    api.getStats({ language }).then((s) => setThemes(s.by_theme.map((t) => t.theme))).catch(() => {});
  }, [language]);

  useEffect(() => {
    setGrammarCategory('');
    api
      .getTheoryTopics(language)
      .then((topics) => setGrammarCategories([...new Set(topics.map((t) => t.category).filter(Boolean))]))
      .catch(() => {});
  }, [language]);

  useEffect(() => {
    api
      .getParadigmTypes(language)
      .then((types) => {
        setParadigmTypes(types);
        setParadigmType((prev) => (types.some((t) => t.type === prev) ? prev : types[0]?.type || ''));
      })
      .catch(() => {});
  }, [language]);

  function endActiveSession(idleSeconds = 0) {
    if (sessionEndedRef.current || !sessionIdRef.current) return null;
    sessionEndedRef.current = true;
    return api
      .endSession(sessionIdRef.current, cardsReviewedRef.current, correctCountRef.current, idleSeconds)
      .catch(() => null);
  }

  useEffect(() => {
    function handlePageHide() {
      clearHiddenTimer();
      if (!sessionEndedRef.current && sessionIdRef.current) {
        endSessionOnUnload(
          sessionIdRef.current,
          cardsReviewedRef.current,
          correctCountRef.current,
          idleSecondsSince(hiddenAtRef.current)
        );
        sessionEndedRef.current = true;
      }
    }

    function clearHiddenTimer() {
      if (hiddenTimerRef.current) {
        clearTimeout(hiddenTimerRef.current);
        hiddenTimerRef.current = null;
      }
    }

    // Same fix as useStudySession: a session left running while the tab
    // is hidden (phone locked, app backgrounded) otherwise counts that
    // idle gap as quiz time, since minutes are a plain started_at/
    // ended_at diff with no activity tracking on the server.
    function handleVisibilityChange() {
      if (document.hidden) {
        clearHiddenTimer();
        hiddenAtRef.current = Date.now();
        hiddenTimerRef.current = setTimeout(
          () => endActiveSession(idleSecondsSince(hiddenAtRef.current)),
          HIDDEN_TIMEOUT_MS
        );
      } else {
        clearHiddenTimer();
        const hiddenAt = hiddenAtRef.current;
        hiddenAtRef.current = null;
        // Timer may never have fired (mobile freezes it in background).
        if (hiddenAt && Date.now() - hiddenAt >= HIDDEN_TIMEOUT_MS) {
          endActiveSession(idleSecondsSince(hiddenAt));
        }
        if (sessionEndedRef.current && sessionTypeRef.current) {
          // Was away long enough to auto-close -- pick back up with a
          // fresh session if the quiz is still in progress.
          sessionEndedRef.current = false;
          api
            .startSession(sessionTypeRef.current, sessionLanguageRef.current)
            .then((session) => {
              sessionIdRef.current = session.id;
            })
            .catch(() => {});
        }
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handlePageHide);
    return () => {
      clearHiddenTimer();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageHide);
      endActiveSession();
    };
  }, []);

  async function start(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const data =
        type === 'table'
          ? { type: 'table', paradigmType }
          : type === 'grammar'
            ? {
                type: 'grammar',
                ...(await api.getRandomTheoryDrills({
                  language,
                  count,
                  category: grammarCategory,
                  onlyRead: grammarOnlyRead ? 'true' : ''
                }))
              }
            : await api.getQuiz({
              type,
              theme,
              language,
              count,
              includeMastered: includeMastered ? 'true' : '',
              includeBacklog: includeBacklog ? 'true' : '',
              direction: type === 'typing' ? typingDirection : ''
            });
      sounds.begin();
      setQuizData(data);
      setStage('playing');

      cardsReviewedRef.current = 0;
      correctCountRef.current = 0;
      sessionEndedRef.current = false;
      sessionTypeRef.current =
        type === 'typing' && typingDirection === 'ru_to_lang' ? 'quiz_typing_reverse' : SESSION_TYPE_FOR_QUIZ[type];
      sessionLanguageRef.current = language;
      const session = await api.startSession(sessionTypeRef.current, sessionLanguageRef.current);
      sessionIdRef.current = session.id;
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  function progress(isCorrect) {
    playAnswerSound(isCorrect);
    cardsReviewedRef.current += 1;
    if (isCorrect) correctCountRef.current += 1;
  }

  function finish(score, total) {
    const ended = endActiveSession();
    if (cardsReviewedRef.current > 0) { sounds.finish(ended); celebrateSession(); }
    ended?.then((result) => {
      if (result?.newly_earned_badges?.length) celebrateBadge();
    });
    sessionTypeRef.current = null;
    setResult({ score, total });
    setStage('result');
  }

  function restart() {
    setStage('settings');
    setQuizData(null);
    setResult(null);
  }

  if (stage === 'result') {
    const total = result.total ?? (quizData.type === 'matching' ? quizData.rounds.flat().length : quizData.questions.length);
    return (
      <div className="p-4 max-w-lg mx-auto flex flex-col gap-3">
        <Breadcrumbs items={[{ label: 'Обучение', to: '/learn' }, { label: 'Dictionary', to: '/learn/vocabulary' }, { label: 'Упражнения' }]} />
        <div className="flex flex-col items-center gap-3 mt-12">
          {cardsReviewedRef.current > 0 && <SparkReward />}
          <div className="text-2xl font-semibold">Результат</div>
        <div className="text-4xl font-bold text-indigo-400">
          {result.score} / {total}
        </div>
        <div className="flex gap-2 mt-4">
          <Button onClick={restart} variant="secondary" radius="lg" className="px-4 py-2 text-sm">
            Новый квиз
          </Button>
          <Button to="/" variant="secondary" radius="lg" className="px-4 py-2 text-sm">
            На дашборд
          </Button>
        </div>
        </div>
      </div>
    );
  }

  if (stage === 'playing') {
    const breadcrumb = (
      <Breadcrumbs items={[{ label: 'Обучение', to: '/learn' }, { label: 'Dictionary', to: '/learn/vocabulary' }, { label: 'Упражнения' }]} />
    );

    let content = null;
    if (quizData.type === 'choice' && quizData.questions.length > 0) {
      content = <ChoiceQuiz questions={quizData.questions} onFinish={finish} onProgress={progress} />;
    } else if (quizData.type === 'typing' && quizData.questions.length > 0) {
      content = <TypingQuiz questions={quizData.questions} onFinish={finish} onProgress={progress} />;
    } else if (quizData.type === 'matching' && quizData.rounds.length > 0) {
      content = <MatchingQuiz rounds={quizData.rounds} onFinish={finish} onProgress={progress} />;
    } else if (quizData.type === 'sentence' && quizData.questions.length > 0) {
      content = <SentenceQuiz questions={quizData.questions} onFinish={finish} onProgress={progress} />;
    } else if (quizData.type === 'listening' && quizData.questions.length > 0) {
      content = <ListeningQuiz questions={quizData.questions} onFinish={finish} onProgress={progress} />;
    } else if (quizData.type === 'grammar' && quizData.drills.length > 0) {
      content = <GrammarMixQuiz drills={quizData.drills} onFinish={finish} onProgress={progress} />;
    } else if (quizData.type === 'table') {
      content = <ParadigmTable language={language} paradigmType={quizData.paradigmType} onFinish={finish} onProgress={progress} />;
    }

    if (content) {
      return (
        <div className="p-4 max-w-lg mx-auto space-y-4">
          {breadcrumb}
          {content}
        </div>
      );
    }

    return (
      <div className="p-4 max-w-lg mx-auto space-y-4">
        {breadcrumb}
        <div className="text-center mt-12">
          <div className="text-neutral-400 mb-4">
            {quizData.type === 'grammar' ? 'Нет дриллов под эти условия.' : 'Недостаточно карточек для этого квиза.'}
          </div>
          <Button onClick={restart} variant="secondary" radius="lg" className="px-4 py-2 text-sm">
            Назад
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 max-w-lg mx-auto">
      <Breadcrumbs items={[{ label: 'Обучение', to: '/learn' }, { label: 'Dictionary', to: '/learn/vocabulary' }, { label: 'Упражнения' }]} />
      <h1 className="text-lg font-semibold mb-4 mt-2">Настройки упражнения</h1>
      <form onSubmit={start} className="space-y-4">
        <div>
          <label className="block text-sm text-neutral-400 mb-1">Тип</label>
          <div className="grid grid-cols-1 gap-2">
            {TYPE_OPTIONS.map((opt) => (
              <button
                type="button"
                key={opt.value}
                onClick={() => setType(opt.value)}
                className={`rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                  type === opt.value ? 'border-indigo-500 bg-indigo-500/20' : 'border-neutral-800 bg-neutral-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {type === 'table' ? (
          <div>
            <label className="block text-sm text-neutral-400 mb-1">Тип таблицы</label>
            <select
              value={paradigmType}
              onChange={(e) => setParadigmType(e.target.value)}
              className="w-full rounded-lg bg-neutral-900 border border-neutral-800 px-3 py-2"
            >
              {paradigmTypes.length === 0 && <option value="">Нет таблиц для этого языка</option>}
              {paradigmTypes.map((t) => (
                <option key={t.type} value={t.type}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
        ) : type === 'grammar' ? (
          <>
            <div>
              <label className="block text-sm text-neutral-400 mb-1">Раздел грамматики</label>
              <select
                value={grammarCategory}
                onChange={(e) => setGrammarCategory(e.target.value)}
                className="w-full rounded-lg bg-neutral-900 border border-neutral-800 px-3 py-2"
              >
                <option value="">Вся грамматика</option>
                {grammarCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm text-neutral-400 mb-1">Количество вопросов</label>
              <input
                type="number"
                min={1}
                max={100}
                value={count}
                onChange={(e) => setCount(e.target.value)}
                className="w-full rounded-lg bg-neutral-900 border border-neutral-800 px-3 py-2"
              />
            </div>

            <label className="flex items-center gap-2 text-sm text-neutral-400">
              <input
                type="checkbox"
                checked={grammarOnlyRead}
                onChange={(e) => setGrammarOnlyRead(e.target.checked)}
                className="rounded border-neutral-700 bg-neutral-900"
              />
              Только темы, отмеченные как изученные
            </label>
          </>
        ) : (
          <>
            {type === 'typing' && (
              <div>
                <label className="block text-sm text-neutral-400 mb-1">Направление</label>
                <select
                  value={typingDirection}
                  onChange={(e) => setTypingDirection(e.target.value)}
                  className="w-full rounded-lg bg-neutral-900 border border-neutral-800 px-3 py-2"
                >
                  <option value="lang_to_ru">С {LANG_LABEL_GEN[language]} на русский</option>
                  <option value="ru_to_lang">С русского на {LANG_LABEL[language]}</option>
                </select>
              </div>
            )}

            <div>
              <label className="block text-sm text-neutral-400 mb-1">Тема</label>
              <select
                value={theme}
                onChange={(e) => setTheme(e.target.value)}
                className="w-full rounded-lg bg-neutral-900 border border-neutral-800 px-3 py-2"
              >
                <option value="">Все темы</option>
                {themes.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm text-neutral-400 mb-1">Количество вопросов</label>
              <input
                type="number"
                min={1}
                max={50}
                value={count}
                onChange={(e) => setCount(e.target.value)}
                className="w-full rounded-lg bg-neutral-900 border border-neutral-800 px-3 py-2"
              />
            </div>

            <label className="flex items-center gap-2 text-sm text-neutral-400">
              <input
                type="checkbox"
                checked={includeMastered}
                onChange={(e) => setIncludeMastered(e.target.checked)}
                className="rounded border-neutral-700 bg-neutral-900"
              />
              Включать слова, отмеченные «уже знаю»
            </label>

            <label className="flex items-center gap-2 text-sm text-neutral-400">
              <input
                type="checkbox"
                checked={includeBacklog}
                onChange={(e) => setIncludeBacklog(e.target.checked)}
                className="rounded border-neutral-700 bg-neutral-900"
              />
              Включать карточки со склада (ещё не введены в SRS)
            </label>
          </>
        )}

        {error && <p className="text-sm text-red-400">{error}</p>}

        <Button type="submit" disabled={loading || (type === 'table' && !paradigmType)} className="w-full py-3 font-medium">
          {loading ? 'Загрузка…' : 'Начать'}
        </Button>
      </form>
    </div>
  );
}
