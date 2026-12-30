import { ACCENT_PALETTES,useTheme } from '../../context/ThemeContext';
export default function AppearanceSettings(){
  const {accent,changeAccent,accentBusy,accentError,theme,toggleTheme}=useTheme();
  return <section className="space-y-3" aria-labelledby="appearance-title">
    <h2 id="appearance-title" className="text-sm text-neutral-400">Оформление</h2>
    <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-3 space-y-3">
      <div className="flex items-center justify-between gap-2"><span className="text-sm">Тема интерфейса</span><span className="text-xs text-neutral-400">{ACCENT_PALETTES[accent].label}</span></div>
      <div className="grid grid-cols-5 gap-2" aria-label="Цвет интерфейса">
        {Object.entries(ACCENT_PALETTES).map(([key,palette])=><button key={key} type="button" aria-label={palette.label} aria-pressed={accent===key} disabled={accentBusy} title={palette.label}
          onClick={()=>changeAccent(key)} className="min-w-0 flex flex-col items-center gap-1.5 py-1 disabled:opacity-80">
          <span className={`size-9 rounded-full grid place-items-center text-white font-bold border-2 ${accent===key?'border-neutral-100 ring-2 ring-indigo-400 ring-offset-2 ring-offset-neutral-900':'border-transparent'}`} style={{backgroundColor:palette.swatch}}>{accent===key?'✓':''}</span>
          <span className="text-[10px] text-neutral-400">{palette.label}</span>
        </button>)}
      </div>
      <div className="border-t border-neutral-800 pt-3">
        <div className="text-xs text-neutral-400 mb-2">Режим оформления</div>
        <div className="grid grid-cols-2 rounded-xl bg-neutral-950 border border-neutral-800 p-1 gap-1">
          {[["light","Светлая"],["dark","Тёмная"]].map(([mode,label])=><button key={mode} type="button" aria-pressed={theme===mode} onClick={()=>{if(theme!==mode)toggleTheme();}} className={`rounded-lg py-2 text-xs font-medium ${theme===mode?'bg-indigo-500/20 text-indigo-400':'text-neutral-400'}`}>{label}</button>)}
        </div>
      </div>
      <p className="text-xs text-neutral-500">Цветовая тема сохраняется в аккаунте. Светлый или тёмный режим выбирается на устройстве.</p>
      {accentError&&<p role="alert" className="text-xs text-amber-300">{accentError}</p>}
    </div>
  </section>;
}
