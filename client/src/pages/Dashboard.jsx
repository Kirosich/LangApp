import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useLanguage } from '../context/LanguageContext';
import WeeklyRecap from '../components/progress/WeeklyRecap';
import BacklogWidget from '../components/progress/BacklogWidget';
import QuestsWidget from '../components/progress/QuestsWidget';
import VocabWidget from '../components/progress/VocabWidget';
import Breadcrumbs from '../components/Breadcrumbs';
import Button from '../components/ui/Button';

function formatMinutes(totalMinutes) {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes} мин`;
  return `${hours} ч ${minutes} мин`;
}

// IA redesign (2026-09-28): Dashboard used to also render 9 analytics
// widgets (heatmap, cumulative chart, topics donut, badges, records,
// milestones, both accuracy charts, problem cards) plus the per-theme
// breakdown -- moved out to pages/Progress.jsx (see the
// langapp-ia-redesign-2026-09 memory note for why). This page is meant
// to stay a genuine "what do I do right now" screen: today's action,
// today's quests, compact stats, quick actions, backlog, time -- not a
// shorter version of the same wall of widgets.
// Dashboard hero used to be "🎯 Тренировка дня" (leech+due mix via
// api.getWorkout, see server/routes/cards.js) -- replaced 2026-09-28 by
// a plain, direct "Учить слова" entry into the normal SRS cycle. The
// leech-focused reinforcement that button used to give now lives in its
// own dedicated place ("Добивка слов", Обучение → Словарный запас) with
// real sub-SRS logic instead of a one-shot card list. A NEW "Тренировка
// дня" -- a mixed 20-question challenge across several already-learned
// exercise types -- is planned separately (not built yet; see the
// langapp-ia-redesign-2026-09 memory note).
export default function Dashboard() {
  const { language } = useLanguage();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  const [weeklyRecap, setWeeklyRecap] = useState(null);
  const [backlogSummary, setBacklogSummary] = useState(null);
  const [quests, setQuests] = useState(null);
  const [vocab, setVocab] = useState(null);
  const [lifeChallenges, setLifeChallenges] = useState(null);
  const [placement, setPlacement] = useState(null);

  function loadBacklogSummary() {
    api.getBacklogSummary().then(setBacklogSummary).catch(() => {});
  }

  async function handleBoost(lang, count) {
    await api.boostBacklog(lang, count);
    loadBacklogSummary();
  }

  // Everything here is scoped to the one active language -- no more
  // "Все" tab, no more blended numbers to unblend on this page.
  useEffect(() => {
    api.getStats({ language }).then(setStats).catch((e) => setError(e.message));
    api.getQuests(language).then(setQuests).catch(() => {});
    api.getVocab(language).then(setVocab).catch(() => {});
    api.getLifeChallenges(language).then((r) => setLifeChallenges(r.challenges)).catch(() => {});
    api.getPlacementSummary(language).then(setPlacement).catch(() => {});
  }, [language]);

  useEffect(() => {
    api.getWeeklyRecap().then(setWeeklyRecap).catch(() => {});
    loadBacklogSummary();
  }, []);

  const backlogRow = backlogSummary?.find((r) => r.language === language) ?? null;

  // Phone: one column, same order as always. Desktop (lg+): a main
  // column (workout, stats, actions, backlog/time) plus a side column
  // (recap, quests).
  const panel = 'lg:rounded-xl lg:border lg:border-neutral-800 lg:bg-neutral-900/50 lg:p-4';

  return (
    <div className="p-4 max-w-lg mx-auto flex flex-col gap-6 lg:max-w-4xl lg:p-6 lg:grid lg:grid-cols-3 lg:items-start">
      <div className="lg:col-span-3">
        <Breadcrumbs items={[{ label: 'Дашборд' }]} />
      </div>
      <div className="contents lg:flex lg:flex-col lg:gap-6 lg:col-span-2">
        <PlacementBanner placement={placement} />

        <Button
          to="/study"
          className="order-1 w-full py-4 lg:py-6 lg:text-lg font-semibold text-center bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500"
        >
          📚 Учить слова
        </Button>

        <Button to="/daily-challenge" variant="secondary" className="order-1 w-full py-3 font-medium text-center">
          🎯 Тренировка дня
        </Button>

        <LifeChallengeTile challenges={lifeChallenges} />

        <Link to="/progress" className="order-4 block rounded-xl border border-neutral-800 bg-neutral-900 hover:bg-neutral-800 p-4 transition-colors">
          <h2 className="text-sm text-neutral-400 mb-2">Словарь</h2>
          <VocabWidget vocab={vocab} compact />
        </Link>

        <div className="order-4 grid grid-cols-2 lg:grid-cols-4 gap-3">
          <StatCard label="К повторению сегодня" value={stats?.due_today ?? '—'} accent />
          <StatCard label="Streak" value={stats ? `${stats.streak_days} 🔥` : '—'} />
          <StatCard label="Всего карточек" value={stats?.total_cards ?? '—'} />
          <StatCard label="Тем" value={stats?.by_theme?.length ?? '—'} />
        </div>

        {error && <p className="order-4 text-sm text-red-400">{error}</p>}

        <div className={`order-6 ${panel}`}>
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm text-neutral-400">Склад</h2>
            <Link to="/settings" className="text-xs text-indigo-400 hover:text-indigo-300">
              Настройки
            </Link>
          </div>
          {backlogRow ? <BacklogWidget summary={[backlogRow]} onBoost={handleBoost} /> : <p className="text-sm text-neutral-500">Загрузка…</p>}
        </div>

        {stats && (
          <div className={`order-7 ${panel}`}>
            <TimeCard stats={stats} language={language} />
          </div>
        )}

        <Link
          to="/progress"
          className="order-8 flex items-center justify-between rounded-xl border border-neutral-800 bg-neutral-900 hover:bg-neutral-800 p-4 transition-colors"
        >
          <span className="text-sm font-medium">Открыть прогресс</span>
          <span className="text-neutral-500">→</span>
        </Link>
      </div>

      <div className="contents lg:flex lg:flex-col lg:gap-6">
        <div className="order-2 empty:hidden">
          <WeeklyRecap recap={weeklyRecap} />
        </div>

        <div className={`order-3 ${panel}`}>
          <h2 className="text-sm text-neutral-400 mb-2">Квесты</h2>
          <QuestsWidget quests={quests} compact />
        </div>
      </div>
    </div>
  );
}

// Placement test nudge (2026-12-12). The backlog drip won't introduce
// anything above the lowest level the placement test hasn't cleared yet
// (server/backlog/introduce.js, placementLevelCeiling), so this says so.
// A brand-new user (nothing tested) gets the prominent version above
// "Учить слова" -- that's how the app works out their level by itself.
function PlacementBanner({ placement }) {
  const pendingLevel = placement?.levels.find((l) => l.pending > 0);
  if (!pendingLevel) return null;
  const nothingTested = placement.levels.every((l) => l.tested === 0);

  if (nothingTested) {
    return (
      <Link to="/placement" className="order-1 block rounded-xl border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/15 p-4 transition-colors">
        <div className="font-medium">🧱 Начни с теста базового словаря</div>
        <div className="text-sm text-neutral-400 mt-1">
          Свайпай: знаешь слово — вправо, нет — влево. По ответам приложение само поймёт твой уровень и будет давать нужные слова. Пачка
          из 50 слов — пара минут.
        </div>
        <div className="text-sm text-amber-300 mt-2">Начать тест →</div>
      </Link>
    );
  }

  return (
    <Link
      to="/placement"
      className="order-1 flex items-center justify-between gap-3 rounded-xl border border-neutral-800 bg-neutral-900 hover:bg-neutral-800 p-4 transition-colors"
    >
      <div className="min-w-0">
        <div className="text-sm font-medium">
          🧱 Тест {pendingLevel.level}: осталось {pendingLevel.pending} из {pendingLevel.total}
        </div>
        <div className="text-xs text-neutral-500 mt-0.5">Пока он не пройден, новые слова выше {pendingLevel.level} в учёбу не приходят</div>
      </div>
      <span className="text-neutral-500">→</span>
    </Link>
  );
}

// Real-life challenges: the one(s) in progress, or an invitation to pick
// one. Hidden for a language that has no challenges yet.
function LifeChallengeTile({ challenges }) {
  if (!challenges || challenges.length === 0) return null;
  const started = challenges.filter((c) => c.started_at);
  const base = 'order-1 flex items-center justify-between gap-3 rounded-xl border p-4 transition-colors';

  if (started.length === 0) {
    return (
      <Link to="/challenges" className={`${base} border-neutral-800 bg-neutral-900 hover:bg-neutral-800`}>
        <div className="min-w-0">
          <div className="text-sm font-medium">🌍 Задания из жизни</div>
          <div className="text-xs text-neutral-500 mt-0.5">Выбери, что сделать на английском по-настоящему</div>
        </div>
        <span className="text-neutral-500">→</span>
      </Link>
    );
  }

  return (
    <div className="order-1 space-y-2">
      {started.map((c) => (
        <Link key={c.slug} to={`/challenges/${c.slug}`} className={`${base} border-indigo-500/40 bg-indigo-500/10 hover:bg-indigo-500/15`}>
          <div className="min-w-0">
            <div className="text-xs text-indigo-300">🌍 Задание в работе</div>
            <div className="text-sm font-medium mt-0.5">{c.title}</div>
            {c.prep.length > 0 && (
              <div className="text-xs text-neutral-500 mt-0.5">
                Подготовка {c.prep_done}/{c.prep.length}
              </div>
            )}
          </div>
          <span className="text-neutral-500">→</span>
        </Link>
      ))}
    </div>
  );
}

function TimeCard({ stats, language }) {
  const minutes = stats.minutes_by_language[language];
  return (
    <div>
      <h2 className="text-sm text-neutral-400 mb-2">Время</h2>
      <div className="grid grid-cols-3 gap-3">
        <StatCard label="Сегодня" value={formatMinutes(minutes.today)} compact />
        <StatCard label="За неделю" value={formatMinutes(minutes.this_week)} compact />
        <StatCard label="Всего" value={formatMinutes(minutes.all_time)} compact />
      </div>
    </div>
  );
}

function StatCard({ label, value, accent, compact }) {
  return (
    <div className={`rounded-xl p-4 border ${accent ? 'border-indigo-500/40 bg-indigo-500/10' : 'border-neutral-800 bg-neutral-900'}`}>
      <div className={`text-2xl font-semibold ${compact ? 'lg:text-base lg:leading-tight' : ''}`}>{value}</div>
      <div className="text-xs text-neutral-400 mt-1">{label}</div>
    </div>
  );
}
