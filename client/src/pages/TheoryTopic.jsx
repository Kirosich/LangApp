import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api/client';
import { celebrateLevelUp } from '../utils/confetti';
import { useStudySession } from '../hooks/useStudySession';
import TheoryDrillRound from '../components/theory/TheoryDrillRound';
import ImageSlot from '../components/theory/ImageSlot';
import RuleCard from '../components/theory/RuleCard';
import { categoryPath } from '../components/theory/theoryGroups';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import Breadcrumbs from '../components/Breadcrumbs';

// Example lines come in two shapes in theory_sections:
//   "бала → балаға (Мен балаға кітап бердім. — Я дал ребёнку книгу.)"
//   "бала — ребёнок (Бала ойнап жүр. — Ребёнок играет.)"
//   "Мен бармаймын. — Я не иду. (глагольное, суффикс -ма-)"
// Anything else (e.g. an English example with no translation) is shown
// as a bare example sentence.
function parseExample(line) {
  const arrow = line.match(/^(.+?)\s*→\s*(.+?)(?:\s*\((.+)\))?\s*$/);
  if (arrow) {
    const [sentence, translation] = splitDash(arrow[3] ?? '');
    return { kind: 'form', base: arrow[1], form: arrow[2], sentence, translation };
  }
  const [target, rest] = splitDash(line);
  if (rest) {
    const note = rest.match(/^(.*?)\s*\(([^()]+)\)\s*$/);
    if (note && note[1] && note[2].includes(' — ')) {
      const [sentence, translation] = splitDash(note[2]);
      return { kind: 'word', word: target, gloss: note[1], sentence, translation };
    }
    return note && note[1]
      ? { kind: 'sentence', target, translation: note[1], note: note[2] }
      : { kind: 'sentence', target, translation: rest };
  }
  return { kind: 'plain', text: line };
}

function splitDash(text) {
  const i = text.indexOf(' — ');
  return i === -1 ? [text.trim(), ''] : [text.slice(0, i).trim(), text.slice(i + 3).trim()];
}

