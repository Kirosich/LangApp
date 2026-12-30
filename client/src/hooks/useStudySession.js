import { useEffect, useRef } from 'react';
import { api, endSessionOnUnload, getStoredCredentials } from '../api/client';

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

export function useStudySession(sessionType, language, { enabled = true } = {}) {
  const currentRef = useRef(null);
  const finishedRef = useRef(false);
  const hiddenTimerRef = useRef(null);
  const hiddenAtRef = useRef(null);

  // A request belongs to its own session object: a slow response from an old
  // session cannot overwrite the new ID or accidentally use its counters.
  function end(session, idleSeconds = 0, unload = false) {
    if (!session || session.ended) return Promise.resolve(null);
    session.ended = true;
    const { count, correct } = session;
    // Session IDs are local to each account's database. Never complete one
    // account's pending session using the credentials of the next login.
    if (!session.credentials || getStoredCredentials() !== session.credentials) return Promise.resolve(null);
    if (unload && session.id) {
      endSessionOnUnload(session.id, count, correct, idleSeconds);
      return Promise.resolve(null);
    }
    return (session.id ? Promise.resolve(session.id) : session.promise)
      .then(id => id && getStoredCredentials() === session.credentials ? api.endSession(id, count, correct, idleSeconds) : null)
      .catch(() => null);
  }

  useEffect(() => {
    if (!enabled) return;
    finishedRef.current = false;
    hiddenAtRef.current = null;
    const credentials = getStoredCredentials();

    function startSession() {
      if (!credentials || getStoredCredentials() !== credentials) return;
      const session = { id:null, count:0, correct:null, ended:false, promise:null, credentials };
      currentRef.current = session;
      session.promise = api.startSession(sessionType,language).then(res => {
        session.id = res.id;
        return res.id;
      }).catch(() => null);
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
          () => end(currentRef.current,idleSecondsSince(hiddenAtRef.current)),
          HIDDEN_TIMEOUT_MS
        );
      } else {
        clearHiddenTimer();
        const hiddenAt = hiddenAtRef.current;
        hiddenAtRef.current = null;
        if (hiddenAt && Date.now() - hiddenAt >= HIDDEN_TIMEOUT_MS) {
          end(currentRef.current,idleSecondsSince(hiddenAt));
        }
        if (currentRef.current?.ended && !finishedRef.current) startSession();
      }
    }
    function handlePageHide() {
      clearHiddenTimer();
      end(currentRef.current,idleSecondsSince(hiddenAtRef.current),true);
    }
    startSession();
    document.addEventListener('visibilitychange',handleVisibilityChange);
    window.addEventListener('pagehide',handlePageHide);
    return () => {
      clearHiddenTimer();
      document.removeEventListener('visibilitychange',handleVisibilityChange);
      window.removeEventListener('pagehide',handlePageHide);
      end(currentRef.current,idleSecondsSince(hiddenAtRef.current));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled,sessionType,language]);

  function recordCard(isCorrect) {
    const session=currentRef.current;
    if(!session||session.ended||getStoredCredentials()!==session.credentials)return;
    session.count += 1;
    if (typeof isCorrect === 'boolean') session.correct=(session.correct??0)+(isCorrect?1:0);
  }
  function endNow() {
    finishedRef.current = true;
    return end(currentRef.current,idleSecondsSince(hiddenAtRef.current));
  }
  return { recordCard, endNow };
}
