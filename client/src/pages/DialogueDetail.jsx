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
  // «С другом» (social stage 2): role-play over a call. Each person opens the
  // dialogue on their own phone and picks a role; their lines are shown
  // (as English text, or only the Russian meaning to say in their own
  // words), the partner's are hidden -- you hear them on the call.
  const [mode, setMode] = useState('read'); // read | duo
  const speakers = [...new Set(dialogue.lines.map((l) => l.speaker))];
  const [role, setRole] = useState(speakers.includes('You') ? 'You' : speakers[0]);
  const [ownWords, setOwnWords] = useState(false);
  const [shared, setShared] = useState(false);

  async function shareWithFriend() {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: dialogue.title, text: 'Разыграем этот диалог по ролям?', url });
      else {
        await navigator.clipboard.writeText(url);
        setShared(true);
      }
    } catch {
      // cancelled
    }
  }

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
          { label: 'Dictionary', to: '/learn/vocabulary' },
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

      <div className="grid grid-cols-2 gap-1 rounded-xl bg-neutral-900 p-1 text-sm">
        {[
          ['read', 'Читать'],
          ['duo', 'С другом']
        ].map(([m, label]) => (
          <button key={m} onClick={() => setMode(m)} className={`rounded-lg py-2 font-medium ${mode === m ? 'bg-neutral-800 text-neutral-100' : 'text-neutral-500'}`}>
            {label}
          </button>
        ))}
      </div>

      {mode === 'duo' && (
        <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-3 space-y-3">
          <p className="text-sm text-neutral-400">Созвонитесь, каждый открывает этот диалог у себя и выбирает свою роль. Говорите по очереди — реплики партнёра ты услышишь в звонке.</p>
          <div className="flex flex-wrap gap-2">
            {speakers.map((s) => (
              <button
                key={s}
                onClick={() => {
                  setRole(s);
                  setRevealed(new Set());
                }}
                className={`rounded-full border px-3 py-1.5 text-sm ${role === s ? 'border-indigo-500 bg-indigo-500/15 text-indigo-300' : 'border-neutral-800 text-neutral-400'}`}
              >
                Я — {s}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-sm text-neutral-300 cursor-pointer">
            <input type="checkbox" className="accent-indigo-500" checked={ownWords} onChange={(e) => setOwnWords(e.target.checked)} />
            Своими словами — вижу только смысл по-русски
          </label>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={shareWithFriend} className="flex-1 py-2 text-sm">
              {shared ? 'Ссылка скопирована ✓' : 'Отправить другу'}
            </Button>
            {speakers.length === 2 && (
              <Button
                variant="secondary"
                onClick={() => {
                  setRole(speakers.find((s) => s !== role));
                  setRevealed(new Set());
                }}
                className="flex-1 py-2 text-sm"
              >
                Поменяться ролями
              </Button>
            )}
          </div>
        </div>
      )}

      {mode === 'duo' ? (
        <div className="space-y-2">
          {dialogue.lines.map((line, i) => {
            const mine = line.speaker === role;
            const open = revealed.has(i);
            if (!mine) {
              return (
                <button key={i} onClick={() => toggleRevealed(i)} className="w-full text-left rounded-xl border border-dashed border-neutral-800 p-3">
                  <div className="text-xs text-neutral-500 mb-1">{line.speaker} · слушай</div>
                  {open ? <div className="text-sm text-neutral-400">{line.text}</div> : <div className="text-sm text-neutral-600">🎧 Реплика партнёра — нажми, чтобы подсмотреть</div>}
                </button>
              );
            }
            return (
              <div key={i} className="rounded-xl border border-indigo-500/40 bg-indigo-500/10 p-3">
                <div className="text-xs text-indigo-300 mb-1">Ты · {line.speaker}</div>
                {ownWords ? (
                  <>
                    <div className="font-medium">{line.translation_ru}</div>
                    {open ? (
                      <div className="flex items-center gap-2 mt-1 text-sm text-neutral-300">
                        {line.text}
                        <SpeakButton text={line.text} language={dialogue.language} />
                      </div>
                    ) : (
                      <button onClick={() => toggleRevealed(i)} className="text-xs text-indigo-400 mt-1">
                        Подсмотреть по-английски
                      </button>
                    )}
                  </>
                ) : (
                  <div className="flex items-center gap-2">
                    <div className="font-medium">{line.text}</div>
                    <SpeakButton text={line.text} language={dialogue.language} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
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
      )}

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
