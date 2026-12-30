import { useEffect, useRef, useState } from 'react';
import {flowTrack} from '../utils/productAnalytics';
import { api, newRequestId } from '../api/client';
import { useStudySession } from '../hooks/useStudySession';
import { useSessionSound } from '../hooks/useSessionSound';
import { uiSounds, playAnswerSound } from '../utils/uiSounds.mjs';
import { FLOW_STEPS, CONTEXT_STEP, focusCardIds, excludedCardIds, phraseCandidate, summarize } from '../utils/learningFlow';
import ChoiceQuiz from './quiz/ChoiceQuiz';
import TypingQuiz from './quiz/TypingQuiz';
import SentenceQuiz from './quiz/SentenceQuiz';
import ListeningQuiz from './quiz/ListeningQuiz';
import GrammarMixQuiz from './quiz/GrammarMixQuiz';
import ContextCheck from './ContextCheck';
import Button from './ui/Button';
import SparkReward from './ui/SparkReward';
import { celebrateSession } from '../utils/confetti';

function eventFor(type, correct, q, feedback) {
  if (type === 'grammar') return {kind:type, correct};
  return {
    kind:type,correct,cardId:q.card_id,
    ...(type==='typing'?{answerKind:feedback?.outcome}:{}),
    term:type==='typing'?q.expected_answer:q.term,
    translation:type==='typing'?q.term:(q.translation_ru||q.correct_answer||'')
  };
}
const primary = 'w-full rounded-2xl px-4 py-3.5 text-[15px] font-semibold';
const panel = 'rounded-[24px] border border-neutral-800 bg-neutral-900 p-5';
const textLink = 'text-sm text-neutral-400 hover:text-neutral-200 text-center';

