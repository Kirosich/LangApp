import { useEffect, useRef, useState } from 'react';

// One card, several pages side by side: swipe sideways (native scroll-snap,
// so it feels like iOS) or tap a dot. Each page brings its own heading.
// The card takes the height of the page on screen, not of the tallest one.
export default function SwipeCards({ pages, className = '' }) {
  const ref = useRef(null);
  const [active, setActive] = useState(0);
  const [height, setHeight] = useState(null);

  useEffect(() => {
    const page = ref.current?.children[active];
    if (!page) return;
    const ro = new ResizeObserver(() => setHeight(page.offsetHeight));
    ro.observe(page);
    return () => ro.disconnect();
  }, [active]);

  function onScroll() {
    const el = ref.current;
    if (!el) return;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    if (i !== active) setActive(i);
  }

  function go(i) {
    const el = ref.current;
    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: 'smooth' });
  }

  return (
    <div className={className}>
      <div
        ref={ref}
        onScroll={onScroll}
        style={height ? { height } : undefined}
        className="flex items-start snap-x transition-[height] duration-200 motion-reduce:transition-none snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {pages.map((page, i) => (
          <div key={i} className="w-full shrink-0 snap-center snap-always px-0.5" aria-hidden={i !== active}>
            {page}
          </div>
        ))}
      </div>
      <div className="mt-3 flex justify-center gap-2">
        {pages.map((_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => go(i)}
            aria-label={`Страница ${i + 1} из ${pages.length}`}
            aria-current={i === active}
            className={`h-2 rounded-full transition-all motion-reduce:transition-none ${i === active ? 'w-5 bg-indigo-400' : 'w-2 bg-neutral-700'}`}
          />
        ))}
      </div>
    </div>
  );
}
