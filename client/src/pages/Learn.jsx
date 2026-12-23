import TileGrid from '../components/TileGrid';
import { GlobeIcon, PenIcon, UsersIcon, BookIcon, GrammarIcon, TrophyIcon, MusicIcon } from '../components/icons';

// Обучение hub. 2026-12-18 redesign: square tiles -- icon and a short
// English name, no descriptions -- instead of a list of cards with a line
// of text each. «Мой план» (the 20-hour plan) hidden 2026-12-19 at the
// user's request as outdated -- its route and data are left in place.
const TILES = [
  { to: '/challenges', label: 'Real life', Icon: GlobeIcon, tone: 'text-sky-400 bg-sky-500/15' },
  { to: '/writing', label: 'Writing', Icon: PenIcon, tone: 'text-violet-400 bg-violet-500/15' },
  { to: '/friends', label: 'Friends', Icon: UsersIcon, tone: 'text-teal-400 bg-teal-500/15' },
  { to: '/learn/vocabulary', label: 'Dictionary', Icon: BookIcon, tone: 'text-emerald-400 bg-emerald-500/15' },
  { to: '/theory', label: 'Grammar', Icon: GrammarIcon, tone: 'text-pink-400 bg-pink-500/15' },
  { to: '/learn/exams', label: 'Exams', Icon: TrophyIcon, tone: 'text-amber-400 bg-amber-500/15' },
  { href: '/guitarism/', label: 'Guitar', Icon: MusicIcon, tone: 'text-rose-400 bg-rose-500/15' }
];

export default function Learn() {
  return (
    <div className="px-5 pt-7 pb-6 max-w-lg mx-auto lg:max-w-3xl lg:p-6">
      <h1 className="text-3xl font-bold tracking-tight mb-5">Обучение</h1>
      <TileGrid tiles={TILES} />
    </div>
  );
}
