import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

const LANGUAGE_OPTIONS = [
  { value: 'kz', label: 'Казахский' },
  { value: 'en', label: 'English' }
];

// IA redesign (2026-09-28): replaces the old flat 5 (Дашборд/Учить/
// Упражнения/Теория/Ещё), which grew feature-by-feature rather than by
// design -- Учить and Упражнения both meant "practice vocabulary" and
// Теория was a 5-tab catch-all of very different things. See the
// langapp-ia-redesign-2026-09 memory note for the full reasoning.
// "Ещё" (More.jsx) is no longer linked from nav -- its four
// destinations are now reachable directly (Карточки, Настройки) or via
// Обучение/Прогресс (Фильмы, Знания); the route itself is left mounted,
// not deleted.
const NAV_ITEMS = [
  { to: '/', label: 'Дашборд', icon: '🏠', end: true },
  { to: '/learn', label: 'Обучение', icon: '🎓' },
  { to: '/progress', label: 'Прогресс', icon: '📈' },
  { to: '/browse', label: 'Карточки', icon: '🗂️' },
  { to: '/settings', label: 'Настройки', icon: '⚙️' }
];

// Phone: bottom tab bar. Desktop (lg+): the same links as a left sidebar.
function navLinkClass({ isActive }) {
  return `flex flex-col items-center justify-center gap-0.5 flex-1 py-2 text-xs transition-colors lg:flex-none lg:flex-row lg:justify-start lg:gap-3 lg:rounded-lg lg:px-3 lg:py-2.5 lg:text-sm ${
    isActive ? 'text-indigo-400 lg:bg-indigo-500/10' : 'text-neutral-500 hover:text-neutral-300 lg:hover:bg-neutral-800/60'
  }`;
}

function LanguageSelect({ language, setLanguage, options, className }) {
  return (
    <select
      value={language}
      onChange={(e) => setLanguage(e.target.value)}
      className={`rounded-lg px-3 py-1.5 text-sm font-medium bg-neutral-900 text-neutral-100 border border-neutral-800 ${className}`}
    >
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  );
}

export default function Layout() {
  const { logout } = useAuth();
  const { language, setLanguage, enabledLanguages } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const online = useOnlineStatus();
  // Languages switched off in Settings are hidden; with only one left
  // there's nothing to choose, so the selector isn't shown at all.
  const languageOptions = LANGUAGE_OPTIONS.filter((opt) => enabledLanguages.includes(opt.value));
  const showLanguageSelect = languageOptions.length > 1;

  return (
    <div className="h-dvh flex flex-col bg-neutral-950 text-neutral-100 overflow-hidden">
      <header className="shrink-0 flex items-center justify-between px-4 py-3 border-b border-neutral-800 bg-neutral-950/95 backdrop-blur z-10">
        <span className="font-semibold">Langapp</span>
        <div className="flex items-center gap-3">
          {showLanguageSelect && (
            <LanguageSelect language={language} setLanguage={setLanguage} options={languageOptions} className="hidden lg:block w-44" />
          )}
          <button
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
            title={theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
            className="rounded-lg border border-neutral-800 px-2 py-1 text-sm leading-none hover:bg-neutral-800"
          >
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>
          <button onClick={logout} className="text-sm text-neutral-500 hover:text-neutral-300">
            Выйти
          </button>
        </div>
      </header>

      {showLanguageSelect && (
        <div className="shrink-0 px-4 py-2 border-b border-neutral-800 bg-neutral-950/95 lg:hidden">
          <LanguageSelect language={language} setLanguage={setLanguage} options={languageOptions} className="w-full" />
        </div>
      )}

      {!online && (
        <div className="shrink-0 bg-amber-500/15 text-amber-400 text-xs text-center py-1.5 px-4">
          Нет сети — показываю то, что сохранено на устройстве
        </div>
      )}

      <div className="flex-1 min-h-0 flex flex-col lg:flex-row">
        <main className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain">
          <Outlet />
        </main>

        <nav
          className="shrink-0 flex bg-neutral-900 border-t border-neutral-800 lg:order-first lg:flex-col lg:gap-1 lg:w-56 lg:p-3 lg:border-t-0 lg:border-r"
          style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        >
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={navLinkClass}>
              <span className="text-lg">{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}
