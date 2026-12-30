import test from 'node:test';
import assert from 'node:assert/strict';
import { createVoiceVolumePreference, VOICE_VOLUME_KEY, DEFAULT_VOICE_VOLUME } from '../src/utils/voiceVolume.mjs';

test('pronunciation volume defaults to 30 percent, persists separately, clamps invalid inputs', () => {
  const values = new Map([['langapp.ui-sounds.v1','off']]);
  const storage = { getItem: k => values.get(k) ?? null, setItem: (k,v) => values.set(k,v) };
  const preference = createVoiceVolumePreference(() => storage);
  assert.equal(preference.get(), 30);
  assert.equal(preference.set(45), 45);
  assert.equal(values.get(VOICE_VOLUME_KEY), '45');
  assert.equal(createVoiceVolumePreference(() => storage).get(), 45);
  assert.equal(values.get('langapp.ui-sounds.v1'), 'off');
  assert.equal(preference.set(1000), 100);
  assert.equal(preference.set(-10), 10);
  assert.equal(preference.set('bad'), DEFAULT_VOICE_VOLUME);
});
test('private storage fallback is usable and keeps preference in the current tab', () => {
  const preference = createVoiceVolumePreference(() => { throw Error('storage unavailable'); });
  assert.equal(preference.get(), 30);
  assert.equal(preference.set(25), 25);
  assert.equal(preference.get(), 25);
});
