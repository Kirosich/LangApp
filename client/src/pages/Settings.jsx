import { useEffect, useState } from 'react';
import { api } from '../api/client';
import BacklogWidget from '../components/progress/BacklogWidget';
import { useLanguage } from '../context/LanguageContext';

const LANGUAGE_LABEL = { kz: 'Казахский', en: 'English' };

export default function Settings() {
  const { reloadLanguages } = useLanguage();
  const [settings, setSettings] = useState(null);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');

  const [backlogSummary, setBacklogSummary] = useState(null);

  function load() {
    api.getBacklogSettings().then(setSettings).catch((e) => setError(e.message));
    api.getBacklogSummary().then(setBacklogSummary).catch(() => {});
  }

  async function handleBoost(lang, count) {
    await api.boostBacklog(lang, count);
    api.getBacklogSummary().then(setBacklogSummary).catch(() => {});
  }

  useEffect(load, []);

  async function save(language, value) {
    const newCardsPerDay = Math.max(0, parseInt(value, 10) || 0);
    setSaved('');
    try {
      await api.updateBacklogSettings(language, newCardsPerDay);
      setSaved(language);
      setTimeout(() => setSaved(''), 1500);
    } catch (e) {
      setError(e.message);
    }
  }

  async function toggleEnabled(language, enabled) {
    try {
      await api.setLanguageEnabled(language, enabled);
      load();
      reloadLanguages();
    } catch (e) {
      setError(e.message);
    }
  }

  if (error) return <div className="p-4 text-red-400">{error}</div>;
  if (!settings) return <div className="p-4 text-neutral-400">Загрузка…</div>;

  const enabledCount = settings.filter((row) => row.enabled).length;

  return (
    <div className="px-5 pt-7 pb-6 max-w-lg mx-auto space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">Настройки</h1>

      <div className="space-y-3">
        <h2 className="text-sm text-neutral-400">Языки</h2>
        <p className="text-xs text-neutral-500">
          Отключённый язык скрыт из приложения и не получает новых карточек со склада. Карточки и прогресс сохраняются —
          при включении всё вернётся как было.
        </p>
        {settings.map((row) => {
          const isLastEnabled = row.enabled && enabledCount === 1;
          return (
            <label
              key={row.language}
              className="flex items-center justify-between rounded-xl border border-neutral-800 bg-neutral-900 p-3"
            >
              <span className="text-sm">{LANGUAGE_LABEL[row.language]}</span>
              <input
                type="checkbox"
                checked={row.enabled}
                disabled={isLastEnabled}
                onChange={(e) => toggleEnabled(row.language, e.target.checked)}
                className="h-5 w-5 accent-indigo-500"
              />
            </label>
          );
        })}
      </div>

      <div className="space-y-3">
        {/* 2026-12-18 redesign: the backlog ("Склад") moved here from Дашборд
            -- how many new words come in per day and how many are waiting
            are the same setting seen from two sides. */}
        <h2 className="text-sm text-neutral-400">Новые слова</h2>
        {backlogSummary && (
          <BacklogWidget
            summary={backlogSummary.filter((r) => settings.some((row) => row.enabled && row.language === r.language))}
            onBoost={handleBoost}
          />
        )}
        {settings
          .filter((row) => row.enabled)
          .map((row) => (
            <div key={row.language} className="flex items-center justify-between rounded-xl border border-neutral-800 bg-neutral-900 p-3">
              <span className="text-sm">В день{enabledCount > 1 ? ` · ${LANGUAGE_LABEL[row.language]}` : ''}</span>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  defaultValue={row.new_cards_per_day}
                  onBlur={(e) => save(row.language, e.target.value)}
                  className="w-20 rounded-lg bg-neutral-950 border border-neutral-800 px-2 py-1 text-sm text-right"
                />
                {saved === row.language && <span className="text-xs text-emerald-400">сохранено</span>}
              </div>
            </div>
          ))}
      </div>
    </div>
  );
}
