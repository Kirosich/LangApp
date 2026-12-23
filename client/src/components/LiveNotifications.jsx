import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';

const POLL_MS = 8000;
const SHOW_MS = 9000;

// Friend events on the site in (near) real time (2026-12-23): polls
// /api/notifications while the tab is visible and pops new ones up at the
// top; tap to open. Also fires a `langapp:notification` window event so an
// open page (a duel waiting for the friend, the friends list) can refresh.
export default function LiveNotifications() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);

  useEffect(() => {
    let timer;
    let stopped = false;
    async function poll() {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        try {
          // Nothing to pop up about the page you're already on (the page
          // itself refreshes on the event below).
          const all = await api.getNotifications();
          const fresh = all.filter((n) => n.path !== window.location.pathname);
          if (all.length) window.dispatchEvent(new CustomEvent('langapp:notification', { detail: all }));
          if (fresh.length) {
            setItems((cur) => [...cur, ...fresh].slice(-3));
            fresh.forEach((n) => setTimeout(() => setItems((cur) => cur.filter((x) => x.id !== n.id)), SHOW_MS));
          }
        } catch {
          /* offline or logged out -- try again next tick */
        }
      }
      if (!stopped) timer = setTimeout(poll, POLL_MS);
    }
    poll();
    const onVisible = () => document.visibilityState === 'visible' && (clearTimeout(timer), poll());
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  if (!items.length) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-50 flex flex-col items-center gap-2 px-4" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
      {items.map((n) => (
        <button
          key={n.id}
          onClick={() => {
            setItems((cur) => cur.filter((x) => x.id !== n.id));
            if (n.path) navigate(n.path);
          }}
          className="pointer-events-auto w-full max-w-md rounded-2xl border border-indigo-500/40 bg-neutral-900/95 px-4 py-3 text-left text-sm shadow-xl backdrop-blur whitespace-pre-line animate-[fadein_.2s_ease-out]"
        >
          {n.text}
          {n.path && <span className="mt-1 block text-xs text-indigo-400">Открыть ›</span>}
        </button>
      ))}
    </div>
  );
}
