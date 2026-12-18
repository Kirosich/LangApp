import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useLanguage } from '../context/LanguageContext';
import WeeklyRecap from '../components/progress/WeeklyRecap';
import BacklogWidget from '../components/progress/BacklogWidget';
import VocabWidget from '../components/progress/VocabWidget';
import { BookIcon, TargetIcon, CheckIcon, CircleIcon, ChevronRightIcon, GlobeIcon } from '../components/icons';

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
  const card = 'rounded-[22px] border border-neutral-800 bg-neutral-900';

  // 2026-12-18 redesign: one main action on top ("Учить слова"), a
  // secondary one, today's goals and the placement test -- short labels,
  // line icons, no explanations on screen. The life-challenge invitation
  // left (Обучение → Real life has it); a challenge already in progress
  // still shows, as a reminder. Below the fold, the same data blocks as
  // before (vocabulary, backlog intake, time, weekly recap) -- they're not
  // on Прогресс yet, so they stay here for now. The stat tiles went: due
  // today now sits in the main button, and streaks aren't a goal.
  return (
    <div className="px-5 pt-7 pb-6 max-w-lg mx-auto flex flex-col gap-3.5 lg:max-w-2xl lg:p-6">
      <h1 className="text-3xl font-bold tracking-tight mb-1.5">Сегодня</h1>

      <PlacementBanner placement={placement} prominent />

      <Link
        to="/study"
        className="flex h-[72px] items-center justify-center gap-3 rounded-[20px] bg-[#5b5ff0] text-xl font-bold text-white transition hover:bg-[#6a6ef3] active:scale-[0.98] motion-reduce:transition-none"
      >
        <BookIcon size={26} strokeWidth={1.9} />
        Учить слова
        {stats?.due_today > 0 && <span className="text-base font-semibold text-white/70">· {stats.due_today}</span>}
      </Link>

      <Link
        to="/daily-challenge"
        className={`flex h-14 items-center justify-center gap-2.5 text-[17px] font-semibold transition hover:border-neutral-700 active:scale-[0.98] motion-reduce:transition-none ${card}`}
      >
        <TargetIcon size={22} className="text-orange-400" />
        Тренировка дня
      </Link>

      <TodayGoals quests={quests} className={`mt-1.5 ${card}`} />

      <PlacementBanner placement={placement} className={card} />

      <LifeChallengeInProgress challenges={lifeChallenges} className={card} />

      {error && <p className="text-sm text-red-400">{error}</p>}

      <div className="mt-4 flex flex-col gap-3.5">
        <Link to="/progress" className={`block p-4 transition-colors hover:border-neutral-700 ${card}`}>
          <h2 className="text-sm font-semibold text-neutral-400 mb-2">Словарь</h2>
          <VocabWidget vocab={vocab} compact />
        </Link>

        <div className={`p-4 ${card}`}>
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm font-semibold text-neutral-400">Склад</h2>
            <Link to="/settings" className="text-xs text-indigo-400 hover:text-indigo-300">
              Настройки
            </Link>
          </div>
          {backlogRow ? <BacklogWidget summary={[backlogRow]} onBoost={handleBoost} /> : <p className="text-sm text-neutral-500">Загрузка…</p>}
        </div>

        {stats && (
          <div className={`p-4 ${card}`}>
            <TimeCard stats={stats} language={language} />
          </div>
        )}

        <div className="empty:hidden">
          <WeeklyRecap recap={weeklyRecap} />
        </div>

        <Link to="/progress" className={`flex items-center justify-between p-4 transition-colors hover:border-neutral-700 ${card}`}>
          <span className="text-sm font-medium">Открыть прогресс</span>
          <ChevronRightIcon size={20} className="text-neutral-400" />
        </Link>
      </div>
    </div>
  );
}

// Today's quests as short goals with a bar each (2026-12-18). Weekly ones
// live on Прогресс, not here.
const GOAL_LABELS = { daily_cards: 'Карточки', daily_minutes: 'Минуты', daily_session: 'Занятие', daily_grammar: 'Грамматика' };

