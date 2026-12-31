import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api/client';
import ImageSlot from '../components/theory/ImageSlot';
import { StatusChip } from '../components/theory/TheoryReferenceList';
import Breadcrumbs from '../components/Breadcrumbs';

export default function TheoryCategory() {
  const { language, category } = useParams();
  const [topics, setTopics] = useState(null);
  const [meta, setMeta] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getTheoryTopics(language)
      .then((all) => setTopics(all.filter((t) => (t.category || 'Другое') === category)))
      .catch((e) => setError(e.message));
    api
      .getTheoryCategories(language)
      .then((rows) => setMeta(rows.find((r) => r.category === category) ?? null))
      .catch(() => {});
  }, [language, category]);

  if (error) return <div className="p-4 text-red-400">{error}</div>;
  if (!topics) return <div className="p-4 text-neutral-400">Загрузка…</div>;

  const readCount = topics.filter((t) => t.read).length;

  return (
    <div className="p-4 max-w-lg mx-auto space-y-6 lg:max-w-3xl lg:p-6">
      <Breadcrumbs items={[{ label: 'Практика', to: '/learn' }, { label: 'Грамматика', to: '/theory' }, { label: category }]} />

      <div className="relative rounded-2xl overflow-hidden">
        <ImageSlot src={meta?.image_url} category={category} className="w-full h-36 lg:h-44" emojiClassName="text-6xl opacity-60" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/55 via-black/20 to-transparent" />
        <div className="absolute inset-0 flex flex-col justify-center p-5 lg:p-7 text-white">
          <h1 className="text-xl lg:text-2xl font-bold">{category}</h1>
          <p className="text-sm text-white/85 mt-1">Выберите тему: объяснение будет внутри</p>
        </div>
      </div>

      {meta?.description && (
        <div className="rounded-2xl border border-neutral-800 bg-neutral-900 p-5 lg:p-6 shadow-sm">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-indigo-400">О разделе</div>
          <p className="mt-2 text-sm leading-relaxed text-neutral-300 whitespace-pre-line">{meta.description}</p>
        </div>
      )}

      <div>
        <div className="text-xs font-semibold text-indigo-400">Шаг за шагом</div>
        <h2 className="text-lg font-bold mt-0.5">Темы раздела</h2>
        <p className="text-sm text-neutral-500 mt-1">
          В каждой теме сначала объяснение и примеры, затем дриллы. Изучено {readCount} из {topics.length}.
        </p>
      </div>

      <div className="space-y-3">
        {topics.map((topic, i) => (
          <Link
            key={topic.slug}
            to={`/theory/topics/${topic.slug}`}
            className="flex items-center gap-4 rounded-2xl border border-neutral-800 bg-neutral-900 p-3 lg:p-4 shadow-sm hover:border-indigo-500/40 transition-colors"
          >
            <ImageSlot
              src={topic.image_url}
              category={category}
              seed={topic.slug}
              className="size-16 shrink-0 rounded-xl"
              emojiClassName="text-2xl"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold text-indigo-400">Тема {i + 1}</span>
                <span className="text-[10px] text-neutral-500">{topic.level}</span>
                <StatusChip read={topic.read} />
              </div>
              <div className="font-semibold leading-snug mt-0.5">{topic.title}</div>
              <div className="text-sm text-neutral-500 line-clamp-2">{topic.summary}</div>
              <div className="text-xs font-medium text-indigo-400 mt-1">Открыть объяснение →</div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
