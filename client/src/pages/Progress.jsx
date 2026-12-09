import { useEffect, useState } from 'react';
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
import Breadcrumbs from '../components/Breadcrumbs';

// IA redesign (2026-09-28): this page holds everything that used to be
// crammed under the "Прогресс" heading at the bottom of Dashboard.jsx --
// the analytics/reflection widgets, not the "what do I do right now"
// ones (those stayed on Dashboard). Same data, same components, just a
// dedicated page instead of a 13-widget wall on the at-a-glance screen.
//
// "Milestones" still lists one card per theme -- the agreed follow-up
// (collapsing/generalizing them at higher levels so an advanced learner
// doesn't get a hundred small plaques) is a separate content/algorithm
// change, not done in this pass; see the langapp-ia-redesign-2026-09
// memory note.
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

  useEffect(() => {
    api.getStats({ language }).then(setStats).catch((e) => setError(e.message));
    api.getGamificationSummary(language).then(setSummary).catch(() => {});
    api.getBadges(language).then(setBadges).catch(() => {});
    api.getProblemCards(language).then(setProblemCards).catch(() => {});
    api.getVocab(language).then(setVocab).catch(() => {});
  }, [language]);

  useEffect(() => {
    api.getHeatmap(90).then(setHeatmap).catch(() => {});
    api.getCumulative().then(setCumulative).catch(() => {});
    api.getTopicsBreakdown().then(setTopics).catch(() => {});
    api.getAccuracyTrend().then(setAccuracy).catch(() => {});
    api.getListeningAccuracyTrend().then(setListeningAccuracy).catch(() => {});
    api.getMilestones().then(setMilestones).catch(() => {});
  }, []);

  const panel = 'lg:rounded-xl lg:border lg:border-neutral-800 lg:bg-neutral-900/50 lg:p-4';
  const tile = `${panel} lg:mb-6 lg:break-inside-avoid`;
  const wide = `${tile} lg:[column-span:all]`;

  return (
    <div className="p-4 max-w-lg mx-auto space-y-4 lg:max-w-6xl lg:p-6">
      <Breadcrumbs items={[{ label: 'Прогресс' }]} />
      <h1 className="text-lg font-semibold">Прогресс</h1>

      {error && <p className="text-sm text-red-400">{error}</p>}

      <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-4">
        <h2 className="text-sm text-neutral-400 mb-3">Словарь</h2>
        <VocabWidget vocab={vocab} />
      </div>

      <Link
        to="/known"
        className="flex items-center justify-between rounded-xl border border-neutral-800 bg-neutral-900 hover:bg-neutral-800 p-4 transition-colors"
      >
        <div className="flex items-center gap-2">
          <span className="text-xl">🏅</span>
          <span className="text-sm font-medium">Знания — слова, отмеченные «уже знаю»</span>
        </div>
        <span className="text-neutral-500">→</span>
      </Link>

      {stats?.by_theme?.length > 0 && (
        <div className={`${panel}`}>
          <h2 className="text-sm text-neutral-400 mb-2">По темам</h2>
          <div className="space-y-1 lg:space-y-0 lg:grid lg:grid-cols-3 xl:grid-cols-4 lg:gap-2">
            {stats.by_theme.map((t) => (
              <div key={t.theme} className="flex justify-between text-sm bg-neutral-900 rounded-lg px-3 py-2">
                <span className="truncate">{t.theme}</span>
                <span className="text-neutral-400 shrink-0 ml-2">{t.count}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-4 lg:space-y-0 lg:columns-2 xl:columns-3 lg:grid-flow-row-dense lg:gap-6">
        <div className={tile}>
          <LevelCard summary={summary} />
        </div>
        <div className={tile}>
          <h3 className="text-xs text-neutral-500 mb-2">Личные рекорды</h3>
          <RecordsWidget summary={summary} />
        </div>
        <div className={tile}>
          <h3 className="text-xs text-neutral-500 mb-2">Что ты уже можешь</h3>
          <div className="lg:max-h-[26rem] lg:overflow-y-auto lg:pr-1">
            <Milestones milestones={milestones} />
          </div>
        </div>
        <div className={tile}>
          <h3 className="text-xs text-neutral-500 mb-2">Активность за 90 дней</h3>
          {heatmap ? <Heatmap data={heatmap} /> : <p className="text-sm text-neutral-500">Загрузка…</p>}
        </div>
        <div className={tile}>
          <h3 className="text-xs text-neutral-500 mb-2">Выучено слов (нарастающим итогом)</h3>
          {cumulative ? <CumulativeChart data={cumulative} /> : <p className="text-sm text-neutral-500">Загрузка…</p>}
        </div>
        <div className={tile}>
          <h3 className="text-xs text-neutral-500 mb-2">Точность в квизах по неделям</h3>
          {accuracy ? <AccuracyChart data={accuracy} /> : <p className="text-sm text-neutral-500">Загрузка…</p>}
        </div>
        <div className={tile}>
          <h3 className="text-xs text-neutral-500 mb-2">Точность аудирования по неделям</h3>
          {listeningAccuracy ? (
            <AccuracyChart data={listeningAccuracy} />
          ) : (
            <p className="text-sm text-neutral-500">Загрузка…</p>
          )}
        </div>
        <div className={wide}>
          <h3 className="text-xs text-neutral-500 mb-2">Прогресс по темам</h3>
          {topics ? <TopicsDonut data={topics} /> : <p className="text-sm text-neutral-500">Загрузка…</p>}
        </div>
        <div className={wide}>
          <h3 className="text-xs text-neutral-500 mb-2">Бейджи</h3>
          <BadgesGrid badges={badges} />
        </div>
        <div className={wide}>
          <h3 className="text-xs text-neutral-500 mb-2">Проблемные карточки</h3>
          <ProblemCards cards={problemCards} onChange={() => api.getProblemCards(language).then(setProblemCards).catch(() => {})} />
        </div>
      </div>
    </div>
  );
}
