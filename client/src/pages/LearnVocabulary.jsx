import { Link } from 'react-router-dom';
import Breadcrumbs from '../components/Breadcrumbs';

// IA redesign (2026-09-28): consolidates every "practice vocabulary" entry
// point (previously reachable only from unrelated places -- Study/Quiz
// were bottom-nav tabs, Диалоги/Чтение lived inside Theory's own tabs,
// Фильмы was buried in the old "Ещё" hub) into one branch under
// Обучение. Each item still points at its existing, unchanged screen.
const ITEMS = [
  { to: '/study', icon: '📇', label: 'Карточки', description: 'Основной цикл повторения (SRS)' },
  {
    to: '/learn/leech-drill',
    icon: '🧹',
    label: 'Добивка слов',
    description: 'Закрепить самые сложные слова после обычного SRS-цикла'
  },
  { to: '/quiz', icon: '🎯', label: 'Упражнения', description: 'Выбор, ввод, сопоставление, аудирование и другое' },
  { to: '/theory?tab=dialogues', icon: '💬', label: 'Диалоги', description: 'Сценарные диалоги с озвучкой и переводом' },
  { to: '/theory?tab=reading', icon: '📰', label: 'Чтение', description: 'Тексты с проверкой понимания' },
  { to: '/media', icon: '🎬', label: 'Фильмы и сериалы', description: 'Тематический словарь и чтение по фильму' }
];

export default function LearnVocabulary() {
  return (
    <div className="p-4 max-w-lg mx-auto space-y-4">
      <Breadcrumbs items={[{ label: 'Обучение', to: '/learn' }, { label: 'Словарный запас' }]} />
      <h1 className="text-lg font-semibold">Словарный запас</h1>

      <div className="space-y-2">
        {ITEMS.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className="flex items-start gap-3 rounded-xl border border-neutral-800 bg-neutral-900 hover:bg-neutral-800 p-4 transition-colors"
          >
            <span className="text-2xl shrink-0">{item.icon}</span>
            <div className="min-w-0">
              <div className="font-medium">{item.label}</div>
              <div className="text-sm text-neutral-500 mt-0.5">{item.description}</div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
