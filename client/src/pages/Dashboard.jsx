import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useLanguage } from '../context/LanguageContext';
import WeeklyRecap from '../components/progress/WeeklyRecap';
import VocabWidget from '../components/progress/VocabWidget';
import { BookIcon, TargetIcon, CheckIcon, CircleIcon, ChevronRightIcon } from '../components/icons';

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
  return <DashboardBody key={language} language={language} />;
}

// The previous language must not remain on screen or receive delayed updates.
function DashboardBody({ language }) {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  const [weeklyRecap, setWeeklyRecap] = useState(null);
  const [quests, setQuests] = useState(null);
  const [vocab, setVocab] = useState(null);
  const [placement, setPlacement] = useState(null);
  const [goal, setGoal] = useState(undefined);

  // Everything here is scoped to the one active language -- no more
  // "Все" tab, no more blended numbers to unblend on this page.
  useEffect(() => {
    api.getStats({ language }).then(setStats).catch((e) => setError(e.message));
    api.getQuests(language).then(setQuests).catch(() => {});
    api.getVocab(language).then(setVocab).catch(() => {});
    api.getPlacementSummary(language).then(setPlacement).catch(() => {});
    api.getGoal(language).then((r) => setGoal(r.goal)).catch(() => {});
  }, [language]);

  useEffect(() => {
    api.getWeeklyRecap().then(setWeeklyRecap).catch(() => {});
  }, []);

  const card = 'rounded-[22px] border border-neutral-800 bg-neutral-900';

  // 2026-12-18 redesign: one main action on top ("Учить слова"), a
  // secondary one, today's goals and the placement test -- short labels,
  // line icons, no explanations on screen. The life-challenge invitation
  // left (Обучение → Real life has it; both hidden since 2026-12-29). Below the fold, the same data blocks as
  // before (vocabulary, weekly recap; time moved to Прогресс, the backlog to Настройки) -- they're not
  // on Прогресс yet, so they stay here for now. The stat tiles went: due
  // today now sits in the main button, and streaks aren't a goal.
  return (
    <div className="px-5 pt-7 pb-6 max-w-lg mx-auto flex flex-col gap-3.5 lg:max-w-2xl lg:p-6">
      <h1 className="text-3xl font-bold tracking-tight mb-1.5">Сегодня</h1>

      <PlacementBanner placement={placement} prominent />

      <Link
        to="/study?flow=1&from=home"
        className="flex h-[72px] items-center justify-center gap-3 rounded-[20px] bg-[#5b5ff0] text-xl font-bold text-white transition hover:bg-[#6a6ef3] active:scale-[0.98] motion-reduce:transition-none"
      >
        <BookIcon size={26} strokeWidth={1.9} />
        Учить слова
        {stats?.due_today > 0 && <span className="text-base font-semibold text-white/70">· {stats.due_today}</span>}
      </Link>

      <Link to="/flow?start=choice" className={`flex items-center justify-between gap-3 px-[18px] py-3.5 hover:border-neutral-700 transition-colors ${card}`}>
        <span className="font-medium">Квиз · выбор варианта</span>
        <span className="flex items-center gap-1 text-sm text-neutral-400">5 слов <ChevronRightIcon size={18}/></span>
      </Link>

      <TodayGoals quests={quests} className={card} />

      <GoalLine goal={goal} className={card} />

      <PlacementBanner placement={placement} className={card} />

      {error && <p className="text-sm text-red-400">{error}</p>}

      <details className={`group ${card} px-[18px] py-3.5`}>
        <summary className="flex cursor-pointer list-none justify-between items-center text-sm font-medium">
          Другие упражнения <ChevronRightIcon size={18} className="text-neutral-400 group-open:rotate-90 transition-transform"/>
        </summary>
        <div className="flex flex-col gap-1 mt-3">
          <Link to="/quiz" className="flex items-center justify-between py-2 text-sm text-neutral-300">Настройки квиза <ChevronRightIcon size={16}/></Link>
          <Link to="/daily-challenge" className="flex items-center justify-between py-2 text-sm text-neutral-300">Тренировка дня <ChevronRightIcon size={16}/></Link>
          <Link to="/learn" className="flex items-center justify-between py-2 text-sm text-neutral-300">Вся практика <ChevronRightIcon size={16}/></Link>
        </div>
      </details>

      <div className="mt-2 flex flex-col gap-3.5">
        <section className={`p-4 ${card}`} aria-labelledby="vocab-heading">
          <div className="flex items-center justify-between gap-2 mb-2">
            <h2 id="vocab-heading" className="text-sm font-semibold text-neutral-400">Словарный запас</h2>
            <Link to="/browse" className="flex items-center gap-1 text-sm font-medium text-indigo-400 hover:text-indigo-300 min-h-11 -my-2 shrink-0">
              Все слова <ChevronRightIcon size={16} />
            </Link>
          </div>
          <Link to="/progress" aria-label="Прогресс словарного запаса" className="block rounded-lg transition-colors hover:bg-neutral-800/40">
            <VocabWidget vocab={vocab} compact />
          </Link>
        </section>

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
const GOAL_LABELS = {
  daily_cards: 'Задания',
  daily_minutes: 'Минуты',
  daily_session: 'Занятие',
  daily_grammar: 'Грамматика',
  daily_reading: 'Чтение',
  daily_dialogue: 'Диалог',
  daily_writing: 'Письмо'
};
// Where to go to complete a goal; a row that's not done yet is a link.
const GOAL_LINKS = {
  daily_cards: '/study?flow=1&from=quest',
  daily_minutes: '/study?flow=1&from=quest',
  daily_session: '/study?flow=1&from=quest',
  daily_grammar: '/theory',
  daily_reading: '/theory?tab=reading',
  daily_dialogue: '/theory?tab=dialogues',
  daily_writing: '/writing'
};

function TodayGoals({ quests, className }) {
  if (!quests) return null;
  return (
    <div className={`px-[18px] pt-[18px] pb-5 flex flex-col gap-[18px] ${className}`}>
      <div className="flex items-center justify-between gap-3">
        <div className="text-[15px] font-semibold">Сегодняшние цели</div>
        <span className="text-sm tabular-nums text-neutral-400">{quests.daily.filter(q=>q.done).length} / {quests.daily.length}</span>
      </div>
      {quests.daily.map((q) => {
        const pct = q.goal > 0 ? Math.min(100, Math.round((q.progress / q.goal) * 100)) : 0;
        const link = !q.done && GOAL_LINKS[q.code];
        const Row = link ? Link : 'div';
        return (
          <Row key={q.code} {...(link ? { to: link } : {})} className={`flex flex-col gap-2.5 ${link ? 'rounded-lg -m-1 p-1 hover:bg-neutral-800/50' : ''}`}>
            <div className="flex items-center justify-between text-base">
              <span className="flex items-center gap-2">
                {q.done ? <CheckIcon size={18} className="text-emerald-400" /> : <CircleIcon size={18} className="text-neutral-600" />}
                {GOAL_LABELS[q.code] || q.title}
                {link && <ChevronRightIcon size={16} className="text-neutral-500" />}
              </span>
              <span className={`font-semibold ${q.done ? 'text-emerald-400' : 'text-neutral-400'}`}>
                {q.progress} / {q.goal}
              </span>
            </div>
            <div className="h-2 rounded bg-neutral-800">
              <div className={`h-2 rounded ${q.done ? 'bg-emerald-500' : 'bg-indigo-400'}`} style={{ width: `${pct}%` }} />
            </div>
          </Row>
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
  const pendingLevel = placement?.levels?.find((l) => l.pending > 0);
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

// The vocabulary goal in one line (set and detailed on Прогресс, where the
// swipe card has a «Цель» page); without one, a quiet invitation.
function GoalLine({ goal, className }) {
  if (goal === undefined) return null;
  if (!goal) {
    return (
      <Link to="/progress" className={`flex items-center gap-3 px-[18px] py-3.5 text-sm text-neutral-400 transition hover:border-neutral-700 ${className}`}>
        <TargetIcon size={20} className="shrink-0 text-indigo-400" />
        <span className="flex-1">Поставить цель: сколько слов и к какому дню</span>
        <ChevronRightIcon size={18} className="shrink-0" />
      </Link>
    );
  }
  const deadline = new Date(`${goal.deadline}T00:00:00Z`).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const pct = Math.min(100, Math.round(((goal.known - goal.start_known) / Math.max(1, goal.target - goal.start_known)) * 100));
  return (
    <Link to="/progress" className={`block px-[18px] py-4 transition hover:border-neutral-700 ${className}`}>
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-semibold">
          🎯 {goal.target} слов к {deadline}
        </span>
        <span className={`text-sm whitespace-nowrap ${goal.done || goal.on_track ? 'text-emerald-400' : 'text-amber-400'}`}>
          {goal.done ? 'готово' : goal.on_track ? 'успеваешь' : 'отстаёшь'}
        </span>
      </div>
      {!goal.done && (
        <div className="mt-1 text-sm text-neutral-400">
          ещё {goal.remaining} · нужно {String(goal.needed_per_day).replace('.', ',')}/день · темп {String(goal.pace_per_day).replace('.', ',')}
        </div>
      )}
      <div className="mt-2.5 h-1.5 rounded-full bg-neutral-800 overflow-hidden">
        <div className="h-full bg-indigo-500" style={{ width: `${Math.max(0, pct)}%` }} />
      </div>
    </Link>
  );
}
