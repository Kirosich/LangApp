import Breadcrumbs from '../components/Breadcrumbs';
import TileGrid from '../components/TileGrid';
import { BookIcon, ZapIcon, ListCheckIcon, ChatIcon, DocIcon, CardsIcon } from '../components/icons';

// Dictionary (Обучение → Dictionary): every way to practise vocabulary, as
// tiles like Обучение (2026-12-18 redesign). «Все карточки» (the deck
// browser) moved here from the bottom nav: browsing the deck is occasional,
// not a daily destination of its own. «Фильмы» (/media) hidden 2026-12-29
// at the user's request, «пока» -- route and data left in place.
const TILES = [
  { to: '/study', label: 'Учить', Icon: BookIcon, tone: 'text-indigo-400 bg-indigo-500/15' },
  { to: '/learn/leech-drill', label: 'Добивка', Icon: ZapIcon, tone: 'text-orange-400 bg-orange-500/15' },
  { to: '/quiz', label: 'Упражнения', Icon: ListCheckIcon, tone: 'text-emerald-400 bg-emerald-500/15' },
  { to: '/theory?tab=dialogues', label: 'Диалоги', Icon: ChatIcon, tone: 'text-sky-400 bg-sky-500/15' },
  { to: '/theory?tab=reading', label: 'Чтение', Icon: DocIcon, tone: 'text-violet-400 bg-violet-500/15' },
  { to: '/browse', label: 'Все карточки', Icon: CardsIcon, tone: 'text-neutral-300 bg-neutral-500/15' }
];

export default function LearnVocabulary() {
  return (
    <div className="px-5 pt-4 pb-6 max-w-lg mx-auto lg:max-w-3xl lg:p-6">
      <Breadcrumbs items={[{ label: 'Обучение', to: '/learn' }, { label: 'Dictionary' }]} />
      <h1 className="text-3xl font-bold tracking-tight mt-3 mb-5">Dictionary</h1>
      <TileGrid tiles={TILES} />
    </div>
  );
}
