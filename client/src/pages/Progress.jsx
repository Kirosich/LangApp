import Breadcrumbs from '../components/Breadcrumbs';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useLanguage } from '../context/LanguageContext';
import LevelCard from '../components/progress/LevelCard';
import Heatmap from '../components/progress/Heatmap';
import CumulativeChart from '../components/progress/CumulativeChart';
import TopicsDonut from '../components/progress/TopicsDonut';
import BadgesGrid from '../components/progress/BadgesGrid';
import RecordsWidget from '../components/progress/RecordsWidget';
import AccuracyChart from '../components/progress/AccuracyChart';
import ProblemCards from '../components/progress/ProblemCards';
import Milestones from '../components/progress/Milestones';
import VocabWidget from '../components/progress/VocabWidget';
import SwipeCards from '../components/progress/SwipeCards';
import RangeChart from '../components/progress/RangeChart';
import GoalCard from '../components/progress/GoalCard';
import { CheckIcon, CircleIcon, ChevronRightIcon } from '../components/icons';

// Прогресс. 2026-12-18 redesign: on view only what measures real skill --
// vocabulary by level, how much of it the user can recall unprompted
// (placement test: Russian prompt -> English word), this week's goals,
// time and the cards that don't stick. The rest of the old analytics wall
// (XP level, records, milestones, heatmap, charts, badges, themes) is kept
// but folded under «Ещё статистика»: the user wants skill measures, not
// streak-style numbers (see the user-english-goals memory note).
const LANG_NAME = { en: 'английский', kz: 'казахский' };

function formatMinutes(total) {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return h ? `${h} ч ${m} мин` : `${m} мин`;
}

// «12 слов» — the number with the right Russian ending.
function wordsCount(n) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  const w = mod10 === 1 && mod100 !== 11 ? 'слово' : mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14) ? 'слова' : 'слов';
  return `${n} ${w}`;
}

export default function Progress() {
  const { language } = useLanguage();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  const [summary, setSummary] = useState(null);
  const [heatmap, setHeatmap] = useState(null);
  const [cumulative, setCumulative] = useState(null);
  const [topics, setTopics] = useState(null);
  const [badges, setBadges] = useState(null);
  const [accuracy, setAccuracy] = useState(null);
  const [listeningAccuracy, setListeningAccuracy] = useState(null);
  const [problemCards, setProblemCards] = useState(null);
  const [milestones, setMilestones] = useState(null);
  const [vocab, setVocab] = useState(null);
  const [placement, setPlacement] = useState(null);
  const [contextSummary, setContextSummary] = useState(null);
  const [quests, setQuests] = useState(null);

  useEffect(() => {
    api.getStats({ language }).then(setStats).catch((e) => setError(e.message));
    api.getGamificationSummary(language).then(setSummary).catch(() => {});
    api.getBadges(language).then(setBadges).catch(() => {});
    api.getProblemCards(language).then(setProblemCards).catch(() => {});
    api.getVocab(language).then(setVocab).catch(() => {});
    api.getPlacementSummary(language).then(setPlacement).catch(() => {});
    if (language === 'en') api.contextCheckSummary().then(setContextSummary).catch(() => {});
    api.getQuests(language).then(setQuests).catch(() => {});
  }, [language]);

  useEffect(() => {
    api.getHeatmap(90).then(setHeatmap).catch(() => {});
    api.getCumulative().then(setCumulative).catch(() => {});
    api.getTopicsBreakdown().then(setTopics).catch(() => {});
    api.getAccuracyTrend().then(setAccuracy).catch(() => {});
    api.getListeningAccuracyTrend().then(setListeningAccuracy).catch(() => {});
    api.getMilestones().then(setMilestones).catch(() => {});
  }, []);

  const loadLearned = useCallback((range) => api.getLearnedSeries(language, range), [language]);
  const loadTime = useCallback((range) => api.getTimeSeries(language, range), [language]);

  const card = 'rounded-[22px] border border-neutral-800 bg-neutral-900 p-4';
  const h2 = 'text-sm font-semibold text-neutral-400 mb-3';

  return (
    <div className="px-5 pt-7 pb-6 max-w-lg mx-auto flex flex-col gap-3.5 lg:max-w-3xl lg:p-6">
      <Breadcrumbs items={[{ label: 'Друзья', to: '/friends' }, { label: 'Мой профиль', to: '/friends/me' }, { label: 'Прогресс' }]} />
      <h1 className="text-3xl font-bold tracking-tight mb-1.5">Прогресс</h1>
      {error && <p className="text-sm text-red-400">{error}</p>}

      {/* Swipe sideways: vocabulary, new words learned, time on the language. */}
      <SwipeCards
        className={card}
        pages={[
          <div key="vocab">
            <h2 className={h2}>Словарь</h2>
            <VocabWidget vocab={vocab} />
          </div>,
          <RangeChart key="new" title="Новые слова" h2={h2} load={loadLearned} field="count" format={wordsCount} tooltipName="Выучено" />,
          <RangeChart key="time" title={`Время на ${LANG_NAME[language] || 'язык'}`} h2={h2} load={loadTime} field="minutes" format={formatMinutes} tooltipName="Время" />
        ]}
      />

      {/* The goal is something to aim at, not a statistic -- its own card,
          right below the stats (set or changed right here). */}
      <div className={card}>
        <GoalCard key={`goal-${language}`} language={language} h2={h2} known={vocab?.language === language ? vocab.known : undefined} />
      </div>

      <ActiveRecall placement={placement} className={card} h2={h2} />
      {language === 'en' && <ContextRecallMetric summary={contextSummary} className={card} h2={h2} />}

      {quests && (
        <div className={card}>
          <h2 className={h2}>Цели недели</h2>
          <div className="flex flex-col gap-4">
            {quests.weekly.map((q) => (
              <GoalRow key={q.code} quest={q} />
            ))}
          </div>
        </div>
      )}

      <div className={card}>
        <h2 className={h2}>Проблемные карточки</h2>
        <ProblemCards cards={problemCards} onChange={() => api.getProblemCards(language).then(setProblemCards).catch(() => {})} />
      </div>

      <Link to="/known" className={`flex items-center justify-between transition-colors hover:border-neutral-700 ${card}`}>
        <span className="text-sm font-medium">Знания — слова «уже знаю»</span>
        <ChevronRightIcon size={20} className="text-neutral-400" />
      </Link>

      <details className={`group ${card}`}>
        <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-medium">
          Ещё статистика
          <ChevronRightIcon size={20} className="text-neutral-400 transition-transform group-open:rotate-90" />
        </summary>
        <div className="mt-4 flex flex-col gap-6">
          <LevelCard summary={summary} />
          <Section title="Личные рекорды">
            <RecordsWidget summary={summary} />
          </Section>
          <Section title="Что ты уже можешь">
            <Milestones milestones={milestones} />
          </Section>
          <Section title="Активность за 90 дней">{heatmap ? <Heatmap data={heatmap} /> : <Loading />}</Section>
          <Section title="Выучено слов (нарастающим итогом)">{cumulative ? <CumulativeChart data={cumulative} /> : <Loading />}</Section>
          <Section title="Точность в квизах по неделям">{accuracy ? <AccuracyChart data={accuracy} /> : <Loading />}</Section>
          <Section title="Точность аудирования по неделям">
            {listeningAccuracy ? <AccuracyChart data={listeningAccuracy} /> : <Loading />}
          </Section>
          <Section title="Прогресс по темам">{topics ? <TopicsDonut data={topics} /> : <Loading />}</Section>
          <Section title="Бейджи">
            <BadgesGrid badges={badges} />
          </Section>
          {stats?.by_theme?.length > 0 && (
            <Section title="Карточек по темам">
              <div className="space-y-1">
                {stats.by_theme.map((t) => (
                  <div key={t.theme} className="flex justify-between text-sm rounded-lg bg-neutral-950 px-3 py-2">
                    <span className="truncate">{t.theme}</span>
                    <span className="text-neutral-400 shrink-0 ml-2">{t.count}</span>
                  </div>
                ))}
              </div>
            </Section>
          )}
        </div>
      </details>
    </div>
  );
}