function TodayGoals({ quests, className }) {
  if (!quests) return null;
  return (
    <div className={`px-[18px] pt-[18px] pb-5 flex flex-col gap-[18px] ${className}`}>
      <div className="text-[15px] font-semibold text-neutral-400">Цели на сегодня</div>
      {quests.daily.map((q) => {
        const pct = q.goal > 0 ? Math.min(100, Math.round((q.progress / q.goal) * 100)) : 0;
        return (
          <div key={q.code} className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between text-base">
              <span className="flex items-center gap-2">
                {q.done ? <CheckIcon size={18} className="text-emerald-400" /> : <CircleIcon size={18} className="text-neutral-600" />}
                {GOAL_LABELS[q.code] || q.title}
              </span>
              <span className={`font-semibold ${q.done ? 'text-emerald-400' : 'text-neutral-400'}`}>
                {q.progress} / {q.goal}
              </span>
            </div>
            <div className="h-2 rounded bg-neutral-800">
              <div className={`h-2 rounded ${q.done ? 'bg-emerald-500' : 'bg-indigo-400'}`} style={{ width: `${pct}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

// Placement test nudge (2026-12-12). The backlog drip won't introduce
// anything above the lowest level the placement test hasn't cleared yet
// (server/backlog/introduce.js, placementLevelCeiling), so this says so.
// A brand-new user (nothing tested) gets the prominent version above
// "Учить слова" -- that's how the app works out their level by itself.
function PlacementBanner({ placement, prominent = false, className = '' }) {
  const pendingLevel = placement?.levels.find((l) => l.pending > 0);
  if (!pendingLevel) return null;
  const nothingTested = placement.levels.every((l) => l.tested === 0);
  // Rendered twice on the page: the prominent slot (above "Учить слова")
  // shows only for a brand-new user, the compact one for everybody else.
  if (prominent !== nothingTested) return null;

  if (nothingTested) {
    return (
      <Link to="/placement" className="block rounded-[22px] border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/15 p-4 transition-colors">
        <div className="font-semibold">Начни с теста словаря</div>
        <div className="text-sm text-neutral-400 mt-1">
          Свайп вправо — знаю, влево — нет. По ответам приложение подберёт твой уровень. Пачка из 50 слов — пара минут.
        </div>
      </Link>
    );
  }

  const pct = Math.round((pendingLevel.tested / pendingLevel.total) * 100);
  return (
    <Link
      to="/placement"
      title={`Пока тест не пройден, новые слова выше ${pendingLevel.level} в учёбу не приходят`}
      className={`flex items-center gap-3.5 px-[18px] py-4 transition hover:border-neutral-700 active:scale-[0.98] motion-reduce:transition-none ${className}`}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-2.5">
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-semibold">Тест {pendingLevel.level}</span>
          <span className="text-sm text-neutral-400">
            осталось {pendingLevel.pending} из {pendingLevel.total}
          </span>
        </div>
        <div className="h-2 rounded bg-neutral-800">
          <div className="h-2 rounded bg-[#8b93ff]" style={{ width: `${pct}%` }} />
        </div>
      </div>
      <ChevronRightIcon size={20} className="shrink-0 text-neutral-400" />
    </Link>
  );
}

// A real-life challenge in progress, as a reminder (picking a new one is
// Обучение → Real life).
function LifeChallengeInProgress({ challenges, className }) {
  const started = (challenges || []).filter((c) => c.started_at);
  return started.map((c) => (
    <Link
      key={c.slug}
      to={`/challenges/${c.slug}`}
      className={`flex items-center gap-3.5 px-[18px] py-4 transition hover:border-neutral-700 ${className}`}
    >
      <GlobeIcon size={22} className="shrink-0 text-sky-400" />
      <div className="min-w-0 flex-1">
        <div className="font-semibold truncate">{c.title}</div>
        {c.prep.length > 0 && (
          <div className="text-sm text-neutral-400">
            Подготовка {c.prep_done} / {c.prep.length}
          </div>
        )}
      </div>
      <ChevronRightIcon size={20} className="shrink-0 text-neutral-400" />
    </Link>
  ));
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
    <div className={`rounded-xl border ${compact ? 'p-3' : 'p-4'} ${accent ? 'border-indigo-500/40 bg-indigo-500/10' : 'border-neutral-800 bg-neutral-900'}`}>
      <div className={`font-semibold ${compact ? 'text-base leading-tight whitespace-nowrap' : 'text-2xl'}`}>{value}</div>
      <div className="text-xs text-neutral-400 mt-1">{label}</div>
    </div>
  );
}
