import { Link } from 'react-router-dom';

// Square tiles with a line icon and a short name (2026-12-18 redesign) --
// Обучение and Dictionary. Odd count: the last tile spans the row as a
// flat strip. `href` (not `to`) for pages outside the SPA router.
export default function TileGrid({ tiles }) {
  return (
    <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
      {tiles.map((t, i) => {
        const wide = tiles.length % 2 === 1 && i === tiles.length - 1;
        const cls = `rounded-[22px] border border-neutral-800 bg-neutral-900 p-4 transition hover:border-neutral-700 active:scale-[0.97] motion-reduce:transition-none ${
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
  );
}
