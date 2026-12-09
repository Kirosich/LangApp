import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../api/client';
import { useAuth } from './AuthContext';

const LanguageContext = createContext(null);
const STORAGE_KEY = 'langapp_language';
const ENABLED_STORAGE_KEY = 'langapp_enabled_languages';
const ALL_LANGUAGES = ['kz', 'en'];

function readStoredEnabled() {
  try {
    const parsed = JSON.parse(localStorage.getItem(ENABLED_STORAGE_KEY));
    const valid = Array.isArray(parsed) ? parsed.filter((l) => ALL_LANGUAGES.includes(l)) : [];
    return valid.length > 0 ? valid : ALL_LANGUAGES;
  } catch {
    return ALL_LANGUAGES;
  }
}

// One global active language for the whole app -- no more "Все"/mixed
// view anywhere, and no more per-page language toggles. Every screen
// reads this instead of its own local state or a ?language= URL param,
// so switching it at the top actually changes everything at once.
//
// enabledLanguages comes from intro_settings.enabled (Settings page): a
// switched-off language disappears from the selector, and if it was the
// active one the app moves to the first language still enabled. Cached in
// localStorage so a reload doesn't briefly open the disabled language.
export function LanguageProvider({ children }) {
  const { authed } = useAuth();
  const [enabledLanguages, setEnabledLanguages] = useState(readStoredEnabled);
  const [language, setLanguage] = useState(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    const enabled = readStoredEnabled();
    return enabled.includes(stored) ? stored : enabled[0];
  });

  const reloadLanguages = useCallback(() => {
    return api
      .getBacklogSettings()
      .then((rows) => {
        const enabled = ALL_LANGUAGES.filter((l) => rows.find((r) => r.language === l)?.enabled !== false);
        if (enabled.length === 0) return;
        setEnabledLanguages(enabled);
        localStorage.setItem(ENABLED_STORAGE_KEY, JSON.stringify(enabled));
      })
      .catch(() => {}); // offline / logged out -- keep the cached list
  }, []);

  useEffect(() => {
    if (authed) reloadLanguages();
  }, [authed, reloadLanguages]);

  useEffect(() => {
    if (!enabledLanguages.includes(language)) setLanguage(enabledLanguages[0]);
  }, [enabledLanguages, language]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, language);
  }, [language]);

  return (
    <LanguageContext.Provider value={{ language, setLanguage, enabledLanguages, reloadLanguages }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
