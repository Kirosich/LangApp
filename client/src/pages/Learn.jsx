import { Link } from 'react-router-dom';
import Breadcrumbs from '../components/Breadcrumbs';

// IA redesign (2026-09-28): new umbrella tab replacing the old flat
// bottom nav (Учить / Упражнения / Теория were three separate tabs that
// all meant "practice/learn something"). This is a landing hub over four
// branches -- for now each branch links to its existing screen(s)
// unchanged; splitting Theory.jsx's own tab system into dedicated routes
// is a later stage, not done in this pass (see langapp-ia-redesign-2026-09
// memory note). Nothing here removes a working route, only regroups entry
// points into it.
const BRANCHES = [
  {
    to: '/challenges',
    icon: '🌍',
    label: 'Задания из жизни',
    description: 'Сделать что-то настоящее на языке: письмо клиенту, пост, разговор'
  },
  {
    to: '/writing',
    icon: '✍️',
    label: 'Письмо дня',
    description: 'Несколько предложений по-английски каждый день — разбор по запросу у Claude'
  },
  {
    to: '/theory?tab=plan',
    icon: '🗓️',
    label: 'Мой план',
    description: 'Личный план на 20 часов — грамматика и словарь по обоим языкам'
  },
  {
    to: '/learn/vocabulary',
    icon: '📚',
    label: 'Словарный запас',
    description: 'Карточки, упражнения, диалоги, чтение, фильмы'
  },
  {
    to: '/theory',
    icon: '📖',
    label: 'Грамматика',
    description: 'Справочник тем с примерами и упражнениями'
  },
  {
    to: '/learn/exams',
    icon: '🏆',
    label: 'Экзамены',
    description: 'Все виды проверки в одном месте'
  }
];

// Separate static learning apps under apps/ (served by the same server,
// outside the SPA router -- hence a plain <a>, not <Link>).
const OTHER = [
  {
    href: '/guitarism/',
    icon: '🎸',
    label: 'Гитаризм',
    description: 'Путь гитариста: упражнения, метроном, повторение навыков'
  }
];

export default function Learn() {
  return (
    <div className="p-4 max-w-lg mx-auto space-y-4 lg:max-w-3xl lg:p-6">
      <Breadcrumbs items={[{ label: 'Обучение' }]} />
      <h1 className="text-lg font-semibold">Обучение</h1>

      <div className="space-y-3 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0">
        {BRANCHES.map((b) => (
          <Link
            key={b.to}
            to={b.to}
            className="flex items-start gap-3 rounded-xl border border-neutral-800 bg-neutral-900 hover:bg-neutral-800 p-4 transition-colors"
          >
            <span className="text-2xl shrink-0">{b.icon}</span>
            <div className="min-w-0">
              <div className="font-medium">{b.label}</div>
              <div className="text-sm text-neutral-500 mt-0.5">{b.description}</div>
            </div>
          </Link>
        ))}
      </div>

      <h2 className="text-sm font-medium text-neutral-500 pt-2">Другие занятия</h2>
      <div className="space-y-3 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0">
        {OTHER.map((b) => (
          <a
            key={b.href}
            href={b.href}
            className="flex items-start gap-3 rounded-xl border border-neutral-800 bg-neutral-900 hover:bg-neutral-800 p-4 transition-colors"
          >
            <span className="text-2xl shrink-0">{b.icon}</span>
            <div className="min-w-0">
              <div className="font-medium">{b.label}</div>
              <div className="text-sm text-neutral-500 mt-0.5">{b.description}</div>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}
