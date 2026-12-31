import { useLayoutEffect, useRef, useState } from 'react';

// A deterministic pager rather than a horizontal native scroll container.
// iOS can leave scroll-snap between pages as charts and the viewport resize.
// Page position now depends only on the selected index; a gesture can preview
// a drag, but releasing/cancelling always returns to a full page.
export default function SwipeCards({ pages, className = '' }) {
  const viewport = useRef(null);
  const track = useRef(null);
  const gesture = useRef(null);
  const suppressClick = useRef(false);
  const [active, setActive] = useState(0);
  const [height, setHeight] = useState(null);
  const [drag, setDrag] = useState(0);
  const [dragging, setDragging] = useState(false);

  useLayoutEffect(() => {
    const page = track.current?.children[active];
    if (!page) return;
    const measure = () => setHeight(Math.ceil(page.getBoundingClientRect().height));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(page);
    return () => ro.disconnect();
  }, [active]);

  function go(i) {
    gesture.current = null;
    setDrag(0);
    setDragging(false);
    setActive(Math.max(0, Math.min(pages.length - 1, i)));
  }

  function start(e) {
    suppressClick.current = false;
    if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return;
    if (!e.isPrimary) return;
    gesture.current = { id: e.pointerId, x: e.clientX, y: e.clientY, horizontal: false };
  }

  function move(e) {
    const g = gesture.current;
    if (!g || e.pointerId !== g.id) return;
    const dx = e.clientX - g.x;
    const dy = e.clientY - g.y;
    if (!g.horizontal) {
      if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) {
        gesture.current = null;
        return; // allow normal vertical page scrolling
      }
      if (Math.abs(dx) < 12 || Math.abs(dx) <= Math.abs(dy)) return;
      g.horizontal = true;
      suppressClick.current = true;
      setDragging(true);
      viewport.current?.setPointerCapture(e.pointerId);
    }
    e.stopPropagation(); // don't scrub the chart while changing pages
    const width = viewport.current?.clientWidth || 1;
    const atEdge = (active === 0 && dx > 0) || (active === pages.length - 1 && dx < 0);
    setDrag(atEdge ? 0 : Math.max(-width, Math.min(width, dx)));
  }

  function finish(e, cancelled = false) {
    const g = gesture.current;
    if (!g || e.pointerId !== g.id) return;
    if (g.horizontal) {
      e.stopPropagation();
      const dx = e.clientX - g.x;
      const threshold = Math.min(70, (viewport.current?.clientWidth || 300) * 0.22);
      if (!cancelled && Math.abs(dx) >= threshold) {
        go(active + (dx < 0 ? 1 : -1));
        return;
      }
    }
    go(active);
  }

  return (
    <div className={className}>
      <div
        ref={viewport}
        data-progress-carousel
        style={{ height: height ?? undefined, touchAction: 'pan-y pinch-zoom' }}
        onPointerDownCapture={start}
        onPointerMoveCapture={move}
        onPointerUpCapture={e => finish(e)}
        onPointerCancelCapture={e => finish(e, true)}
        onLostPointerCapture={e => { if (e.target === viewport.current) finish(e, true); }}
        onClickCapture={e => {
          if (suppressClick.current) {
            suppressClick.current = false;
            e.preventDefault();
            e.stopPropagation();
          }
        }}
        className="overflow-clip transition-[height] duration-200 motion-reduce:transition-none"
      >
        <div
          ref={track}
          data-progress-track
          style={{ transform: `translate3d(calc(${-active * 100}% + ${drag}px), 0, 0)` }}
          className={`flex w-full items-start ${dragging ? '' : 'transition-transform duration-200 ease-out motion-reduce:transition-none'}`}
        >
          {pages.map((page, i) => (
            <div key={i} className="w-full min-w-0 shrink-0 px-0.5" aria-hidden={i !== active} inert={i !== active}>
              {page}
            </div>
          ))}
        </div>
      </div>
      <div className="mt-1 flex justify-center gap-1">
        {pages.map((_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => go(i)}
            aria-label={`Страница ${i + 1} из ${pages.length}`}
            aria-current={i === active}
            className="flex h-8 w-8 items-center justify-center"
          >
            <span className={`h-2 rounded-full transition-all motion-reduce:transition-none ${i === active ? 'w-5 bg-indigo-400' : 'w-2 bg-neutral-700'}`} />
          </button>
        ))}
      </div>
    </div>
  );
}
