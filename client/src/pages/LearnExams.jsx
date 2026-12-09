import { Link } from 'react-router-dom';
import Breadcrumbs from '../components/Breadcrumbs';

// IA redesign (2026-09-28): before this, "test yourself" was three
// unrelated flows discoverable in three unrelated places -- Theory's own
// "Экзамен" tab (grammar certification), a Dashboard action button
// (vocab+grammar profile), and a button buried inside a specific movie's
// detail page (per-title exam). This page is the first stop that names
// all three together; each still links to its existing, unchanged flow.
const ITEMS = [
  {
    to: '/placement',
    icon: '🧱',
    label: 'Тест базового словаря',
    description: 'Проверь, какие простые слова уже знаешь — они засчитаются в словарь'
  },
  {
    to: '/theory?tab=exam',
    icon: '📐',
    label: 'Экзамен по уровню (грамматика)',
    description: 'Сертификационная проверка по грамматике — нужно 100% правильных ответов'
  },
  {
    to: '/proficiency-test',
    icon: '📋',
    label: 'Тест на уровень (словарь + грамматика)',
    description: 'Комплексная диагностика по секциям, с профилем результата'
  },
  {
    to: '/media',
    icon: '🎬',
    label: 'Экзамен по фильму/сериалу',
    description: 'Проверка по словам конкретного тайтла — открой тайтл, экзамен внутри'
  }
];

export default function LearnExams() {
  return (
    <div className="p-4 max-w-lg mx-auto space-y-4">
      <Breadcrumbs items={[{ label: 'Обучение', to: '/learn' }, { label: 'Экзамены' }]} />
      <h1 className="text-lg font-semibold">Экзамены</h1>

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
