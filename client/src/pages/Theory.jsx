import { useSearchParams } from 'react-router-dom';
import TheoryPlan from '../components/theory/TheoryPlan';
import TheoryReferenceList from '../components/theory/TheoryReferenceList';
import DialogueList from '../components/theory/DialogueList';
import LevelExamPicker from '../components/theory/LevelExamPicker';
import ReadingList from '../components/theory/ReadingList';
import Breadcrumbs from '../components/Breadcrumbs';

// IA redesign (2026-09-28): this page's own tab bar is unchanged, but
// which "Обучение" branch each tab is conceptually under differs -- the
// breadcrumb reflects that (Мой план и Справочник hang directly off
// Обучение, Диалоги/Чтение are under Словарный запас, Экзамен is under
// Экзамены), matching where Learn.jsx/LearnVocabulary.jsx/LearnExams.jsx
// actually link in from.
const BREADCRUMB_FOR_VIEW = {
  reference: [{ label: 'Обучение', to: '/learn' }, { label: 'Грамматика' }],
  plan: [{ label: 'Обучение', to: '/learn' }, { label: 'Мой план' }],
  dialogues: [
    { label: 'Обучение', to: '/learn' },
    { label: 'Словарный запас', to: '/learn/vocabulary' },
    { label: 'Диалоги' }
  ],
  reading: [
    { label: 'Обучение', to: '/learn' },
    { label: 'Словарный запас', to: '/learn/vocabulary' },
    { label: 'Чтение' }
  ],
  exam: [
    { label: 'Обучение', to: '/learn' },
    { label: 'Экзамены', to: '/learn/exams' },
    { label: 'Экзамен по уровню' }
  ]
};

// The 5 tab VALUES stay valid/routable (Learn.jsx, LearnVocabulary.jsx
// and LearnExams.jsx still deep-link here via ?tab=plan/dialogues/
// reading/exam) -- there is no visible tab bar any more, though
// (2026-09-28 follow-up): once Мой план, Диалоги, Чтение and Экзамен
// were all hidden from the button row (each has its own top-level entry
// point elsewhere in Обучение now), only "Справочник" was left, which
// made a single-button row meaningless. This page is Грамматика's
// content directly; the other four views still render correctly if
// something links to them by URL, just without a button UI to switch
// between them here.
const VALID_VIEWS = new Set(['reference', 'plan', 'dialogues', 'reading', 'exam']);

export default function Theory() {
  const [searchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const view = VALID_VIEWS.has(tabParam) ? tabParam : 'reference';

  return (
    <div className={`p-4 max-w-lg mx-auto space-y-4 ${view === 'reference' ? 'lg:max-w-5xl lg:p-6' : ''}`}>
      <Breadcrumbs items={BREADCRUMB_FOR_VIEW[view]} />

      {view === 'reference' && <TheoryReferenceList />}
      {view === 'plan' && <TheoryPlan />}
      {view === 'dialogues' && <DialogueList />}
      {view === 'reading' && <ReadingList />}
      {view === 'exam' && <LevelExamPicker />}
    </div>
  );
}
