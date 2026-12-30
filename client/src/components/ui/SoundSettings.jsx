import { useState } from 'react';
import { uiSounds } from '../../utils/uiSounds.mjs';

export default function SoundSettings() {
  const [enabled, setEnabled] = useState(() => uiSounds.isEnabled());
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
        <p className="text-xs text-neutral-500">Отклик на кнопки, карточки и завершение занятия. Не влияет на озвучку слов. Настройка для этого устройства.</p>
      </div>
    </div>
  );
}
