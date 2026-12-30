// Original, synthesized micro-feedback. No external sound assets or music.
// Keep this separate from pronunciation (Web Speech). Nothing plays on load.
const CUES = Object.freeze({
  tap: { length: 0.055, notes: [[0, 720, 0.055, 0.28]] },
  flip: { length: 0.09, notes: [[0, 392, 0.07, 0.38], [0.02, 587.33, 0.07, 0.32]] },
  hint: { length: 0.15, notes: [[0, 784, 0.12, 0.43], [0.045, 1046.5, 0.105, 0.3]] },
  next: { length: 0.075, notes: [[0, 659.25, 0.065, 0.38], [0.024, 880, 0.051, 0.22]] },
  rateAgain: { length: 0.13, notes: [[0, 440, 0.13, 0.45]] },
  rateHard: { length: 0.16, notes: [[0, 523.25, 0.12, 0.48], [0.045, 587.33, 0.115, 0.3]] },
  rateGood: { length: 0.19, notes: [[0, 659.25, 0.15, 0.55], [0.05, 987.77, 0.14, 0.38]] },
  rateEasy: { length: 0.26, notes: [[0, 783.99, 0.15, 0.56], [0.055, 1174.66, 0.18, 0.43], [0.115, 1567.98, 0.145, 0.24]] },
  correct: { length: 0.115, notes: [[0, 880, 0.085, 0.62], [0.035, 1174.66, 0.075, 0.25]] },
  retry: { length: 0.125, notes: [[0, 493.88, 0.115, 0.45], [0.025, 440, 0.09, 0.18]] },
  complete: { length: 0.34, notes: [[0, 587.33, 0.20, 0.56], [0.07, 880, 0.23, 0.46], [0.15, 1174.66, 0.19, 0.26]] },
  goal: { length: 0.54, notes: [[0, 659.25, 0.25, 0.56], [0.085, 987.77, 0.29, 0.48], [0.18, 1318.51, 0.36, 0.36]] },
  notification: { length: 0.18, notes: [[0, 784, 0.15, 0.52], [0.05, 1046.5, 0.13, 0.32]] },
  achievement: { length: 0.52, notes: [[0, 587.33, 0.22, 0.52], [0.08, 880, 0.25, 0.45], [0.16, 1318.51, 0.36, 0.42]] },
  // Two short, inharmonic metallic impacts evoke a playful duel invitation.
  duel: { length: 0.37, notes: [[0, 746, 0.19, 0.32], [0.0, 1327, 0.18, 0.4], [0.0, 2231, 0.12, 0.33], [0.075, 913, 0.25, 0.28], [0.075, 1597, 0.27, 0.34], [0.075, 2723, 0.19, 0.23]] },
  summary: { length: 0.76, notes: [[0, 587.33, 0.29, 0.56], [0.09, 880, 0.36, 0.52], [0.20, 1174.66, 0.42, 0.40], [0.29, 1567.98, 0.47, 0.24], [0.29, 587.33, 0.40, 0.18]] },
});
export const CUE_NAMES = Object.freeze(Object.keys(CUES));
export const SOUND_KEY = 'langapp.ui-sounds.v1';
const TAU = 2 * Math.PI;
const LEVEL = 0.24;
const COOLDOWN = 80;

// Rounded transient and a light glass overtone. Same samples in preview and app.
export function renderCue(name, sampleRate = 48000) {
  const spec = CUES[name];
  if (!Object.hasOwn(CUES, name)) throw new RangeError('Unknown UI cue');
  const samples = new Float32Array(Math.ceil(spec.length * sampleRate));
  for (const [offset, hz, duration, amplitude] of spec.notes) {
    const start = Math.round(offset * sampleRate);
    const size = Math.min(samples.length - start, Math.round(duration * sampleRate));
    for (let i = 0; i < size; i++) {
      const t = i / sampleRate;
      const attack = Math.min(1, t / 0.008);
      const release = Math.min(1, (size - 1 - i) / (0.025 * sampleRate));
      const env = attack * release * Math.exp(-4.8 * t / duration);
      const fundamental = Math.sin(TAU * hz * t);
      const sparkle = 0.16 * Math.exp(-20 * t / duration) * Math.sin(TAU * hz * 2.37 * t);
      samples[start + i] += LEVEL * amplitude * env * (fundamental + sparkle);
    }
  }
  if(name==='duel') {
    // Deterministic, tiny filtered noise bursts for the initial metallic clink.
    let seed=0x52a17;
    for(const offset of [0,0.075]) {
      let previous=0;
      const start=Math.round(offset*sampleRate), size=Math.round(.043*sampleRate);
      for(let i=0;i<size;i++) {
        seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
        const noise=((seed>>>0)/4294967295)*2-1;
        const high=noise-previous*.75;previous=noise;
        const t=i/sampleRate, envelope=Math.min(1,t/.002)*Math.min(1,(size-1-i)/(.009*sampleRate))*Math.exp(-t/.011);
        samples[start+i]+=0.038*high*envelope;
      }
    }
    for(let i=0;i<samples.length;i++) samples[i]*=.82;
  }
  return samples;
}

