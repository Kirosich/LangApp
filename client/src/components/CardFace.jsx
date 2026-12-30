import SpeakButton from './SpeakButton';
import CardUsage from './CardUsage';

// Inside of a Study card. 'recognize' (EN -> RU, the default) shows the
// word and reveals the translation; 'recall' (RU -> EN, 2026-12-17) shows
// the translation with the word's shape ("s_______") and the example with
// a gap, and reveals the word -- recognizing a word you see is passive
// vocabulary, producing it from the meaning is what makes it active.
// The word is spoken only once revealed, so the 🔊 can't give it away.
// Recall hint (2026-12-29): in Study the first letter/length and the gapped
// example are hidden behind «Подсказка» (onHint), so "recalled on my own"
// and "with a hint" can be told apart; without onHint (practice runs) the
// hint shows right away as before.
export default function CardFace({ card, flipped, hintShown = false, onHint }) {
  const recall = card.direction === 'recall' && card.recall;

  if (recall) {
    return (
      <>
        <span className="text-[11px] uppercase tracking-wide text-indigo-400">Вспомни по-английски</span>
        {/* Front: the prompt with the answer masked out of any English usage
            note; once revealed, the full translation. */}
        <span className="text-2xl font-semibold">{flipped ? card.translation_ru : card.recall.prompt || card.translation_ru}</span>
        {!flipped && (hintShown || !onHint) && (
          <>
            <span className="font-mono text-xl tracking-widest text-neutral-300">{card.recall.hint}</span>
            {card.recall.sentence && <span className="text-sm italic text-neutral-400">{card.recall.sentence}</span>}
          </>
        )}
        {!flipped && !hintShown && onHint && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onHint();
            }}
            className="rounded-lg bg-neutral-800 px-3 py-1.5 text-xs text-neutral-300 hover:bg-neutral-700 motion-safe:transition-transform motion-safe:active:scale-95"
          >
            Подсказка
          </button>
        )}
        {flipped && (
          <div className="mt-2 space-y-1 text-neutral-300 w-full">
            <div className="text-3xl font-semibold text-neutral-50 flex items-center justify-center gap-2">
              {card.term}
              <SpeakButton text={card.term} language={card.language} />
            </div>
            {card.transcription && <div className="text-sm text-neutral-500">[{card.transcription}]</div>}
            {card.example_sentence && <div className="text-sm italic text-neutral-400 mt-2">{card.example_sentence}</div>}
            <CardUsage usage={card.usage} language={card.language} />
          </div>
        )}
      </>
    );
  }

  return (
    <>
      <span className="text-3xl font-semibold flex items-center gap-2">
        {card.term}
        <SpeakButton text={card.term} language={card.language} />
      </span>
      {flipped && (
        <div className="mt-2 space-y-1 text-neutral-300 w-full">
          <div className="text-xl">{card.translation_ru}</div>
          {card.transcription && <div className="text-sm text-neutral-500">[{card.transcription}]</div>}
          {card.example_sentence && <div className="text-sm italic text-neutral-400 mt-2">{card.example_sentence}</div>}
          <CardUsage usage={card.usage} language={card.language} />
        </div>
      )}
    </>
  );
}

// Below the flipped card: switch how this word is asked from now on.
export function DirectionToggle({ card, onChange, disabled }) {
  if (card.language !== 'en') return null;
  const recall = card.direction === 'recall';
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onChange(recall ? 'recognize' : 'recall')}
      className="text-xs text-neutral-500 hover:text-indigo-400 disabled:opacity-50 self-center"
    >
      {recall ? '↔ Слово уже активное — дальше показывать английским' : '↔ Узнаю, но сам не вспомню — спрашивать с русского'}
    </button>
  );
}
