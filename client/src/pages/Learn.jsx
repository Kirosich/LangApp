import { Link } from 'react-router-dom';
import { GlobeIcon, PenIcon, CalendarIcon, BookIcon, GrammarIcon, TrophyIcon, MusicIcon } from '../components/icons';

// Обучение hub. 2026-12-18 redesign: a 2×2 grid of square tiles -- icon
// and a short English name, no descriptions -- instead of a list of cards
// with a line of text each (one look at the screen, one tap). Same
// destinations as before. With an odd number of tiles the last one spans
// the row as a flat strip. Guitarism is a separate static page outside
// the SPA router, hence a plain <a> for it.
const TILES = [
  { to: '/challenges', label: 'Real life', Icon: GlobeIcon, tone: 'text-sky-400 bg-sky-500/15' },
  { to: '/writing', label: 'Writing', Icon: PenIcon, tone: 'text-violet-400 bg-violet-500/15' },
  { to: '/theory?tab=plan', label: 'My plan', Icon: CalendarIcon, tone: 'text-orange-400 bg-orange-500/15' },
  { to: '/learn/vocabulary', label: 'Dictionary', Icon: BookIcon, tone: 'text-emerald-400 bg-emerald-500/15' },
  { to: '/theory', label: 'Grammar', Icon: GrammarIcon, tone: 'text-pink-400 bg-pink-500/15' },
  { to: '/learn/exams', label: 'Exams', Icon: TrophyIcon, tone: 'text-amber-400 bg-amber-500/15' },
  { href: '/guitarism/', label: 'Guitar', Icon: MusicIcon, tone: 'text-rose-400 bg-rose-500/15' }
];

export default function Learn() {
  return (
    <div className="px-5 pt-7 pb-6 max-w-lg mx-auto lg:max-w-3xl lg:p-6">
      <h1 className="text-3xl font-bold tracking-tight mb-5">Обучение</h1>
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        {TILES.map((t, i) => {
          const wide = TILES.length % 2 === 1 && i === TILES.length - 1;
          const cls = `group rounded-[22px] border border-neutral-800 bg-neutral-900 p-4 transition hover:border-neutral-700 active:scale-[0.97] motion-reduce:transition-none ${
            wide
              ? 'col-span-2 flex items-center gap-4 lg:col-span-1 lg:aspect-square lg:flex-col lg:items-start lg:justify-between'
              : 'aspect-square flex flex-col items-start justify-between'
          }`;
          const body = (
            <>
              <span className={`flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-2xl ${t.tone}`}>
                <t.Icon size={28} />
              </span>
              <span className="text-lg font-semibold tracking-tight">{t.label}</span>
            </>
          );
          return t.href ? (
            <a key={t.label} href={t.href} className={cls}>
              {body}
            </a>
          ) : (
            <Link key={t.label} to={t.to} className={cls}>
              {body}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
