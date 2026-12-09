import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client';
import { useLanguage } from '../../context/LanguageContext';
import ImageSlot from './ImageSlot';
import { categoryPath, groupByCategory } from './theoryGroups';
import Button from '../ui/Button';
import Badge from '../ui/Badge';

export default function TheoryReferenceList() {
  const { language } = useLanguage();
  const [topics, setTopics] = useState(null);
  const [meta, setMeta] = useState({});
  const [error, setError] = useState('');

  useEffect(() => {
    setTopics(null);
    api.getTheoryTopics(language).then(setTopics).catch((e) => setError(e.message));
    api
      .getTheoryCategories(language)
      .then((rows) => setMeta(Object.fromEntries(rows.map((r) => [r.category, r]))))
      .catch(() => setMeta({}));
  }, [language]);

  const groups = topics ? groupByCategory(topics) : null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold">Карта освоения</h2>
        <Link
          to="/quiz?type=grammar"
          className="shrink-0 rounded-lg border border-indigo-500/40 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 px-3 py-1.5 text-sm font-medium"
        >
          🔀 Повторить всё
        </Link>
      </div>
      {error && <p className="text-sm text-red-400">{error}</p>}
      {!topics && !error && <p className="text-sm text-neutral-400">Загрузка…</p>}
      {topics?.length === 0 && <p className="text-sm text-neutral-500">Тем для этого языка пока нет.</p>}

      <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
        {groups?.map((group) => (
          <CategoryCard key={group.category} group={group} language={language} meta={meta[group.category]} />
        ))}
      </div>
    </div>
  );
}

function CategoryCard({ group, language, meta }) {
  const pct = group.topics.length ? Math.round((group.readCount / group.topics.length) * 100) : 0;
  return (
    <div className="flex flex-col rounded-2xl border border-neutral-800 bg-neutral-900 overflow-hidden shadow-sm">
      <Link to={categoryPath(language, group.category)} className="block">
        <ImageSlot src={meta?.image_url} category={group.category} className="w-full aspect-[16/7]" />
      </Link>

      <div className="flex-1 flex flex-col p-4 lg:p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">Раздел</span>
          {group.levelRange && <Badge>{group.levelRange}</Badge>}
        </div>
        <h3 className="mt-1 text-lg font-bold leading-snug">{group.category}</h3>
        <div className="mt-2 flex items-center gap-2">
          <div className="h-1.5 flex-1 rounded-full bg-neutral-800 overflow-hidden">
            <div className="h-full rounded-full bg-emerald-500" style={{ width: `${pct}%` }} />
          </div>
          <span className="text-xs text-neutral-500">
            {group.readCount}/{group.topics.length} изучено
          </span>
        </div>

        <div className="mt-4 border-t border-neutral-800 pt-3">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">Темы раздела</div>
          <div className="divide-y divide-neutral-800">
            {group.topics.map((topic) => (
              <Link
                key={topic.slug}
                to={`/theory/topics/${topic.slug}`}
                className="flex items-center gap-3 py-2.5 group"
              >
                <ImageSlot
                  src={topic.image_url}
                  category={group.category}
                  seed={topic.slug}
                  className="size-11 shrink-0 rounded-lg"
                  emojiClassName="text-lg"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium truncate group-hover:text-indigo-400 transition-colors">{topic.title}</div>
                  <div className="mt-1 flex items-center gap-1.5">
                    <StatusChip read={topic.read} />
                    <span className="text-[10px] text-neutral-500">{topic.level}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>

        <Button to={categoryPath(language, group.category)} className="mt-4 block text-center text-sm font-semibold py-3">
          Изучить раздел →
        </Button>
      </div>
    </div>
  );
}

export function StatusChip({ read }) {
  return read ? <Badge tone="emerald">Изучено</Badge> : <Badge>Новое</Badge>;
}
