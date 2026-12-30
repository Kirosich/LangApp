// A deterministic server-authoritative timetable. Version 1 rooms keep the
// original fixed slots forever (including rooms already completed). Version
// 2 closes the answer window at the second accepted answer or at its deadline.
// Because accepted answers and their server timestamps are immutable, every
// poll, restart, retry and final score derives the same schedule.
export const COUNTDOWN=3500;
export const ROUND=8000;
export const REVEAL=2500;
export const TIMING_VERSION=2;

export function roomTimeline(room,questions,answers){
  let start=room.start_ms;
  const accelerated=room.timing_version===TIMING_VERSION;
  return questions.map((question,q)=>{
    const deadline=start+ROUND;
    let reveal=deadline;
    if(accelerated){
      const accepted=answers.filter(a=>a.q===q&&[room.host,room.guest].includes(a.username)&&
        Number.isInteger(a.choice)&&a.choice>=0&&a.choice<question.options.length&&
        Number.isFinite(a.at_ms)&&a.at_ms>=start&&a.at_ms<deadline);
      const host=accepted.find(a=>a.username===room.host),guest=accepted.find(a=>a.username===room.guest);
      if(host&&guest)reveal=Math.max(host.at_ms,guest.at_ms);
    }
    const end=reveal+REVEAL;
    const slot={q,start,reveal,end};start=end;return slot;
  });
}
export function roomPhase(room,questions,answers,now){
  if(room.start_ms===null)return {phase:'waiting'};
  if(now<room.start_ms)return {phase:'countdown',ms_left:room.start_ms-now};
  const timeline=roomTimeline(room,questions,answers);
  const slot=timeline.find(s=>now<s.end);
  if(!slot)return {phase:'done',q:questions.length,ms_left:0};
  const phase=now<slot.reveal?'question':'reveal';
  return {phase,q:slot.q,ms_left:(phase==='question'?slot.reveal:slot.end)-now};
}
