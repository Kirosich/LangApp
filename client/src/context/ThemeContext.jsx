import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useAuth } from './AuthContext';
import { api } from '../api/client';

const ThemeContext = createContext(null);
export const THEME_STORAGE_KEY = 'langapp_theme';
export const ACCENT_PALETTES = {
  indigo: {label:'Индиго',swatch:'#6366f1',dark:'#818cf8',light:'#4f46e5',primary:'#4f46e5'},
  rose: {label:'Розовый',swatch:'#ec4899',dark:'#f472b6',light:'#be185d',primary:'#be185d'},
  ocean: {label:'Океан',swatch:'#3b82f6',dark:'#60a5fa',light:'#1d4ed8',primary:'#1d4ed8'},
  mint: {label:'Мята',swatch:'#14b8a6',dark:'#5eead4',light:'#0f766e',primary:'#0f766e'},
  amber: {label:'Янтарный',swatch:'#f59e0b',dark:'#fbbf24',light:'#b45309',primary:'#b45309'},
};
const validAccent=value=>Object.hasOwn(ACCENT_PALETTES,value)?value:'indigo';

// Dark stays the default (the app was dark-only until this was added).
// The actual palette swap lives in index.css: light mode just overrides
// Tailwind's color variables under html[data-theme="light"], so the
// existing neutral-* / accent classes don't need a dark: variant each.
// index.html sets data-theme before first paint to avoid a dark flash.
export function ThemeProvider({ children }) {
  const {authed,authRevision}=useAuth();
  const [accentState,setAccentState]=useState({value:'indigo',revision:-1});
  const [accentBusy,setAccentBusy]=useState(false);
  const [accentError,setAccentError]=useState('');
  const generation=useRef(0);
  const accent=authed&&accentState.revision===authRevision?accentState.value:'indigo';
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // storage blocked -- theme still applies for this visit
    }
  }, [theme]);

  // Account-scoped accent: never read/write an origin-wide accent cache.
  // Ignore stale requests when a different account logs in during a fetch.
  useEffect(()=>{
    const request=++generation.current;
    setAccentError('');
    if(!authed){setAccentBusy(false);return;}
    setAccentBusy(true);
    api.getAppearance().then(result=>{
      if(generation.current===request)setAccentState({value:validAccent(result?.accent),revision:authRevision});
    }).catch(()=>{
      if(generation.current===request)setAccentError('Не удалось загрузить оформление');
    }).finally(()=>{if(generation.current===request)setAccentBusy(false);});
    return()=>{generation.current++;};
  },[authed,authRevision]);
  useEffect(()=>{
    document.documentElement.dataset.accent=accent;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content',ACCENT_PALETTES[accent].primary);
  },[accent]);
  async function changeAccent(next){
    if(!authed||accentBusy||!Object.hasOwn(ACCENT_PALETTES,next)||next===accent)return;
    const request=++generation.current;
    const previous=accent;
    setAccentState({value:next,revision:authRevision});setAccentBusy(true);setAccentError('');
    try{
      const result=await api.setAppearance(next);
      if(generation.current===request)setAccentState({value:validAccent(result?.accent),revision:authRevision});
    }catch{
      if(generation.current===request){setAccentState({value:previous,revision:authRevision});setAccentError('Не удалось сохранить оформление');}
    }finally{if(generation.current===request)setAccentBusy(false);}
  }
  function toggleTheme() {
    setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  }

  return <ThemeContext.Provider value={{ theme, toggleTheme, accent, changeAccent, accentBusy, accentError }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}

// Recharts takes plain color strings, not Tailwind classes, so the
// charts pick from this per-theme palette instead of hardcoded hex.
export const CHART_COLORS = {
  dark: {
    grid: '#27272a',
    axis: '#3f3f46',
    tick: '#737373',
    tooltipBg: '#171717',
    tooltipBorder: '#3f3f46',
    tooltipText: '#e5e5e5',
    accent: '#818cf8',
    track: '#27272a'
  },
  light: {
    grid: '#e5e5e5',
    axis: '#d4d4d4',
    tick: '#737373',
    tooltipBg: '#ffffff',
    tooltipBorder: '#d4d4d4',
    tooltipText: '#262626',
    accent: '#6366f1',
    track: '#e5e5e5'
  }
};

export function useChartColors() {
  const {theme,accent}=useTheme();
  const rose = accent==='rose' ? (theme==='light'
    ? {grid:'#efb8d5',axis:'#d89bbd',tick:'#783456',tooltipBg:'#fff2f8',tooltipBorder:'#efb8d5',tooltipText:'#351225',track:'#efb8d5'}
    : {grid:'#5b2949',axis:'#7b3f64',tick:'#deb0cb',tooltipBg:'#36182f',tooltipBorder:'#693657',tooltipText:'#fff0f8',track:'#5b2949'}) : {};
  return {...CHART_COLORS[theme],...rose,accent:ACCENT_PALETTES[accent][theme]};
}