// Each optional round is a real existing activity, measured independently.
// The summary aggregates what was actually answered, including a partial round.
function QuizRound({round,language,onProgress,onEnd}) {
  const {recordCard,endNow}=useStudySession(round.session,language);
  const recorded=useRef(new Set());
  const closing=useRef(false);
  const [busy,setBusy]=useState(false);
  function progress(correct,q,feedback) {
    const key=q?.card_id ?? q?.id ?? recorded.current.size;
    if (recorded.current.has(key)) return;
    recorded.current.add(key);
    recordCard(correct);
    onProgress(eventFor(round.type,correct,q,feedback));
  }
  async function finish(stop=false) {
    if(closing.current) return;
    closing.current=true;setBusy(true);
    const result = await endNow();
    onEnd(stop,result);
  }
  const props={questions:round.data,onProgress:progress,onFinish:()=>finish(false)};
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-2"><h1 className="text-base font-semibold">{round.title}</h1><span className="text-xs text-neutral-500">{round.duration}</span></div>
      {round.type==='choice'&&<ChoiceQuiz {...props}/>}
      {round.type==='typing'&&<TypingQuiz {...props} strictTarget/>}
      {round.type==='sentence'&&<SentenceQuiz {...props}/>}
      {round.type==='listening'&&<ListeningQuiz {...props}/>}
      {round.type==='grammar'&&<GrammarMixQuiz drills={round.data} onProgress={progress} onFinish={()=>finish(false)}/>}
      <button type="button" className={'w-full py-2 '+textLink} disabled={busy} onClick={()=>finish(true)}>На сегодня всё</button>
    </div>
  );
}
function ContextRound({round,language,onProgress,onEnd}) {
  const {recordCard,endNow}=useStudySession('context_check',language);
  const recorded=useRef(new Set());
  const closing=useRef(false);
  async function finish(stop) {
    if(closing.current)return;
    closing.current=true;
    const result = await endNow();onEnd(stop,result);
  }
  return (
    <ContextCheck initialQuestion={round.question} onAnswer={r=>{
      if (recorded.current.has(r.id)) return;
      recorded.current.add(r.id);
      if(r.outcome!=='skipped') recordCard(r.outcome==='target');
      onProgress({kind:'context',outcome:r.outcome});
    }} onComplete={()=>finish(false)} onStop={()=>finish(true)}/>
  );
}
function WritingFocusRound({round,language,onProgress,onEnd}) {
  const {recordCard,endNow}=useStudySession('theory_drill',language);
  const answers=useRef(new Map());
  const closing=useRef(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [answeredAll,setAnsweredAll]=useState(false);
  function progress(correct,drill,option) {
    if(answers.current.has(drill.id))return;
    answers.current.set(drill.id,option);
    recordCard(correct);onProgress({kind:'grammar',correct});
  }
  async function finish(stop=false) {
    if(closing.current)return;
    closing.current=true;setBusy(true);setError('');
    try {
      if(!stop){
        setAnsweredAll(true);
        await api.submitWritingFocus(round.focus.id,round.focus.stage,[...answers.current].map(([id,answer])=>({id,answer})));
      }
      const result = await endNow();onEnd(stop,result);
    } catch(e) {setError(e.message);closing.current=false;setBusy(false);}
  }
  return <div className="space-y-4">
    <div><h1 className="text-base font-semibold">{round.focus.stage==='recheck'?'Проверка через неделю':'Грамматика из письма'}</h1><p className="text-sm text-neutral-400">{round.focus.title}</p></div>
    {!answeredAll?<GrammarMixQuiz drills={round.focus.drills} onProgress={progress} onFinish={()=>finish(false)}/>:<Button className={primary} disabled={busy} onClick={()=>finish(false)}>{busy?'Сохраняю…':'Повторить сохранение'}</Button>}
    {error&&<p role="alert" className="text-sm text-amber-300">{error}</p>}
    <button className={'w-full py-2 '+textLink} disabled={busy} onClick={()=>finish(true)}>На сегодня всё</button>
  </div>;
}
function PhraseRound({round,language,onProgress,onEnd}) {
  const word=round.word;
  const {recordCard,endNow}=useStudySession('practice_phrase',language);
  const [text,setText]=useState('');
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const press=useRef(null);
  const [locked,setLocked]=useState(false);
  const inFlight=useRef(false);
  const closed=useRef(false);
  async function save(e) {
    e.preventDefault();
    if(inFlight.current||closed.current||!text.trim())return;
    if(!press.current){press.current={id:newRequestId(),text:text.trim()};setLocked(true);}
    inFlight.current=true;setBusy(true);setError('');
    try {
      await api.savePracticePhrase(word.cardId,press.current.text,press.current.id);
      recordCard();
      onProgress({kind:'phrase',cardId:word.cardId,term:word.term,translation:word.translation});
      closed.current=true;
      const result = await endNow();onEnd(false,result);
    } catch(err) {setError(err.message);}
    finally {inFlight.current=false;setBusy(false);}
  }
  async function finish(stop) {
    if(inFlight.current||closed.current)return;
    closed.current=true;
    const result = await endNow();onEnd(stop,result);
  }
  return (
    <div className="space-y-4">
      <h1 className="text-base font-semibold">Своя фраза</h1>
      <div className={panel+' space-y-2 text-center'}>
        <p className="text-sm text-neutral-400">Придумай одно предложение о своей жизни или работе со словом</p>
        <p className="text-2xl font-semibold">{word.term}</p>
        {word.translation&&<p className="text-sm text-neutral-400">{word.translation}</p>}
      </div>
      <form onSubmit={save} className="space-y-3">
        <textarea aria-label="Своя фраза" className="w-full rounded-2xl border border-neutral-800 bg-neutral-900 p-4 text-base leading-relaxed min-h-28 resize-y" value={text} onChange={e=>setText(e.target.value)} maxLength={600} disabled={busy||locked} placeholder={language==='kz'?'Мен бүгін…':'Today I…'}/>
        <p className="text-xs text-neutral-500">Фраза сохранится только у тебя. Она не оценивается автоматически.</p>
        <Button type="submit" disabled={busy||!text.trim()} className={primary}>{error?'Повторить сохранение':'Сохранить фразу'}</Button>
        {error&&<p role="alert" className="text-sm text-amber-300">{error}</p>}
      </form>
      <div className="flex flex-col gap-3">
        {!locked&&<button type="button" className={textLink} onClick={()=>finish(false)}>Не сейчас</button>}
        <button type="button" className={textLink} disabled={busy} onClick={()=>finish(true)}>На сегодня всё</button>
      </div>
    </div>
  );
}
function Summary({events,language}) {
  const s=summarize(events);
  const [today,setToday]=useState(null);
  useEffect(()=>{
    let alive=true;
    api.getStats({language}).then(r=>{if(alive)setToday(r.minutes_by_language?.[language]?.today??null)}).catch(()=>{});
    return()=>{alive=false};
  },[language]);
  const rows=[
    ['Карточки',s.reviewed],['Вспомнил сам',s.recall],['Открыл подсказку',s.hinted],['Узнал перевод в Study',s.recognized],
    ...[['choice','Выбор варианта'],['typing','Ввод без вариантов'],['sentence','Порядок слов'],['listening','На слух'],['grammar','Грамматика']].map(([key,label])=>[label,s.quiz[key].total? s.quiz[key].correct+' / '+s.quiz[key].total : null]),
    ['В новом контексте',s.contexts.total?s.contexts.correct+' / '+s.contexts.total:null],
    ['Подходящие синонимы',s.typingAlternates],
    ['Свои фразы (без оценки)',s.phrases]
  ].filter(([,v])=>v!==null&&v!==0);
  const primaryRows=[...rows].sort((a,b)=>{
    const order=['Карточки','Вспомнил сам','В новом контексте','Ввод без вариантов'];
    const rank=label=>order.includes(label)?order.indexOf(label):order.length;
    return rank(a[0])-rank(b[0]);
  }).slice(0,3);
  const detailRows=rows.filter(row=>!primaryRows.includes(row));
  return (
    <div className="space-y-4">
      <div className={panel+' flow-reveal text-center space-y-3'}>
        {s.total>0 ? <SparkReward /> : <div className="mx-auto size-20 grid place-items-center text-3xl text-neutral-500" aria-hidden="true">✓</div>}
        <h1 className="text-2xl font-bold tracking-tight">На сегодня достаточно</h1>
        <p className="text-sm text-neutral-400">{s.total ? 'Ты сделал ещё один шаг вперёд.' : 'Можно вернуться, когда захочешь.'}</p>
        {today!==null&&<div className="text-sm text-neutral-300">Сегодня · {today} мин в приложении</div>}
      </div>
      {primaryRows.length>0&&<div className="grid gap-2" style={{gridTemplateColumns:'repeat('+primaryRows.length+', minmax(0, 1fr))'}}>
        {primaryRows.map(([label,value],index)=><div key={label} className="flow-reveal rounded-2xl border border-neutral-800 bg-neutral-900 p-3 text-center space-y-1" style={{'--flow-delay':100+index*90+'ms'}}>
          <div className="text-xl font-semibold tabular-nums">{value}</div><div className="text-xs leading-tight text-neutral-400">{label}</div>
        </div>)}
      </div>}
      <Button to="/" className={primary+' block text-center'}>Готово</Button>
      {detailRows.length>0&&<details className="rounded-2xl border border-neutral-800 bg-neutral-900 px-4 text-sm">
        <summary className="py-3 cursor-pointer text-neutral-400">Подробности занятия</summary>
        <div className="divide-y divide-neutral-800">{detailRows.map(([label,value])=><div key={label} className="flex justify-between items-center gap-3 py-3">
          <span className="text-neutral-400">{label}</span><span className="font-medium tabular-nums">{value}</span>
        </div>)}</div>
      </details>}
    </div>
  );
}

export default function LearningFlow({language,studyEvents=[],initialStop=false,autoStart=false,preferWritingFocus=false,flowId:inheritedFlowId}) {
  const [ownFlowId]=useState(newRequestId);
  const flowId=inheritedFlowId||ownFlowId;
  const stopReason=useRef(initialStop?'study':'summary');
  const progressRef=useRef([]);
  const sounds=useSessionSound(language);
  const summaryPlayed=useRef(false);
  useEffect(()=>{if(!inheritedFlowId)flowTrack(flowId,language,'flow_start',{surface:autoStart?'quick_quiz':preferWritingFocus?'writing':'direct'},'start');},[inheritedFlowId,flowId,language,autoStart,preferWritingFocus]);
  const [events,setEvents]=useState([]);
  const [phase,setPhase]=useState(initialStop?'summary':'checkpoint');
  const [round,setRound]=useState(null);
  const [last,setLast]=useState(null);
  const [cursor,setCursor]=useState(0);
  const [contextCount,setContextCount]=useState(0);
  const [contextUsed,setContextUsed]=useState(false);
  const [writingFocus,setWritingFocus]=useState([]);
  const [focusLoading,setFocusLoading]=useState(true);
  const [usedFocus,setUsedFocus]=useState([]);
  const [error,setError]=useState('');
  const seq=useRef(0);
  const first=useRef(false);
  const pending=useRef(false);
  const all=[...studyEvents,...events];
  const totalActions=summarize(all).total;
  useEffect(()=>{
    if(phase==='summary'&&totalActions>0&&!summaryPlayed.current){
      summaryPlayed.current=true;
      sounds.cancel();
      uiSounds.play('summary');
      celebrateSession();
    }
    // The cue belongs to the transition into a non-empty summary, not to renders.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[phase,totalActions]);
  useEffect(()=>{
    let alive=true;
    api.getWritingFocus(language).then(r=>{if(alive&&Array.isArray(r))setWritingFocus(r)}).catch(()=>{}).finally(()=>{if(alive)setFocusLoading(false)});
    if(language==='en')api.contextCheckAvailable().then(r=>{if(alive)setContextCount(r.count)}).catch(()=>{});
    // Intentional invalidation of an in-flight request on unmount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    return()=>{alive=false;seq.current++;};
  },[language]);
  useEffect(()=>{
    let active=true;
    queueMicrotask(()=>{if(active&&autoStart&&!first.current){first.current=true;startNext(true);}});
    return()=>{active=false;};
    // Mount only; a quick vocabulary quiz is an explicit user action.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[]);
  useEffect(()=>{if(phase==='summary')flowTrack(flowId,language,'flow_stop',{outcome:stopReason.current},'stop');},[phase,flowId,language]);
  function append(event) {
    progressRef.current.push(event);
    if(typeof event.correct==='boolean')playAnswerSound(event.correct);
    setEvents(old=>[...old,{...event,roundId:round?.id}]);
  }
  function stop() {
    stopReason.current=phase==='loading'?'loading':'checkpoint';
    sounds.cancel();
    seq.current++;pending.current=false;setPhase('summary');
  }
  const focus=writingFocus.filter(f=>['practice','recheck'].includes(f.stage)&&!usedFocus.includes(f.id)).sort((a,b)=>Number(b.stage==='recheck')-Number(a.stage==='recheck')||a.id-b.id)[0];
  const focusStep=focus?{type:'writingFocus',title:focus.stage==='recheck'?'Проверка через неделю: '+focus.title:'Из письма: '+focus.title,duration:'2–3 задания'}:null;
  const nextVisible=(()=>{
    if(preferWritingFocus&&focusStep)return focusStep;
    if(!contextUsed&&contextCount>0)return CONTEXT_STEP;
    if(focusStep)return focusStep;
    for(let n=0;n<FLOW_STEPS.length;n++){
      const candidate=FLOW_STEPS[(cursor+n)%FLOW_STEPS.length];
      if(candidate.type!=='phrase'||phraseCandidate(all))return candidate;
    }
    return FLOW_STEPS[0];
  })();
  useEffect(()=>{
    if(phase==='checkpoint'&&!(autoStart&&seq.current===0)&&!(preferWritingFocus&&focusLoading)){
      const index=seq.current+1;
      flowTrack(flowId,language,'offer',{step:nextVisible.type,step_index:index},'offer_'+index+'_'+nextVisible.type);
    }
  },[phase,nextVisible.type,focusLoading,autoStart,preferWritingFocus,flowId,language]);
  async function startNext(forceChoice=false) {
    if(pending.current)return;
    pending.current=true;
    const version=++seq.current;
    const intended=forceChoice?'choice':nextVisible.type;
    flowTrack(flowId,language,'continue',{step:intended,step_index:version},'continue_'+version);
    setPhase('loading');setError('');
    const open=data=>{
      if(seq.current!==version)return;
      progressRef.current=[];
      sounds.begin();
      flowTrack(flowId,language,'round_start',{step:data.type,step_index:version},'round_start_'+version);
      setRound({...data,id:version});setPhase('round');
    };
    try {
      if(!forceChoice&&!contextUsed&&contextCount>0&&!(preferWritingFocus&&focus)){
        const res=await api.contextCheckNext();
        if(seq.current!==version)return;
        setContextUsed(true);
        if(res.question){open({...CONTEXT_STEP,question:res.question});return;}
        flowTrack(flowId,language,'unavailable',{step:'context',step_index:version},'unavailable_'+version+'_context');
      }
      if(!forceChoice&&focus){
        const f=await api.startWritingFocus(focus.id);
        if(seq.current!==version)return;
        setUsedFocus(old=>[...old,focus.id]);
        open({...focusStep,focus:f});return;
      }
      for(let offset=0;offset<FLOW_STEPS.length;offset++){
        const at=((forceChoice?0:cursor)+offset)%FLOW_STEPS.length;
        const def=FLOW_STEPS[at];
        let data=null;
        if(def.type==='phrase'){
          const word=phraseCandidate(all);
          if(word){setCursor((at+1)%FLOW_STEPS.length);open({...def,word});return;}
          continue;
        }
        if(def.type==='grammar'){
          const res=await api.getRandomTheoryDrills({language,count:4,onlyRead:'true'});
          data=res.drills;
        }else{
          const res=await api.getQuiz({type:def.type,language,count:def.type==='sentence'?3:5,flow:'true',
            focusIds:focusCardIds(all).join(','),excludeIds:excludedCardIds(all,def.type).join(',')});
          data=res.questions;
        }
        if(seq.current!==version)return;
        if(!data?.length){flowTrack(flowId,language,'unavailable',{step:def.type,step_index:version},'unavailable_'+version+'_'+def.type);continue;}
        setCursor((at+1)%FLOW_STEPS.length);open({...def,data});return;
      }
      if(seq.current===version){setError('На сегодня свежих упражнений больше нет. Можно завершить занятие.');setPhase('checkpoint');}
    } catch(e) {if(seq.current===version){flowTrack(flowId,language,'error',{step:intended,step_index:version,outcome:'load'},'error_'+version);setError('Не удалось загрузить упражнение. '+e.message);setPhase('checkpoint');}}
    finally {if(seq.current===version)pending.current=false;}
  }
  function endRound(wantsStop,result) {
    const rows=progressRef.current.filter(e=>e.outcome!=='skipped');
    flowTrack(flowId,language,'round_end',{step:round.type,step_index:round.id,outcome:wantsStop?'stop':rows.length?'complete':'skip',answered:rows.length,correct:round.type==='phrase'?null:rows.filter(e=>e.correct||e.outcome==='target').length},'round_end_'+round.id);
    if(wantsStop){sounds.cancel();stopReason.current='round';}
    else if(rows.length)sounds.finish(result);
    else sounds.cancel();
    setLast(round);setRound(null);
    setPhase(wantsStop?'summary':'checkpoint');
  }
  const s=summarize(all);
  const lastRows=last?events.filter(e=>e.roundId===last.id):[];
  let lastCaption=lastRows.length ? last.type==='phrase'?'Фраза сохранена':last.type==='writingFocus'&&last.focus.stage==='practice'?'Повторим эту тему через неделю':last.type==='context'?`${lastRows.filter(e=>e.outcome==='target').length} целевых слов вспомнил`:`${lastRows.filter(e=>e.correct).length} из ${lastRows.length} ответов` : null;
  return (
    <div className="px-5 pt-7 pb-6 max-w-lg mx-auto space-y-4">
      {phase==='summary'&&<Summary events={all} language={language}/>}
      {phase==='loading'&&<div className={panel+' space-y-4 text-center'}>
        <p className="text-neutral-400">Подбираю следующее упражнение…</p>
        <button type="button" onClick={stop} className={textLink}>На сегодня всё</button>
      </div>}
      {phase==='checkpoint'&&<>
        <div className={panel+' flow-reveal space-y-3'}>
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-semibold text-emerald-400">{lastRows.length?'Ещё один шаг готов':studyEvents.length&&!last?'Повторение завершено':'Продолжай в своём темпе'}</div>
            {(lastRows.some(e=>e.outcome!=='skipped') || (studyEvents.length>0&&!last)) && <SparkReward key={last?.id||'study'} small />}
          </div>
          <h1 className="text-2xl font-bold tracking-tight">{lastCaption|| (s.reviewed ? `Карточек: ${s.reviewed}` : 'Закрепим слова')}</h1>
          <p className="text-sm text-neutral-400">Следующий шаг по желанию. Можно закончить прямо сейчас.</p>
        </div>
        <div className={panel+' space-y-3'}>
          <div className="text-xs text-neutral-500">Дальше · {nextVisible.duration}</div>
          <h2 className="text-lg font-semibold">{preferWritingFocus&&focusLoading?'Проверяю темы из письма…':nextVisible.title}</h2>
          <Button className={primary} disabled={preferWritingFocus&&focusLoading} onClick={()=>startNext(false)}>Продолжить</Button>
        </div>
        {error&&<p role="alert" className="text-sm text-amber-400">{error}</p>}
        <Button variant="secondary" className={primary} onClick={stop}>На сегодня всё</Button>
      </>}
      {phase==='round'&&round&&(
        round.type==='context'?<ContextRound key={round.id} round={round} language={language} onProgress={append} onEnd={endRound}/>
          :round.type==='writingFocus'?<WritingFocusRound key={round.id} round={round} language={language} onProgress={append} onEnd={endRound}/>
          :round.type==='phrase'?<PhraseRound key={round.id} round={round} language={language} onProgress={append} onEnd={endRound}/>
          :<QuizRound key={round.id} round={round} language={language} onProgress={append} onEnd={endRound}/>
      )}
    </div>
  );
}