function paragraphs(text) {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

function SectionHeading({ kicker, title, children }) {
  return (
    <div>
      <div className="text-xs font-semibold text-indigo-400">{kicker}</div>
      <h2 className="text-lg font-bold mt-0.5">{title}</h2>
      {children && <p className="text-sm text-neutral-500 mt-1">{children}</p>}
    </div>
  );
}

const card = 'rounded-2xl border border-neutral-800 bg-neutral-900 shadow-sm';

export default function TheoryTopic() {
  const { slug } = useParams();
  const [topic, setTopic] = useState(null);
  const [error, setError] = useState('');

  function load() {
    api.getTheoryTopic(slug).then(setTopic).catch((e) => setError(e.message));
  }

  useEffect(load, [slug]);

  if (error) return <div className="p-4 text-red-400">{error}</div>;
  if (!topic) return <div className="p-4 text-neutral-400">Загрузка…</div>;

  // Split out so useStudySession only mounts once `topic` (and its
  // language) is known -- same pattern as ReadingDetailBody.
  return <TheoryTopicBody key={slug} slug={slug} topic={topic} onReload={load} />;
}

function TheoryTopicBody({ slug, topic, onReload }) {
  const [error, setError] = useState('');
  const [marking, setMarking] = useState(false);
  const [drillMode, setDrillMode] = useState(false);

  useStudySession('theory_read', topic.language);

  async function markRead() {
    setMarking(true);
    try {
      const result = await api.markTheoryTopicRead(slug);
      if (result.leveled_up) celebrateLevelUp();
      onReload();
    } catch (e) {
      setError(e.message);
    } finally {
      setMarking(false);
    }
  }

  const explanation = topic.sections.filter((x) => x.section_type === 'explanation').flatMap((x) => paragraphs(x.content));
  const [lead, ...points] = explanation;
  const examples = topic.sections
    .filter((x) => x.section_type === 'example')
    .flatMap((x) => x.content.split('\n'))
    .map((l) => l.trim())
    .filter(Boolean)
    .map(parseExample);
  const mistakes = topic.sections.filter((x) => x.section_type === 'common_mistake');
  const hints = topic.sections.filter((x) => x.section_type === 'exercise_hint');

  return (
    <div className="p-4 max-w-lg mx-auto space-y-6 lg:max-w-3xl lg:p-6">
      <Breadcrumbs
        items={[
          { label: 'Практика', to: '/learn' },
          { label: 'Грамматика', to: '/theory' },
          ...(topic.category
            ? [{ label: topic.category, to: categoryPath(topic.language, topic.category) }]
            : []),
          { label: topic.title }
        ]}
      />

      <div className="relative rounded-2xl overflow-hidden">
        <ImageSlot src={topic.image_url} category={topic.category} seed={topic.slug} className="w-full h-36 lg:h-44" emojiClassName="text-6xl opacity-60" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/25 to-transparent" />
        <div className="absolute inset-0 flex flex-col justify-center p-5 lg:p-7 text-white">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-semibold rounded-full bg-white/20 px-2 py-0.5">{topic.level}</span>
            {topic.read && <span className="text-[11px] rounded-full bg-emerald-500/80 px-2 py-0.5">изучено</span>}
          </div>
          <h1 className="text-xl lg:text-2xl font-bold leading-tight">{topic.title}</h1>
        </div>
      </div>

      {error && <p className="text-sm text-red-400">{error}</p>}

      {drillMode ? (
        <TheoryDrillRound slug={slug} language={topic.language} onExit={() => setDrillMode(false)} />
      ) : (
        <>
          <div className={`${card} p-5 lg:p-7`}>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-indigo-400">Тема · сначала понять</div>
            {lead && <p className="mt-3 text-[15px] leading-relaxed text-neutral-300 whitespace-pre-line">{lead}</p>}
            {topic.summary && (
              <div className="mt-4 rounded-xl bg-indigo-500/10 border border-indigo-500/20 px-4 py-3 text-sm font-medium text-indigo-300">
                Главное: {topic.summary}
              </div>
            )}
          </div>

          {points.length > 0 && (
            <div className="space-y-3">
              <SectionHeading kicker="Объяснение" title="Разберём по пунктам" />
              {points.map((text, i) => (
                <div key={i} className={`${card} flex gap-4 p-4 lg:p-5`}>
                  <span className="shrink-0 flex size-8 items-center justify-center rounded-lg bg-indigo-500/10 text-sm font-bold text-indigo-400">
                    {i + 1}
                  </span>
                  <p className="text-sm leading-relaxed text-neutral-300 whitespace-pre-line">{text}</p>
                </div>
              ))}
            </div>
          )}

          {topic.rules?.length > 0 && (
            <div className="space-y-3">
              <SectionHeading kicker="Законы и формы" title="Правило под рукой" />
              {topic.rules.map((rule, i) => (
                <RuleCard key={i} rule={rule} index={i + 1} />
              ))}
            </div>
          )}

          {examples.length > 0 && (
            <div className="space-y-3">
              <SectionHeading kicker="Как это выглядит" title="Примеры">
                Сначала прочитайте форму, потом — предложение целиком.
              </SectionHeading>
              <div className={`${card} p-4 lg:p-5 space-y-3`}>
                {examples.map((ex, i) => (
                  <ExampleRow key={i} ex={ex} />
                ))}
              </div>
            </div>
          )}

          {mistakes.map((m, i) => (
            <div key={i} className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-400">⚠️ Частая ошибка</div>
              <p className="mt-2 text-sm leading-relaxed text-neutral-300 whitespace-pre-line">{m.content}</p>
            </div>
          ))}

          {hints.map((h, i) => (
            <div key={i} className={`${card} p-5`}>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">Подсказка для практики</div>
              <p className="mt-2 text-sm leading-relaxed text-neutral-300 whitespace-pre-line">{h.content}</p>
            </div>
          ))}

          <div className="space-y-3">
            <SectionHeading kicker="Теперь применим правило" title="Практика" />
            <div className="grid gap-3 lg:grid-cols-2">
              {topic.drill_count > 0 && (
                <Button onClick={() => setDrillMode(true)} className="py-3 font-semibold">
                  🧠 Начать дриллы · {topic.drill_count}
                </Button>
              )}
              <button
                onClick={markRead}
                disabled={marking}
                className={`rounded-xl border border-neutral-800 bg-neutral-900 hover:bg-neutral-800 disabled:opacity-50 py-3 font-medium ${
                  topic.drill_count > 0 ? '' : 'lg:col-span-2'
                }`}
              >
                {topic.read ? 'Понятно, прочитать ещё раз ✓' : 'Понятно, отметить как изученное'}
              </button>
            </div>
          </div>
        </>
      )}

      {!drillMode && topic.practice?.length > 0 && (
        <div className="space-y-3">
          <div className="text-xs font-semibold text-indigo-400">Слова по теме</div>
          {topic.practice.map((p) => (
            <div key={p.theme} className={`${card} p-4 flex items-center justify-between gap-3`}>
              <div>
                <div className="text-sm text-neutral-300">{p.theme}</div>
                <div className="text-xs text-neutral-500">
                  выучено {p.learned} / {p.total}
                </div>
              </div>
              <Button
                to={`/study?language=${topic.language}&theme=${encodeURIComponent(p.theme)}`}
                variant="secondary"
                radius="lg"
                className="shrink-0 px-3 py-2 text-sm"
              >
                Учить эти слова
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ExampleRow({ ex }) {
  if (ex.kind === 'form') {
    return (
      <div className="rounded-xl bg-neutral-950 p-3">
        <div className="flex flex-wrap items-baseline gap-2">
          <span className="text-neutral-400">{ex.base}</span>
          <span className="text-neutral-600">→</span>
          <span className="text-lg font-bold text-indigo-400">{ex.form}</span>
        </div>
        {ex.sentence && <div className="mt-1 text-sm font-medium">{ex.sentence}</div>}
        {ex.translation && <div className="text-xs text-neutral-500">{ex.translation}</div>}
      </div>
    );
  }
  if (ex.kind === 'word') {
    return (
      <div className="rounded-xl bg-neutral-950 p-3">
        <div className="flex flex-wrap items-baseline gap-2">
          <span className="text-lg font-bold text-indigo-400">{ex.word}</span>
          <span className="text-sm text-neutral-500">{ex.gloss}</span>
        </div>
        <div className="mt-1 text-sm font-medium">{ex.sentence}</div>
        <div className="text-xs text-neutral-500">{ex.translation}</div>
      </div>
    );
  }
  if (ex.kind === 'sentence') {
    return (
      <div className="rounded-xl bg-neutral-950 p-3">
        <div className="font-semibold text-indigo-400">{ex.target}</div>
        <div className="text-sm text-neutral-400 mt-0.5">{ex.translation}</div>
        {ex.note && <Badge className="inline-block mt-1.5">{ex.note}</Badge>}
      </div>
    );
  }
  return <div className="rounded-xl bg-neutral-950 p-3 font-semibold text-indigo-400">{ex.text}</div>;
}
