import { useEffect,useRef,useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation,useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { BellIcon } from './icons';
import { notificationCue, uiSounds } from '../utils/uiSounds.mjs';

const POLL_MS=8000, SHOW_MS=9000;
const dateOf=value=>new Date(String(value||'').includes('T')?value:String(value||'').replace(' ','T')+'Z');
const displayDate=value=>{
  if(!value)return '';
  const date=dateOf(value);
  if(Number.isNaN(date.getTime()))return '';
  return new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}).format(date);
};
const internal=path=>typeof path==='string'&&path.startsWith('/')&&!path.startsWith('//');
const recent=n=>{const at=dateOf(n.created_at).getTime();return Number.isNaN(at)||Date.now()-at<(n.path?.startsWith('/room/')?15:30)*60000;};

export default function LiveNotifications(){
  const navigate=useNavigate();
  const location=useLocation();
  const pathRef=useRef(location.pathname);
  useEffect(()=>{pathRef.current=location.pathname;},[location.pathname]);
  const [toasts,setToasts]=useState([]),[items,setItems]=useState([]),[unread,setUnread]=useState(0);
  const [open,setOpen]=useState(false),[loading,setLoading]=useState(false),[error,setError]=useState('');
  const openRef=useRef(false),version=useRef(0),mounted=useRef(true),seen=useRef(new Set()),bell=useRef(null),closeButton=useRef(null),panel=useRef(null);

  async function refreshInbox(full){
    const request=++version.current;
    try{
      const result=await api.getNotificationInbox(full);
      if(!mounted.current||request!==version.current||!result||!Array.isArray(result.items))return;
      setUnread(result.unread||0);
      if(full)setItems(result.items);
    }catch{
      if(full&&mounted.current&&request===version.current)setError('Не удалось загрузить уведомления. Попробуй ещё раз.');
    }finally{if(full&&mounted.current&&request===version.current)setLoading(false);}
  }
  useEffect(()=>{
    mounted.current=true;
    let timer,stopped=false,running=false;
    const timeouts=new Set();
    async function poll(){
      if(stopped||running)return;
      running=true;
      try{
        if(document.visibilityState==='visible'&&navigator.onLine){
          const all=await api.getNotifications();
          if(stopped)return;
          if(Array.isArray(all)&&all.length){
            window.dispatchEvent(new CustomEvent('langapp:notification',{detail:all}));
            const fresh=all.filter(n=>!seen.current.has(n.id)&&recent(n)&&(n.path!==pathRef.current||['badge','level'].includes(n.kind)));
            for(const n of all)seen.current.add(n.id);
            // Prevent an indefinitely growing private in-memory dedupe set.
            if(seen.current.size>2000)seen.current=new Set([...seen.current].slice(-1000));
            if(fresh.length){
              setToasts(cur=>[...cur,...fresh].slice(-3));
              const cue=notificationCue(fresh);if(cue)uiSounds.play(cue);
              for(const n of fresh){const t=setTimeout(()=>{setToasts(cur=>cur.filter(x=>x.id!==n.id));timeouts.delete(t);},SHOW_MS);timeouts.add(t);}
            }
          }
          await refreshInbox(openRef.current);
        }
      }catch{/* Offline or logged out; the next poll can retry. */}
      finally{running=false;if(!stopped)timer=setTimeout(poll,POLL_MS);}
    }
    poll();
    const onVisible=()=>{if(document.visibilityState==='visible'){clearTimeout(timer);poll();}};
    document.addEventListener('visibilitychange',onVisible);
    return()=>{mounted.current=false;stopped=true;version.current++;clearTimeout(timer);timeouts.forEach(clearTimeout);document.removeEventListener('visibilitychange',onVisible);};
    // One interval per mounted authenticated layout.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[]);
  function close(){openRef.current=false;setOpen(false);bell.current?.focus();}
  useEffect(()=>{
    if(!open)return;
    closeButton.current?.focus();
    const key=e=>{
      if(e.key==='Escape'){e.preventDefault();close();}
      if(e.key==='Tab'){
        const controls=[...(panel.current?.querySelectorAll('button:not([disabled]),[href]')||[])];
        if(!controls.length)return;
        if(e.shiftKey&&document.activeElement===controls[0]){e.preventDefault();controls.at(-1).focus();}
        else if(!e.shiftKey&&document.activeElement===controls.at(-1)){e.preventDefault();controls[0].focus();}
      }
    };
    document.addEventListener('keydown',key);
    return()=>document.removeEventListener('keydown',key);
  },[open]);
  function show(){openRef.current=true;setOpen(true);setLoading(true);setError('');void refreshInbox(true);}
  async function mark(id,through=false){
    try{
      const result=await (through?api.readAllNotifications(id):api.readNotification(id));
      if(!mounted.current)return;
      const now=new Date().toISOString();
      setItems(cur=>cur.map(n=>!n.read_at&&(through?n.id<=id:n.id===id)?{...n,read_at:now}:n));
      setUnread(result.unread||0);
      await refreshInbox(openRef.current);
    }catch{if(mounted.current)setError('Не удалось отметить прочитанным. Попробуй ещё раз.');}
  }
  function openItem(n){
    setToasts(cur=>cur.filter(x=>x.id!==n.id));
    if(!n.read_at)void mark(n.id);
    if(internal(n.path)){close();navigate(n.path);}
  }
  return <>
    <button ref={bell} type="button" aria-label="Уведомления" aria-expanded={open}
      onClick={open?close:show} className="relative flex h-9 w-10 items-center justify-center rounded-[10px] border border-neutral-800 text-neutral-300 hover:bg-neutral-800">
      <BellIcon size={20}/>
      {unread>0&&<span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-0.5 flex items-center justify-center rounded-full bg-indigo-500 text-white text-[10px] font-bold" aria-label={`${unread} непрочитанных`}>{unread>99?'99+':unread}</span>}
    </button>
    {typeof document!=='undefined'&&createPortal(<>
      {!open&&toasts.length>0&&<div className="pointer-events-none fixed inset-x-0 top-3 z-50 flex flex-col items-center gap-2 px-4" style={{paddingTop:'env(safe-area-inset-top)'}} role="status" aria-live="polite">
        {toasts.map(n=><button key={n.id} onClick={()=>openItem(n)} className="pointer-events-auto w-full max-w-md rounded-2xl border border-indigo-500/40 bg-neutral-900 text-neutral-100 px-4 py-3 text-left text-sm shadow-xl backdrop-blur whitespace-pre-line flow-reveal">
          {n.text}{internal(n.path)&&<span className="mt-1 block text-xs text-indigo-400">Открыть ›</span>}
        </button>)}
      </div>}
      {open&&<div className="fixed inset-0 z-[60] flex items-start justify-center p-3 sm:p-5" style={{paddingTop:'calc(env(safe-area-inset-top) + 12px)'}}>
        <button type="button" aria-label="Закрыть фон уведомлений" tabIndex={-1} className="absolute inset-0 bg-black/45" onClick={close}/>
        <section ref={panel} aria-labelledby="inbox-title" role="dialog" aria-modal="true" className="relative rounded-3xl border border-neutral-800 bg-neutral-950 text-neutral-100 shadow-2xl w-full max-w-md max-h-[85dvh] flex flex-col overflow-hidden flow-reveal">
          <div className="px-5 pt-5 pb-4 border-b border-neutral-800">
            <div className="flex items-center justify-between gap-3"><h2 id="inbox-title" className="text-xl font-semibold">Уведомления</h2><button ref={closeButton} type="button" aria-label="Закрыть" onClick={close} className="size-9 rounded-full bg-neutral-800 text-xl">×</button></div>
            <div className="mt-2 flex justify-between items-center gap-2"><span className="text-xs text-neutral-500">За последние 30 дней{unread?` · ${unread} новых`:''}</span>
              {unread>0&&items.length>0&&<button type="button" onClick={()=>mark(items[0].id,true)} className="text-xs text-indigo-400">Прочитать все</button>}
            </div>
          </div>
          {error&&<button onClick={()=>{setError('');setLoading(true);void refreshInbox(true);}} className="p-3 text-sm text-amber-300">{error}</button>}
          <div className="overflow-y-auto overscroll-contain divide-y divide-neutral-800/70">
            {loading&&items.length===0?<p className="p-5 text-sm text-neutral-400">Загрузка…</p>:items.length===0&&!error?<div className="p-8 text-center text-neutral-400"><BellIcon size={32} className="mx-auto mb-3"/><p className="font-medium text-neutral-300">Пока тихо</p><p className="mt-1 text-xs">Здесь появятся дуэли, достижения и события друзей.</p></div>:items.map(n=><button type="button" key={n.id} onClick={()=>openItem(n)} className={`w-full text-left px-5 py-4 flex gap-3 hover:bg-neutral-900 ${n.read_at?'':'bg-indigo-500/5'}`}>
              <span className={`mt-1.5 size-2 shrink-0 rounded-full ${n.read_at?'bg-transparent':'bg-indigo-400'}`} aria-hidden="true"/>
              <span className="min-w-0 flex-1"><span className="block text-sm whitespace-pre-line break-words">{n.text}</span><span className="mt-1 block text-xs text-neutral-500">{displayDate(n.created_at)}</span></span>
              {internal(n.path)&&<span className="text-neutral-500 self-center" aria-hidden="true">›</span>}
            </button>)}
          </div>
        </section>
      </div>}
    </>,document.body)}
  </>;
}