// Active vocabulary: share of each level's placement words the user could
// produce from the Russian prompt. Recognition is higher than this (see the
// user-passive-active-vocab memory note), so it's labelled as "сам вспоминаешь".
function ContextRecallMetric({ summary, className, h2 }) {
  if (!summary) return null;
  const n = summary.target + summary.alternate + summary.other;
  if (n < 5) return null;
  const pct = Math.round(summary.target / n * 100);
  return (
    <div className={className}>
      <h2 className={h2}>Вспоминаешь в новом контексте</h2>
      <div className="flex gap-2 items-baseline"><span className="text-2xl tabular-nums font-semibold">{pct}%</span><span className="text-neutral-400 text-xs">{summary.target} из {n} ответов</span></div>
      <p className="text-xs text-neutral-400 mt-2">После 7+ дней с последнего Study. Пилот: целевые слова, без пропусков; альтернативы: {summary.alternate}.</p>
    </div>
  );
}

function ActiveRecall({ placement, className, h2 }) {
  const levels = placement?.levels.filter((l) => l.tested > 0) ?? [];
  if (levels.length === 0) return null;
  return (
    <Link to="/placement" className={`block transition-colors hover:border-neutral-700 ${className}`}>
      <h2 className={h2}>Вспоминаешь сам</h2>
      <div className="flex flex-col gap-3">
        {levels.map((l) => {
          const pct = Math.round((l.known / l.tested) * 100);
          return (
            <div key={l.level} className="flex flex-col gap-1.5">
              <div className="flex items-baseline justify-between text-sm">
                <span className="font-semibold">{l.level}</span>
                <span className="text-neutral-400">
                  {pct}%{l.pending > 0 ? ` · проверено ${l.tested} из ${l.total}` : ''}
                </span>
              </div>
              <div className="h-2 rounded bg-neutral-800">
                <div className="h-2 rounded bg-[#8b93ff]" style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </Link>
  );
}

function GoalRow({ quest: q }) {
  const pct = q.goal > 0 ? Math.min(100, Math.round((q.progress / q.goal) * 100)) : 0;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="flex items-center gap-2 min-w-0">
          {q.done ? <CheckIcon size={18} className="shrink-0 text-emerald-400" /> : <CircleIcon size={18} className="shrink-0 text-neutral-600" />}
          <span className="truncate">{q.title.replace(/ на этой неделе$/, '')}</span>
        </span>
        <span className={`shrink-0 font-semibold ${q.done ? 'text-emerald-400' : 'text-neutral-400'}`}>
          {q.progress} / {q.goal}
        </span>
      </div>
      <div className="h-2 rounded bg-neutral-800">
        <div className={`h-2 rounded ${q.done ? 'bg-emerald-500' : 'bg-indigo-400'}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <section>
      <h3 className="text-xs text-neutral-500 mb-2">{title}</h3>
      {children}
    </section>
  );
}

const Loading = () => <p className="text-sm text-neutral-500">Загрузка…</p>;
