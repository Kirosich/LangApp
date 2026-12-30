import test from 'node:test';
import assert from 'node:assert/strict';
import { renderCue, CUE_NAMES, SOUND_KEY, createSoundEngine, notificationCue } from '../src/utils/uiSounds.mjs';

test('all sixteen cues are short, soft, deterministic, finite and click-free at boundaries', () => {
  assert.equal(CUE_NAMES.length, 16);
  for (const cue of CUE_NAMES) {
    const samples = renderCue(cue);
    assert.ok(samples.length >= 2400 && samples.length <= 38400);
    assert.ok(samples.every(Number.isFinite));
    assert.ok(Math.max(...samples.map(Math.abs)) > 0.02 && Math.max(...samples.map(Math.abs)) < 0.18);
    assert.equal(samples[0], 0);
    assert.ok(Math.abs(samples.at(-1)) < 0.00001);
    assert.deepEqual(samples, renderCue(cue));
  }
  assert.throws(() => renderCue('constructor'), RangeError);
});
function fixture() {
  const storage = new Map();
  const starts = [], stops = [];
  let context;
  const doc = { hidden: false, addEventListener() {}, removeEventListener() {} };
  const win = { localStorage: { getItem: k => storage.get(k), setItem: (k,v) => storage.set(k,v) }, speechSynthesis: { speaking: false }, AudioContext: class {
    constructor() { context = this; this.state = 'suspended'; this.sampleRate = 48000; this.currentTime = 1; }
    async resume() { this.state = 'running'; }
    createGain() { return { connect() {} }; }
    createBuffer(_channels, length) { return { length, copyToChannel() {} }; }
    createBufferSource() { return { connect() {}, disconnect() {}, start() { starts.push(this); }, stop() { stops.push(this); } }; }
  } };
  const engine = createSoundEngine({ getWindow: () => win, getDocument: () => doc });
  return { engine, doc, win, storage, starts, stops, context: () => context };
}
test('no autoplay; unlock is silent; answer and completion do not overlap', async () => {
  const f = fixture();
  assert.equal(f.engine.play('correct'), false);
  assert.equal(f.context(), undefined);
  assert.equal(await f.engine.unlock(), true);
  assert.equal(f.starts.length, 0);
  assert.equal(f.engine.play('correct'), true);
  assert.equal(f.engine.play('retry'), false);
  assert.equal(f.engine.play('complete'), true);
  assert.equal(f.stops.length, 1);
  assert.equal(f.starts.length, 2);
});
test('mute persists, stops active sound and remains independent of speech', async () => {
  const f = fixture();
  await f.engine.unlock();
  f.engine.play('correct');
  f.engine.setEnabled(false);
  assert.equal(f.stops.length, 1);
  assert.equal(f.storage.get(SOUND_KEY), 'off');
  assert.equal(f.engine.play('summary'), false);
  const other = createSoundEngine({ getWindow: () => f.win, getDocument: () => f.doc });
  assert.equal(other.isEnabled(), false);
  f.engine.setEnabled(true);
  f.win.speechSynthesis.speaking = true;
  assert.equal(f.engine.play('goal'), false);
  f.win.speechSynthesis.speaking = false;
  f.doc.hidden = true;
  assert.equal(f.engine.play('summary'), false);
});
test('unsupported audio and private storage do not throw', async () => {
  const engine = createSoundEngine({ getWindow: () => ({ get localStorage() { throw Error(); } }), getDocument: () => ({}) });
  assert.equal(engine.isEnabled(), true);
  assert.equal(await engine.unlock(), false);
  assert.equal(engine.play('correct'), false);
  assert.equal(engine.setEnabled(false), false);
});

test('a duel takes precedence over achievements and general notifications in a batch',()=>{
  assert.equal(notificationCue([{kind:'badge'},{kind:'duel'}]),'duel');
  assert.equal(notificationCue([{kind:'friend'},{kind:'level'}]),'achievement');
  assert.equal(notificationCue([{kind:'comment'}]),'notification');
  assert.equal(notificationCue([]),null);
});
