// A friend's avatar (2026-12-23): their chosen emoji, or the first letter
// of the name, on their accent colour. Class names are spelled out in full
// so Tailwind keeps them.
export const COLOR_CLASSES = {
  indigo: { soft: 'bg-indigo-500/15 text-indigo-400', ring: 'ring-indigo-500/60', solid: 'bg-indigo-500' },
  teal: { soft: 'bg-teal-500/15 text-teal-400', ring: 'ring-teal-500/60', solid: 'bg-teal-500' },
  rose: { soft: 'bg-rose-500/15 text-rose-400', ring: 'ring-rose-500/60', solid: 'bg-rose-500' },
  amber: { soft: 'bg-amber-500/15 text-amber-400', ring: 'ring-amber-500/60', solid: 'bg-amber-500' },
  emerald: { soft: 'bg-emerald-500/15 text-emerald-400', ring: 'ring-emerald-500/60', solid: 'bg-emerald-500' },
  violet: { soft: 'bg-violet-500/15 text-violet-400', ring: 'ring-violet-500/60', solid: 'bg-violet-500' },
  sky: { soft: 'bg-sky-500/15 text-sky-400', ring: 'ring-sky-500/60', solid: 'bg-sky-500' },
  gold: { soft: 'bg-yellow-400/15 text-yellow-400', ring: 'ring-yellow-400/70', solid: 'bg-yellow-400' },
};

const SIZES = {
  sm: 'h-7 w-7 text-sm',
  md: 'h-10 w-10 text-base',
  lg: 'h-20 w-20 text-4xl ring-2',
};

export default function Avatar({ name = '?', avatar, color, size = 'md' }) {
  const c = COLOR_CLASSES[color] || COLOR_CLASSES.indigo;
  return (
    <span className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold ${c.soft} ${size === 'lg' ? c.ring : ''} ${SIZES[size]}`}>
      {avatar || (name[0] || '?').toUpperCase()}
    </span>
  );
}
