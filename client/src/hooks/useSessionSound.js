import { useEffect, useRef } from 'react';
import { api } from '../api/client';
import { uiSounds } from '../utils/uiSounds.mjs';

const day = () => new Date().toISOString().slice(0, 10);
const snapshot = (language) => {
  const date = day();
  return api.getQuests(language).then(result => ({ date, daily: result.daily }), () => null);
};
export function newlyDone(before, after) {
  if (!before || !after || before.date !== after.date || !Array.isArray(before.daily) || !Array.isArray(after.daily)) return false;
  return after.daily.some(q => q.done === true && before.daily.some(p => p.code === q.code && p.goal === q.goal && p.done === false));
}
// The start baseline is silent; only explicit successful completion can play.
export function useSessionSound(language) {
  const baseline = useRef(null);
  const generation = useRef(0);
  const timer = useRef(null);
  useEffect(() => () => { generation.current += 1; clearTimeout(timer.current); }, [language]);
  function begin() {
    clearTimeout(timer.current);
    generation.current += 1;
    baseline.current = uiSounds.isEnabled() ? snapshot(language) : null;
  }
  function finish(endPromise, cue = 'complete') {
    const id = ++generation.current;
    const before = baseline.current;
    baseline.current = null;
    if (!uiSounds.isEnabled()) return;
    let played = false;
    function play(name) {
      if (played || generation.current !== id) return;
      played = true;
      clearTimeout(timer.current);
      uiSounds.play(name);
    }
    // Fast fallback: a slow/unavailable server must not hold up feedback.
    timer.current = setTimeout(() => play(cue), 300);
    if (!before || !endPromise) { play(cue); return; }
    Promise.resolve(endPromise).then(async result => {
      if (!result || played || generation.current !== id) { play(cue); return; }
      const after = await snapshot(language);
      const previous = await before;
      play(newlyDone(previous, after) ? 'goal' : cue);
    }, () => play(cue));
  }
  function cancel() {
    generation.current += 1;
    clearTimeout(timer.current);
    baseline.current = null;
  }
  return { begin, finish, cancel };
}
