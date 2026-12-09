// Image slot for the grammar reference. Shows `src` when there is one;
// otherwise a gradient placeholder with the category's emoji, so the
// layout already has room for pictures (drop files into public/theory/
// and set image_url on the topic / theory_category_meta row).

const CATEGORY_EMOJI = [
  [/падеж/i, '🧩'],
  [/глагол/i, '⏳'],
  [/морфолог|словообраз/i, '🔤'],
  [/отрицан|вопрос/i, '❓'],
  [/служебн/i, '🔗'],
  [/сравнен/i, '⚖️'],
  [/tense/i, '⏳'],
  [/article/i, '📰'],
  [/preposition/i, '📍'],
  [/conditional/i, '🔀'],
  [/modal/i, '🎚️'],
  [/phrasal/i, '🧗'],
  [/reported/i, '💬'],
  [/confused/i, '🤔'],
  [/agreement|word order/i, '🧱']
];

const GRADIENTS = [
  'from-sky-400 to-indigo-500',
  'from-emerald-400 to-teal-600',
  'from-amber-300 to-orange-500',
  'from-violet-400 to-fuchsia-500',
  'from-cyan-400 to-blue-600',
  'from-rose-300 to-pink-500',
  'from-lime-300 to-emerald-500'
];

export function categoryEmoji(category) {
  return CATEGORY_EMOJI.find(([re]) => re.test(category || ''))?.[1] ?? '📘';
}

function hash(str) {
  let h = 0;
  for (const ch of str || '') h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return h;
}

export default function ImageSlot({ src, category, seed, className = '', emojiClassName = 'text-5xl' }) {
  if (src) {
    return <img src={src} alt="" loading="lazy" className={`object-cover ${className}`} />;
  }
  const gradient = GRADIENTS[hash(seed ?? category) % GRADIENTS.length];
  return (
    <div className={`relative overflow-hidden bg-gradient-to-br ${gradient} ${className}`} aria-hidden="true">
      <div className="absolute -right-6 -bottom-8 size-32 rounded-full bg-white/15" />
      <div className="absolute -left-4 -top-6 size-20 rounded-full bg-white/10" />
      <div className={`absolute inset-0 flex items-center justify-center drop-shadow ${emojiClassName}`}>
        {categoryEmoji(category)}
      </div>
    </div>
  );
}
