import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api/client';
import { celebrateLevelUp } from '../utils/confetti';
import { useStudySession } from '../hooks/useStudySession';
import SpeakButton from '../components/SpeakButton';
import Breadcrumbs from '../components/Breadcrumbs';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';

export default function DialogueDetail() {
  const { slug } = useParams();
  const [dialogue, setDialogue] = useState(null);
  const [error, setError] = useState('');

  function load() {
    api.getDialogue(slug).then(setDialogue).catch((e) => setError(e.message));
  }

  useEffect(load, [slug]);

  if (error) return <div className="p-4 text-red-400">{error}</div>;
  if (!dialogue) return <div className="p-4 text-neutral-400">Загрузка…</div>;

  // Split out so useStudySession only mounts once `dialogue` (and its
  // language) is known -- same pattern as ReadingDetailBody.
  return <DialogueDetailBody key={slug} slug={slug} dialogue={dialogue} onReload={load} />;
}

function DialogueDetailBody({ slug, dialogue, onReload }) {
  const [error, setError] = useState('');
  const [marking, setMarking] = useState(false);
  const [revealed, setRevealed] = useState(() => new Set());

  function toggleRevealed(i) {
    setRevealed((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  }

  useStudySession('dialogue', dialogue.language);

  async function markRead() {
    setMarking(true);
    try {
      const result = await api.markDialogueRead(slug);
      if (result.leveled_up) celebrateLevelUp();
      onReload();
    } catch (e) {
      setError(e.message);
    } finally {
      setMarking(false);
    }
  }

  return (
    <div className="p-4 max-w-lg mx-auto space-y-4">
      <Breadcrumbs
        items={[
          { label: 'Обучение', to: '/learn' },
          { label: 'Словарный запас', to: '/learn/vocabulary' },
          { label: 'Диалоги', to: '/theory?tab=dialogues' },
          { label: dialogue.title }
        ]}
      />

      <div>
        <div className="flex items-center gap-2 mb-1">
          <span className="text-xs uppercase tracking-wide text-neutral-500">
            {dialogue.scenario} · {dialogue.level}
          </span>
          {dialogue.read && <Badge tone="emerald">прочитано</Badge>}
        </div>
        <h1 className="text-xl font-semibold">{dialogue.title}</h1>
      </div>

      {error && <p className="text-sm text-red-400">{error}</p>}

      <div className="space-y-2">
        {dialogue.lines.map((line, i) => (
          <div key={i} className="rounded-xl border border-neutral-800 bg-neutral-900 p-3">
            <div className="text-xs text-neutral-500 mb-1">{line.speaker}</div>
            <div className="flex items-center gap-2">
              <div className="font-medium">{line.text}</div>
              <SpeakButton text={line.text} language={dialogue.language} />
            </div>
            {revealed.has(i) ? (
              <div className="text-sm text-neutral-400 mt-0.5">{line.translation_ru}</div>
            ) : (
              <button
                onClick={() => toggleRevealed(i)}
                className="text-xs text-indigo-400 hover:text-indigo-300 mt-1"
              >
                Показать перевод
              </button>
            )}
          </div>
        ))}
      </div>

      {dialogue.new_words.length > 0 && (
        <div>
          <div className="text-xs uppercase tracking-wide text-neutral-500 mb-2">Новые слова в этом диалоге</div>
          <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-3 space-y-1">
            {dialogue.new_words.map((w) => (
              <div key={w.term} className="flex justify-between text-sm">
                <span>{w.term}</span>
                <span className="text-neutral-500">{w.translation_ru}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <Button onClick={markRead} disabled={marking} className="w-full py-3 font-medium">
        {dialogue.read ? 'Понятно, прочитать ещё раз ✓' : 'Понятно, отметить как изученное'}
      </Button>
    </div>
  );
}
