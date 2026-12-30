import { useState } from 'react';
import { uiSounds } from '../../utils/uiSounds.mjs';
import { voiceVolume, MIN_VOICE_VOLUME, MAX_VOICE_VOLUME } from '../../utils/voiceVolume.mjs';

export default function SoundSettings() {
  const [enabled, setEnabled] = useState(() => uiSounds.isEnabled());
  const [volume, setVolume] = useState(() => voiceVolume.get());
  return (
    <div className="space-y-3">
      <h2 className="text-sm text-neutral-400">Звук</h2>
      <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-3 space-y-2">
        <label className="flex items-center justify-between gap-3">
          <span className="text-sm">Звуки интерфейса</span>
          <input type="checkbox" className="h-5 w-5 accent-indigo-500" checked={enabled} onChange={(e) => {
            const value = uiSounds.setEnabled(e.target.checked);
            setEnabled(value);
            if (value) uiSounds.play('correct', { gesture: true });
          }} />
        </label>
        <p className="text-xs text-neutral-500">Отклик на кнопки, карточки и завершение занятия.</p>
        <div className="border-t border-neutral-800 pt-3 mt-3">
          <label className="flex items-center justify-between gap-3 text-sm" htmlFor="voice-volume">
            Громкость озвучки <span className="text-xs tabular-nums text-neutral-400">{volume}%</span>
          </label>
          <input id="voice-volume" aria-label="Громкость озвучки" type="range" min={MIN_VOICE_VOLUME} max={MAX_VOICE_VOLUME} step={5} value={volume}
            onChange={e => setVolume(voiceVolume.set(e.target.value))} className="w-full h-8 accent-indigo-500" />
        </div>
        <p className="text-xs text-neutral-500">Настройки для этого устройства.</p>
      </div>
    </div>
  );
}
