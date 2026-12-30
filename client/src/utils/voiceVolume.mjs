// Pronunciation volume is independent of Web Audio feedback and device volume.
export const VOICE_VOLUME_KEY = 'langapp.voice-volume.v1';
export const DEFAULT_VOICE_VOLUME = 30;
export const MIN_VOICE_VOLUME = 10;
export const MAX_VOICE_VOLUME = 100;

function normalize(value) {
  if (value === null || value === undefined || String(value).trim() === '') return DEFAULT_VOICE_VOLUME;
  const number = Number(value);
  if (!Number.isFinite(number)) return DEFAULT_VOICE_VOLUME;
  return Math.min(MAX_VOICE_VOLUME, Math.max(MIN_VOICE_VOLUME, Math.round(number)));
}
export function createVoiceVolumePreference(getStorage = () => window.localStorage) {
  let fallback = DEFAULT_VOICE_VOLUME;
  return {
    get() {
      try { const value = getStorage().getItem(VOICE_VOLUME_KEY); return value === null ? fallback : normalize(value); }
      catch { return fallback; }
    },
    set(value) {
      fallback = normalize(value);
      try { getStorage().setItem(VOICE_VOLUME_KEY, String(fallback)); } catch { /* private mode */ }
      return fallback;
    }
  };
}
export const voiceVolume = createVoiceVolumePreference();
