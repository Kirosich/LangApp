// Shared status-chip look: before this, the same visual pattern
// (small rounded pill) appeared with three different text sizes
// (text-[10px], text-[11px], text-xs) across the app. This is not for
// the two on-image banner badges in TheoryTopic.jsx (bg-white/20,
// bg-emerald-500/80) — those need extra opacity for contrast against a
// photo and are a genuinely different context.
const TONE = {
  neutral: 'bg-neutral-800 text-neutral-400',
  emerald: 'bg-emerald-500/20 text-emerald-400',
  amber: 'bg-amber-500/20 text-amber-400',
  red: 'bg-red-500/20 text-red-400'
};

export default function Badge({ tone = 'neutral', className = '', children }) {
  return <span className={`text-[11px] rounded-full px-2 py-0.5 ${TONE[tone]} ${className}`}>{children}</span>;
}
