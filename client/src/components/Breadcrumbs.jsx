import { Link } from 'react-router-dom';

// Shared breadcrumb trail (IA redesign, 2026-09-28) — replaces each
// page's old single "← Назад к X" link. `items` is the full chain from
// the current tab root down to (and including) the current page; every
// item except the last is a link, the last is plain text (current
// location). Pass `null`/omit `to` on any item to render it as plain
// text even mid-chain (e.g. a tab-root crumb with nowhere shorter to go).
export default function Breadcrumbs({ items }) {
  if (!items || items.length === 0) return null;

  return (
    <nav className="flex items-center gap-1.5 text-sm flex-wrap" aria-label="Хлебные крошки">
      {items.map((item, i) => {
        const isLast = i === items.length - 1;
        return (
          <span key={i} className="flex items-center gap-1.5">
            {i > 0 && <span className="text-neutral-700">/</span>}
            {!isLast && item.to ? (
              <Link to={item.to} className="text-neutral-500 hover:text-neutral-300">
                {item.label}
              </Link>
            ) : (
              <span className={isLast ? 'text-neutral-300 font-medium' : 'text-neutral-500'}>{item.label}</span>
            )}
          </span>
        );
      })}
    </nav>
  );
}
