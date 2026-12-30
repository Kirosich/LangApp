// Original, synthesized micro-feedback. No external sound assets or music.
// Keep this separate from pronunciation (Web Speech). Nothing plays on load.
const CUES = Object.freeze({
  correct: { length: 0.115, notes: [[0, 880, 0.085, 0.62], [0.035, 1174.66, 0.075, 0.25]] },
  retry: { length: 0.125, notes: [[0, 493.88, 0.115, 0.45], [0.025, 440, 0.09, 0.18]] },
  complete: { length: 0.27, notes: [[0, 587.33, 0.19, 0.5], [0.075, 880, 0.19, 0.4]] },
  goal: { length: 0.40, notes: [[0, 659.25, 0.21, 0.43], [0.080, 880, 0.24, 0.36], [0.16, 1174.66, 0.24, 0.3]] },
  summary: { length: 0.58, notes: [[0, 587.33, 0.28, 0.44], [0.10, 880, 0.34, 0.38], [0.22, 1318.51, 0.36, 0.24]] },
});
export const CUE_NAMES = Object.freeze(Object.keys(CUES));
export const SOUND_KEY = 'langapp.ui-sounds.v1';
const TAU = 2 * Math.PI;
const LEVEL = 0.15;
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
  return samples;
}

export function createSoundEngine({ getWindow = () => typeof window === 'undefined' ? undefined : window, getDocument = () => typeof document === 'undefined' ? undefined : document } = {}) {
  let ctx, gain, source, resumePromise;
  let enabled;
  let lastTime = -Infinity;
  let intent = 0;
  let summaryUntil = -Infinity;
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
      if (name !== 'summary' && now < summaryUntil) return false;
      if (now - lastTime < COOLDOWN && (name === 'correct' || name === 'retry')) return false;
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
      if (name === 'summary') summaryUntil = now + CUES.summary.length * 1000;
      return true;
    } catch { return false; }
  }
  function install() {
    const doc = d();
    if (!doc?.addEventListener) return () => {};
    const gesture = (e) => { if (e.isTrusted !== false) void unlock(); };
    const visibility = () => { if (doc.hidden) stop(); };
    // pointerup supports touch; keydown covers keyboards. No autoplay cue.
    doc.addEventListener('pointerup', gesture, true);
    doc.addEventListener('keydown', gesture, true);
    doc.addEventListener('visibilitychange', visibility);
    return () => {
      doc.removeEventListener('pointerup', gesture, true);
      doc.removeEventListener('keydown', gesture, true);
      doc.removeEventListener('visibilitychange', visibility);
      stop();
    };
  }
  return { isEnabled, setEnabled, play, unlock, stop, install };
}
export const uiSounds = createSoundEngine();
export const playAnswerSound = (correct) => typeof correct === 'boolean' && uiSounds.play(correct ? 'correct' : 'retry', { gesture: true });
