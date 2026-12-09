import { createContext, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext(null);
export const THEME_STORAGE_KEY = 'langapp_theme';

// Dark stays the default (the app was dark-only until this was added).
// The actual palette swap lives in index.css: light mode just overrides
// Tailwind's color variables under html[data-theme="light"], so the
// existing neutral-* / accent classes don't need a dark: variant each.
// index.html sets data-theme before first paint to avoid a dark flash.
export function ThemeProvider({ children }) {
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

  function toggleTheme() {
    setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  }

  return <ThemeContext.Provider value={{ theme, toggleTheme }}>{children}</ThemeContext.Provider>;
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
  return CHART_COLORS[useTheme().theme];
}
