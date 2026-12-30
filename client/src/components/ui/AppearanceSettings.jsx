import { ACCENT_PALETTES,useTheme } from '../../context/ThemeContext';
export default function AppearanceSettings(){
  const {accent,changeAccent,accentBusy,accentError}=useTheme();
  return <section className="space-y-3" aria-labelledby="appearance-title">
    <h2 id="appearance-title" className="text-sm text-neutral-400">Оформление</h2>
    <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-3 space-y-3">
      <div className="flex items-center justify-between gap-2"><span className="text-sm">Цвет интерфейса</span><span className="text-xs text-neutral-400">{ACCENT_PALETTES[accent].label}</span></div>
      <div className="grid grid-cols-5 gap-2" aria-label="Цвет интерфейса">
        {Object.entries(ACCENT_PALETTES).map(([key,palette])=><button key={key} type="button" aria-label={palette.label} aria-pressed={accent===key} disabled={accentBusy} title={palette.label}
          onClick={()=>changeAccent(key)} className="min-w-0 flex flex-col items-center gap-1.5 py-1 disabled:opacity-80">
          <span className={`size-9 rounded-full grid place-items-center text-white font-bold border-2 ${accent===key?'border-neutral-100 ring-2 ring-indigo-400 ring-offset-2 ring-offset-neutral-900':'border-transparent'}`} style={{backgroundColor:palette.swatch}}>{accent===key?'✓':''}</span>
          <span className="text-[10px] text-neutral-400">{palette.label}</span>
        </button>)}
      </div>
      <p className="text-xs text-neutral-500">Цвет сохраняется в твоём аккаунте и не меняет оформление друзей.</p>
      {accentError&&<p role="alert" className="text-xs text-amber-300">{accentError}</p>}
    </div>
  </section>;
}
