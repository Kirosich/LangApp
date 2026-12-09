import { useEffect, useRef } from 'react';
import { api, endSessionOnUnload } from '../api/client';

// How long the tab can stay hidden (phone locked, app backgrounded,
// switched away) before we stop counting it as active study time. Below
// this, a quick notification-check doesn't fragment the session; above
// it, the elapsed wall-clock time would otherwise get counted as study
// minutes even though nothing was happening (started_at/ended_at is a
// plain timestamp diff on the server, no activity tracking there).
//
// The timer alone isn't enough: mobile browsers freeze JS timers while
// the app is backgrounded, so the timeout often never fires and the
// session was closed only on return -- counting the whole gap anyway.
// So we also remember when the tab went hidden and, on return, close the
// session as of that moment (idle_seconds backdates ended_at).
export const HIDDEN_TIMEOUT_MS = 3 * 60 * 1000;

export function idleSecondsSince(hiddenAt) {
  return hiddenAt ? Math.max(0, Math.round((Date.now() - hiddenAt) / 1000)) : 0;
}

export function useStudySession(sessionType, language) {
  const sessionIdRef = useRef(null);
  const countRef = useRef(0);
  const endedRef = useRef(false);
  const hiddenTimerRef = useRef(null);
  const hiddenAtRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    function startSession() {
      endedRef.current = false;
      countRef.current = 0;
      api
        .startSession(sessionType, language)
        .then((res) => {
          if (cancelled) {
            // Effect was already cleaned up (e.g. React StrictMode's dev double-invoke)
            // before this resolved — close the orphaned session immediately.
            api.endSession(res.id, countRef.current).catch(() => {});
          } else {
            sessionIdRef.current = res.id;
          }
        })
        .catch(() => {});
    }

    function endCurrentSession(idleSeconds = 0) {
      if (!endedRef.current && sessionIdRef.current) {
        api.endSession(sessionIdRef.current, countRef.current, null, idleSeconds).catch(() => {});
        endedRef.current = true;
      }
    }

    function clearHiddenTimer() {
      if (hiddenTimerRef.current) {
        clearTimeout(hiddenTimerRef.current);
        hiddenTimerRef.current = null;
      }
    }

    function handleVisibilityChange() {
      if (document.hidden) {
        clearHiddenTimer();
        hiddenAtRef.current = Date.now();
        hiddenTimerRef.current = setTimeout(
          () => endCurrentSession(idleSecondsSince(hiddenAtRef.current)),
          HIDDEN_TIMEOUT_MS
        );
      } else {
        clearHiddenTimer();
        const hiddenAt = hiddenAtRef.current;
        hiddenAtRef.current = null;
        // Timer may never have fired (frozen in background) -- check the
        // actual time away and close the old session as of when it hid.
        if (hiddenAt && Date.now() - hiddenAt >= HIDDEN_TIMEOUT_MS) {
          endCurrentSession(idleSecondsSince(hiddenAt));
        }
        // Was away long enough that the previous session got closed out
        // -- pick back up with a fresh one instead of letting the idle
        // gap silently inflate the old session's minutes.
        if (endedRef.current) startSession();
      }
    }

    function handlePageHide() {
      clearHiddenTimer();
      if (!endedRef.current && sessionIdRef.current) {
        endSessionOnUnload(sessionIdRef.current, countRef.current, null, idleSecondsSince(hiddenAtRef.current));
        endedRef.current = true;
      }
    }

    startSession();
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handlePageHide);

    return () => {
      cancelled = true;
      clearHiddenTimer();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageHide);
      endCurrentSession();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function recordCard() {
    countRef.current += 1;
  }

  async function endNow() {
    if (endedRef.current || !sessionIdRef.current) return null;
    endedRef.current = true;
    try {
      return await api.endSession(sessionIdRef.current, countRef.current);
    } catch {
      return null;
    }
  }

  return { recordCard, endNow };
}
