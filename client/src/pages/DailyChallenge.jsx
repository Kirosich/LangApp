import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { useLanguage } from '../context/LanguageContext';
import { useStudySession } from '../hooks/useStudySession';
import { celebrateBadge, celebrateSession } from '../utils/confetti';
import SparkReward from '../components/ui/SparkReward';
import { playAnswerSound, uiSounds } from '../utils/uiSounds.mjs';
import { useSessionSound } from '../hooks/useSessionSound';
import Button from '../components/ui/Button';
import Breadcrumbs from '../components/Breadcrumbs';
import ChoiceQuiz from '../components/quiz/ChoiceQuiz';
import TypingQuiz from '../components/quiz/TypingQuiz';
import MatchingQuiz from '../components/quiz/MatchingQuiz';
import SentenceQuiz from '../components/quiz/SentenceQuiz';
import GrammarMixQuiz from '../components/quiz/GrammarMixQuiz';

// "Тренировка дня" (2026-09-28, Stage 2 of the Dashboard-hero rework):
// a mixed ~20-question challenge across 5 exercise types, all sourced
// from already-learned material only -- reuses the existing per-type
// quiz runners as-is (GrammarMixQuiz/ChoiceQuiz/TypingQuiz/SentenceQuiz/
// MatchingQuiz), just sequencing them in one session instead of
// building new question UI. "Only learned": grammar drills use
// onlyRead=true (topics the user has actually read), vocab/sentence
// quizzes use includeMastered=true with the default includeBacklog
// false -- i.e. active + mastered cards, never backlog.
//
// The user's original ask named "падежи, наклонения" as example grammar
// categories -- not hardcoded here: GrammarMixQuiz already draws
// randomly across whatever categories the user has actually read, so
// those show up naturally if/when the user has read those topics,
// without this page needing to know category names (which don't even
// exist the same way in English's category set).
const SECTION_SIZE = 4;

const SECTION_DEFS = [
  { key: 'grammar', label: 'Грамматика' },
  { key: 'choice', label: 'Слова' },
  { key: 'typing', label: 'Слова (ввод)' },
  { key: 'sentence', label: 'Собери предложение' },
  { key: 'matching', label: 'Сопоставление пар' }
];

export default function DailyChallenge() {
  const { language } = useLanguage();
  const sounds = useSessionSound(language);
  const [sections, setSections] = useState(null);
  const [index, setIndex] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [done, setDone] = useState(false);

  const { recordCard, endNow } = useStudySession('daily_challenge', language);

  useEffect(() => {
    sounds.begin();
    setSections(null);
    setIndex(0);
    setCorrect(0);
    setDone(false);

    Promise.allSettled([
      api.getRandomTheoryDrills({ language, count: SECTION_SIZE, onlyRead: 'true' }),
      api.getQuiz({ type: 'choice', language, count: SECTION_SIZE, includeMastered: 'true' }),
      api.getQuiz({ type: 'typing', language, count: SECTION_SIZE, includeMastered: 'true' }),
      api.getQuiz({ type: 'sentence', language, count: SECTION_SIZE, includeMastered: 'true' }),
      api.getQuiz({ type: 'matching', language, count: SECTION_SIZE, includeMastered: 'true' })
    ]).then(([grammar, choice, typing, sentence, matching]) => {
      const results = {
        grammar: grammar.status === 'fulfilled' ? grammar.value.drills : [],
        choice: choice.status === 'fulfilled' ? choice.value.questions : [],
        typing: typing.status === 'fulfilled' ? typing.value.questions : [],
        sentence: sentence.status === 'fulfilled' ? sentence.value.questions : [],
        matching: matching.status === 'fulfilled' ? matching.value.rounds : []
      };
      const built = SECTION_DEFS.map((def) => ({
        ...def,
        data: results[def.key],
        total: def.key === 'matching' ? results[def.key].flat().length : results[def.key].length
      })).filter((s) => s.total > 0);
      setSections(built);
    });
  }, [language]);

  function progress(isCorrect) {
    playAnswerSound(isCorrect);
    recordCard();
    if (isCorrect) setCorrect((c) => c + 1);
  }

  function finishSection() {
    if (index + 1 >= sections.length) {
      const ended = endNow();
      sounds.finish(ended, 'summary');
      celebrateSession();
      ended.then((result) => {
        if (result?.newly_earned_badges?.length) celebrateBadge();
      });
      setDone(true);
      return;
    }
    uiSounds.play('complete', { gesture: true });
    setIndex((i) => i + 1);
  }

  const breadcrumb = <Breadcrumbs items={[{ label: 'Дашборд', to: '/' }, { label: 'Тренировка дня' }]} />;

  if (!sections) return <div className="p-4 text-neutral-400">Собираю тренировку…</div>;

  const totalQuestions = sections.reduce((sum, s) => sum + s.total, 0);

  if (sections.length === 0) {
    return (
      <div className="p-4 max-w-lg mx-auto space-y-4">
        {breadcrumb}
        <div className="text-center flex flex-col items-center gap-3 mt-12">
          <div className="text-xl font-semibold">Пока маловато изученного материала</div>
          <div className="text-neutral-400">
            Тренировка дня собирается только из уже изученного (прочитанные темы грамматики, активные и «уже знаю»
            карточки) — пройдите ещё немного, и здесь появится микс упражнений.
          </div>
          <Button to="/learn/vocabulary" variant="secondary" radius="lg" className="mt-2 px-4 py-2 text-sm">
            К словарному запасу
          </Button>
        </div>
      </div>
    );
  }

  if (done) {
    return (
      <div className="p-4 max-w-lg mx-auto flex flex-col items-center gap-3 mt-12">
        {breadcrumb}
        <SparkReward />
        <div className="text-2xl font-semibold">Результат</div>
        <div className="text-4xl font-bold text-indigo-400">
          {correct} / {totalQuestions}
        </div>
        <Button to="/" variant="secondary" radius="lg" className="mt-4 px-4 py-2 text-sm">
          На дашборд
        </Button>
      </div>
    );
  }

  const section = sections[index];

  return (
    <div className="p-4 max-w-lg mx-auto space-y-4">
      {breadcrumb}
      <div className="text-xs text-neutral-500 text-center">
        Раздел {index + 1} из {sections.length} · {section.label}
      </div>

      {section.key === 'grammar' && <GrammarMixQuiz drills={section.data} onFinish={finishSection} onProgress={progress} />}
      {section.key === 'choice' && <ChoiceQuiz questions={section.data} onFinish={finishSection} onProgress={progress} />}
      {section.key === 'typing' && <TypingQuiz questions={section.data} onFinish={finishSection} onProgress={progress} />}
      {section.key === 'sentence' && <SentenceQuiz questions={section.data} onFinish={finishSection} onProgress={progress} />}
      {section.key === 'matching' && <MatchingQuiz rounds={section.data} onFinish={finishSection} onProgress={progress} />}
    </div>
  );
}