export function createSoundEngine({ getWindow = () => typeof window === 'undefined' ? undefined : window, getDocument = () => typeof document === 'undefined' ? undefined : document } = {}) {
  let ctx, gain, source, resumePromise;
  let enabled;
  let lastTime = -Infinity;
  let intent = 0;
  let interaction = 0;
  let summaryUntil = -Infinity;
  let lastCue = null;
  let lastCueUntil = -Infinity;
  const cache = new Map();
  const w = () => getWindow();
  const d = () => getDocument();
  function isEnabled() {
    if (enabled !== undefined) return enabled;
    try { enabled = w()?.localStorage?.getItem(SOUND_KEY) !== 'off'; } catch { enabled = true; }
    return enabled;
  }
  function stop() {
    intent += 1;
    interaction += 1;
    if (!source) return;
    const previous = source;
    source = undefined;
    try { previous.stop(); previous.disconnect(); } catch { /* already ended */ }
  }
  function setEnabled(value) {
    enabled = Boolean(value);
    try { w()?.localStorage?.setItem(SOUND_KEY, enabled ? 'on' : 'off'); } catch { /* private mode */ }
    if (!enabled) stop();
    return enabled;
  }
  function unlock() {
    if (!isEnabled() || d()?.hidden) return Promise.resolve(false);
    try {
      if (!ctx) {
        const Ctor = w()?.AudioContext || w()?.webkitAudioContext;
        if (!Ctor) return Promise.resolve(false);
        ctx = new Ctor();
        gain = ctx.createGain();
        gain.connect(ctx.destination);
      }
      if (ctx.state === 'running') return Promise.resolve(true);
      if (!resumePromise) {
        // Safari/Chrome only permit initial playback after a user gesture.
        resumePromise = Promise.resolve(ctx.resume()).then(() => ctx.state === 'running', () => false).finally(() => { resumePromise = undefined; });
      }
      return resumePromise;
    } catch { return Promise.resolve(false); }
  }
  function play(name, { gesture = false } = {}) {
    interaction += 1;
    if (!Object.hasOwn(CUES, name) || !isEnabled() || d()?.hidden) return false;
    if (w()?.speechSynthesis?.speaking || w()?.speechSynthesis?.pending) return false;
    // An already unlocked context remains reusable for asynchronous result callbacks.
    if (ctx?.state !== 'running') {
      if (gesture) {
        const pending = ++intent;
        const expires = Date.now() + 250;
        void unlock().then(ok => { if (ok && pending === intent && Date.now() < expires) play(name); });
      }
      return false;
    }
    try {
      const now = ctx.currentTime * 1000;
      if (name !== 'summary' && name !== 'duel' && now < summaryUntil) return false;
      if (name === 'tap' && lastCue !== 'tap' && now < lastCueUntil) return false;
      if ((name === 'complete' || name === 'goal') && lastCue?.startsWith('rate') && now < lastCueUntil) {
        const revision = interaction;
        setTimeout(() => { if (revision === interaction) play(name); }, Math.ceil(lastCueUntil - now) + 5);
        return false;
      }
      if (now - lastTime < COOLDOWN && ['correct', 'retry'].includes(lastCue) && ['correct', 'retry'].includes(name)) return false;
      let buffer = cache.get(name);
      if (!buffer) {
        const sound = renderCue(name, ctx.sampleRate);
        buffer = ctx.createBuffer(1, sound.length, ctx.sampleRate);
        buffer.copyToChannel(sound, 0);
        cache.set(name, buffer);
      }
      stop(); // never stack feedback sounds; a completion supersedes a click
      const next = ctx.createBufferSource();
      next.buffer = buffer;
      next.connect(gain);
      next.onended = () => { if (source === next) source = undefined; try { next.disconnect(); } catch { /* ended */ } };
      source = next;
      next.start();
      lastTime = now;
      lastCue = name;
      lastCueUntil = now + CUES[name].length * 1000;
      if (name === 'summary') summaryUntil = now + CUES.summary.length * 1000;
      return true;
    } catch { return false; }
  }
  function install() {
    const doc = d();
    if (!doc?.addEventListener) return () => {};
    const gesture = (e) => { if (e.isTrusted !== false) void unlock(); };
    const visibility = () => { if (doc.hidden) stop(); };
    // A graceful tap for every usable control. A semantic cue requested by
    // its click handler replaces this fallback, never plays twice. Delaying
    // one task also lets a pronunciation handler start before we decide.
    const click = (e) => {
      if (e.isTrusted === false || !isEnabled()) return;
      const target = e.target?.closest?.('button, a[href], [role=button], [role=tab], input[type=checkbox], input[type=radio], select, summary');
      if (!target || target.disabled || target.closest('[aria-disabled=true], [inert], [data-ui-silent]')) return;
      const revision = interaction;
      void unlock();
      setTimeout(() => {
        if (interaction === revision) play('tap', { gesture: true });
      }, 0);
    };
    // pointerup supports touch; keydown covers keyboards. No autoplay cue.
    doc.addEventListener('pointerup', gesture, true);
    doc.addEventListener('click', click, true);
    doc.addEventListener('keydown', gesture, true);
    doc.addEventListener('visibilitychange', visibility);
    return () => {
      doc.removeEventListener('pointerup', gesture, true);
      doc.removeEventListener('click', click, true);
      doc.removeEventListener('keydown', gesture, true);
      doc.removeEventListener('visibilitychange', visibility);
      stop();
    };
  }
  return { isEnabled, setEnabled, play, unlock, stop, install };
}
export const uiSounds = createSoundEngine();
export const playAnswerSound = (correct) => typeof correct === 'boolean' && uiSounds.play(correct ? 'correct' : 'retry', { gesture: true });

export const playUiCue = (name) => uiSounds.play(name, { gesture: true });
export const playRatingSound = (quality) => playUiCue(({ 1: 'rateAgain', 3: 'rateHard', 4: 'rateGood', 5: 'rateEasy' })[quality] || 'tap');

export function notificationCue(items) {
  if(items.some(n=>n.kind==='duel')) return 'duel';
  if(items.some(n=>n.kind==='badge'||n.kind==='level'||n.kind==='duel_result')) return 'achievement';
  return items.length?'notification':null;
}
