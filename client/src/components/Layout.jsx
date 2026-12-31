import { useEffect, useRef } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import {surfaceFor,trackProduct} from '../utils/productAnalytics';
import LiveNotifications from './LiveNotifications';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { CalendarIcon, CapIcon, UsersIcon, GearIcon, SunIcon, MoonIcon } from './icons';

const LANGUAGE_OPTIONS = [
  { value: 'kz', label: 'Казахский' },
  { value: 'en', label: 'English' }
];

// Three frequent destinations. Preferences live in the header, dictionary in Today.
const NAV_ITEMS = [
  { to: '/', label: 'Сегодня', Icon: CalendarIcon },
  { to: '/learn', label: 'Практика', Icon: CapIcon },
  { to: '/friends', label: 'Друзья', Icon: UsersIcon }
];

function activeTab(path, search) {
  if (path === '/browse' || path === '/known' || path.startsWith('/cards/') || path === '/learn/vocabulary') return '/';
  if (path === '/friends' || path.startsWith('/friends/') || path.startsWith('/duel/') || path.startsWith('/room/')) return '/friends';
  if (path === '/settings') return '/settings';
  if (path === '/' || path === '/flow' || path === '/progress' || path === '/daily-challenge' || (path === '/study' && new URLSearchParams(search).get('flow') === '1')) return '/';
  return '/learn';
}

// Phone: bottom tab bar. Desktop (lg+): the same links as a left sidebar.
function navLinkClass({ isActive }) {
  return `flex flex-col items-center justify-center gap-1 flex-1 min-w-0 min-h-[52px] py-2 text-xs transition-colors lg:flex-none lg:flex-row lg:justify-start lg:gap-3 lg:rounded-lg lg:px-3 lg:py-2.5 lg:text-sm ${
    isActive ? 'text-indigo-400 lg:bg-indigo-500/10' : 'text-neutral-400 hover:text-neutral-200 lg:hover:bg-neutral-800/60'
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
  const location=useLocation();
  const viewed=useRef(null);
  useEffect(()=>{
    if(location.pathname==='/learn/vocabulary')return;
    const key=location.key+':'+language;
    if(viewed.current===key)return;
    viewed.current=key;
    trackProduct('view',language,{surface:surfaceFor(location.pathname,location.search)});
  },[location.key,location.pathname,location.search,language]);
  // Languages switched off in Settings are hidden; with only one left
  // there's nothing to choose, so the selector isn't shown at all.
  const languageOptions = LANGUAGE_OPTIONS.filter((opt) => enabledLanguages.includes(opt.value));
  const showLanguageSelect = languageOptions.length > 1;

  return (
    <div className="langapp-shell h-dvh flex flex-col bg-neutral-950 text-neutral-100 overflow-hidden">
      <header className="langapp-header shrink-0 flex items-center justify-between px-4 py-3 border-b border-neutral-800 bg-neutral-950/95 backdrop-blur z-10">
        <span className="text-lg font-bold tracking-tight">Langapp</span>
        <div className="flex items-center gap-1.5 sm:gap-3">
          <Link
            to="/settings"
            aria-label="Настройки"
            title="Настройки"
            aria-current={location.pathname === '/settings' ? 'page' : undefined}
            className={`flex h-9 w-10 shrink-0 items-center justify-center rounded-[10px] border border-neutral-800 hover:bg-neutral-800 ${location.pathname === '/settings' ? 'text-indigo-400 bg-indigo-500/10' : 'text-neutral-300'}`}
          >
            <GearIcon size={20} />
          </Link>
          <LiveNotifications />
          {showLanguageSelect && (
            <LanguageSelect language={language} setLanguage={setLanguage} options={languageOptions} className="hidden lg:block w-44" />
          )}
          <button
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
            title={theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
            className="flex h-9 w-11 items-center justify-center rounded-[10px] border border-neutral-800 text-amber-400 hover:bg-neutral-800"
          >
            {theme === 'dark' ? <SunIcon size={18} /> : <MoonIcon size={18} />}
          </button>
          <button onClick={logout} className="py-2 text-sm text-neutral-400 hover:text-neutral-200">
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
        <main className="langapp-main flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain">
          <Outlet />
        </main>

        <nav
          className="langapp-nav shrink-0 flex bg-neutral-900 border-t border-neutral-800 lg:order-first lg:flex-col lg:gap-1 lg:w-56 lg:p-3 lg:border-t-0 lg:border-r"
          style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        >
          {NAV_ITEMS.map((item) => (
            <Link key={item.to} to={item.to} aria-current={activeTab(location.pathname, location.search) === item.to ? 'page' : undefined} className={navLinkClass({ isActive: activeTab(location.pathname, location.search) === item.to })}>
              <item.Icon size={24} />
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}
