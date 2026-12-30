import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { api, isTransientError } from '../api/client';
import Breadcrumbs from '../components/Breadcrumbs';

// Live duel room: both players see the same question at the same moment
// (the server's clock runs the game, the page just polls it). up to 8 s per
// question, then reveal immediately when both answered (or time ran out); 1 point for a correct answer, +1 for
// the faster of two correct ones.
export default function Room() {
  const { id } = useParams();
  const [state, setState] = useState(null);
  const [error, setError] = useState('');
  const [reconnecting, setReconnecting] = useState(false);
  const [picked, setPicked] = useState({}); // q -> choice, shown instantly before the poll confirms
  const [shared, setShared] = useState(false);
  const activeRoom=useRef(id);
  const navigate = useNavigate();
  const [, tick] = useState(0);

  const applyServerState=useCallback((s)=>{
    if(!s||String(s.id)!==String(activeRoom.current))return;
    const received=Date.now();
    setState(previous=>{
      if(previous&&String(previous.id)===String(s.id)){
        if(s.server_now<previous.server_now)return previous;
        const rank=x=>x.phase==='done'?Infinity:x.phase==='waiting'?-2:x.phase==='countdown'?-1:(x.q??0)*2+Number(x.phase==='reveal');
        if(s.server_now===previous.server_now&&rank(s)<rank(previous))return previous;
      }
      return {...s,received};
    });
  },[]);

  useEffect(() => {
    activeRoom.current=id;
    let stop = false,polling=false;
    setState(null);
    setPicked({});
    async function poll() {
      if(stop||polling)return;
      polling=true;
      try {
        const s = await api.getRoom(id);
        if (!stop) {
          applyServerState(s);
          setReconnecting(false);
        }
      } catch (e) {
        // A blip (server restart, weak signal) mustn't end the game -- the
        // server clock keeps running, the next poll catches up.
        if (stop) return;
        if (isTransientError(e)) setReconnecting(true);
        else setError(e.message);
      }finally{polling=false;}
    }
    poll();
    const t = setInterval(poll, 700);
    const r = setInterval(() => tick((x) => x + 1), 100); // smooth countdown between polls
    return () => {
      stop = true;
      if(activeRoom.current===id)activeRoom.current=null;
      clearInterval(t);
      clearInterval(r);
    };
  }, [id,applyServerState]);

  async function answer(q, choice) {
    if (picked[q] !== undefined || state?.my_choice !== null) return;
    setPicked((p) => ({ ...p, [q]: choice }));
    // One more try if the answer didn't get through (the server refuses it
    // anyway once the question has closed).
    const submit=()=>api.answerRoom(id,q,choice).then(result=>{
      // The second answer returns the reveal immediately, without waiting
      // for the next poll. Older in-flight polls cannot roll it back.
      if(activeRoom.current===id&&result?.state)applyServerState(result.state);
    });
    submit().catch(e=>{
      if(isTransientError(e))setTimeout(()=>{if(activeRoom.current===id)submit().catch(()=>{});},400);
    });
  }

  async function rematch() {
    try {
      const { id: next } = await api.rematchRoom(id);
      navigate(`/room/${next}`);
    } catch (e) {
      setError(e.message);
    }
  }

  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: 'LangApp', text: 'Заходи на дуэль по английскому!', url });
      else {
        await navigator.clipboard.writeText(url);
        setShared(true);
      }
    } catch {
      // cancelled
    }
  }

  const crumbs = <Breadcrumbs items={[{ label: 'Друзья', to: '/friends' }, { label: 'Дуэль' }]} />;
  const wrap = (children) => (
    <div className="px-5 pt-4 pb-6 max-w-lg mx-auto space-y-5">
      {crumbs}
      {reconnecting && <p className="rounded-xl bg-amber-500/15 px-3 py-2 text-xs text-amber-400">Связь прервалась — переподключаюсь…</p>}
      {children}
    </div>
  );
  if (error) return wrap(<p className="text-sm text-red-400">{error}</p>);
  if (!state) return wrap(<p className="text-sm text-neutral-500">Загрузка…</p>);

  const left = Math.max(0, (state.ms_left ?? 0) - (Date.now() - state.received));
  const score = (
    <div className="grid grid-cols-2 gap-3 text-center">
      <div className="rounded-2xl border border-indigo-500/40 bg-indigo-500/10 py-2">
        <div className="text-xs text-indigo-300">Ты</div>
        <div className="text-2xl font-bold">{state.my_points ?? 0}</div>
      </div>
      <div className="rounded-2xl border border-neutral-800 bg-neutral-900 py-2">
        <div className="text-xs text-neutral-400">{state.other_name}</div>
        <div className="text-2xl font-bold">{state.their_points ?? 0}</div>
      </div>
    </div>
  );

  if (state.phase === 'expired') return wrap(<p className="text-neutral-400">Дуэль закрылась — за 15 минут игра так и не началась. Позови ещё раз со страницы друзей.</p>);

  if (state.phase === 'waiting') {
    const who = (name, here, ready, mine) => (
      <div className={`rounded-2xl border p-4 ${ready ? 'border-emerald-500/50 bg-emerald-500/10' : 'border-neutral-800 bg-neutral-900'}`}>
        <div className="text-xs text-neutral-400">{mine ? 'Ты' : name}</div>
        <div className={`mt-1 font-semibold ${ready ? 'text-emerald-400' : here ? 'text-neutral-200' : 'text-neutral-500'}`}>
          {ready ? 'Готов ✓' : here ? 'На месте' : 'Ещё не зашёл'}
        </div>
      </div>
    );
    return wrap(
      <div className="space-y-5 text-center pt-4">
        <div className="text-5xl">⚔️</div>
        <h1 className="text-2xl font-bold">{state.they_here ? `${state.other_name} на месте` : `Ждём ${state.other_name}…`}</h1>
        <div className="grid grid-cols-2 gap-3">
          {who('', true, state.my_ready, true)}
          {who(state.other_name, state.they_here, state.their_ready && state.they_here, false)}
        </div>
        <button
          onClick={() => api.readyRoom(id, !state.my_ready).catch((e) => setError(e.message))}
          className={`w-full rounded-xl py-3.5 text-base font-semibold ${state.my_ready ? 'bg-neutral-800 text-neutral-300' : 'bg-emerald-500 text-white'}`}
        >
          {state.my_ready ? 'Не готов' : 'Готов'}
        </button>
        <p className="text-sm text-neutral-400">
          {state.my_ready
            ? state.they_here
              ? `Ждём, пока ${state.other_name} нажмёт «Готов» — сразу начнём.`
              : `Ждём, пока ${state.other_name} зайдёт и нажмёт «Готов».`
            : 'Игра начнётся, когда вы оба нажмёте «Готов».'}
        </p>
        {!state.they_here && (
          <button onClick={share} className="rounded-xl bg-neutral-800 px-4 py-2.5 text-sm font-medium">
            {shared ? 'Ссылка скопирована ✓' : 'Отправить ссылку на дуэль'}
          </button>
        )}
      </div>
    );
  }

  if (state.phase === 'countdown')
    return wrap(
      <div className="text-center pt-16 space-y-3">
        <div className="text-sm text-neutral-400">Против {state.other_name}</div>
        <div className="text-8xl font-bold tabular-nums">{Math.max(1, Math.ceil(left / 1000))}</div>
        <div className="text-sm text-neutral-500">10 слов · 8 секунд на каждое · быстрый верный ответ +1</div>
      </div>
    );

  if (state.phase === 'done') {
    const win = state.my_points > state.their_points;
    const draw = state.my_points === state.their_points;
    return wrap(
      <>
        <h1 className="text-3xl font-bold tracking-tight">{draw ? 'Ничья' : win ? 'Победа! 🎉' : `Победил(а) ${state.other_name}`}</h1>
        {score}
        <button onClick={rematch} className="w-full rounded-xl bg-emerald-500 py-3.5 text-base font-semibold text-white">
          {state.rematch?.they_ready ? `Ещё раз — ${state.other_name} уже ждёт` : 'Ещё раз'}
        </button>
        <div className="rounded-[22px] border border-neutral-800 bg-neutral-900 p-4">
          <h2 className="text-sm font-semibold text-neutral-400 mb-3">Разбор слов</h2>
          <ul className="space-y-3">
            {state.review.map((r, i) => (
              <li key={i} className="text-sm">
                <div className="text-neutral-400">{r.prompt}</div>
                <div className="font-semibold">
                  {r.correct}
                  {r.fastest_me ? ' ⚡' : ''}
                </div>
                <div className="text-xs mt-0.5">
                  <span className={r.mine === r.correct ? 'text-emerald-400' : 'text-red-400'}>ты: {r.mine ?? '—'}</span>
                  <span className={`ml-3 ${r.theirs === r.correct ? 'text-emerald-400' : 'text-red-400'}`}>
                    {state.other_name}: {r.theirs ?? '—'}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <Link to="/friends" className="block text-center text-sm text-indigo-400">
          ← К друзьям
        </Link>
      </>
    );
  }


  // question / reveal
  const q = state.q;
  const mine = state.my_choice ?? picked[q] ?? null;
  const reveal = state.phase === 'reveal';
  return wrap(
    <>
      {score}
      <div className="flex items-center justify-between text-sm text-neutral-400">
        <span>
          Вопрос {q + 1} / {state.total}
        </span>
        <span>{reveal ? 'ответ' : state.they_answered ? `${state.other_name} уже ответил(а)` : `${state.other_name} думает…`}</span>
      </div>
      {!reveal && (
        <div className="h-1.5 rounded bg-neutral-800">
          <div className="h-1.5 rounded bg-indigo-400 transition-[width] duration-100" style={{ width: `${(left / 8000) * 100}%` }} />
        </div>
      )}
      <div className="rounded-[22px] border border-neutral-800 bg-neutral-900 p-6 text-center">
        <div className="text-xs uppercase tracking-wide text-neutral-500 mb-2">Как по-английски?</div>
        <div className="text-2xl font-semibold">{state.question.prompt}</div>
      </div>
      <div className="grid gap-2.5">
        {state.question.options.map((o, i) => {
          let cls = 'border-neutral-800 bg-neutral-900';
          if (reveal && i === state.correct) cls = 'border-emerald-500 bg-emerald-500/15';
          else if (reveal && i === mine) cls = 'border-red-500 bg-red-500/10';
          else if (!reveal && i === mine) cls = 'border-indigo-500 bg-indigo-500/15';
          return (
            <button
              key={o + i}
              onClick={() => answer(q, i)}
              disabled={reveal || mine !== null}
              className={`rounded-xl border px-4 py-3.5 text-left text-base font-medium transition ${cls}`}
            >
              {o}
              {reveal && i === state.their_choice && <span className="ml-2 text-xs text-neutral-400">← {state.other_name}</span>}
            </button>
          );
        })}
      </div>
    </>
  );
}
