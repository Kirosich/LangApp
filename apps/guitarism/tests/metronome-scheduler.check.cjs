// Tests the existing metronome in isolation. Fake audio clock/nodes only;
// does not load lesson content or render/play any notes.
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const vm=require('node:vm');
const {test}=require('node:test');
const assert=require('node:assert/strict');
const html=readFileSync(join(__dirname,'../index.html'),'utf8');
const code=html.split('/* ---------- метроном ---------- */')[1].split('/* ---------- звук нот ---------- */')[0];
function fake(){
 const clicks=[],timeouts=new Map(),intervals=new Map(),listeners={},windowListeners={},locks=[];
 let timer=0;
 const audio={currentTime:0,state:'running',destination:{},createDynamicsCompressor:()=>({connect(){}}),createGain:()=>({gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){}}),createOscillator(){
  const o={frequency:{},start(t){this.startAt=t;clicks.push(this)},stop(t){(this.stops??=[]).push(t)},connect(){},addEventListener(type,fn){this[type]=fn}};return o;
 }};
 const beatEls=Array.from({length:4},()=>({className:''}));
 const button={textContent:''};
 const document={visibilityState:'visible',getElementById:id=>id==='beats'?{children:beatEls}:id==='bpmin'?{value:'60'}:id==='mbtn'?button:null,addEventListener:(k,fn)=>{listeners[k]=fn}};
 const navigator={wakeLock:{request(){return new Promise(resolve=>locks.push(resolve))}}};
 const c=vm.createContext({window:{AudioContext:function(){return audio},addEventListener:(k,fn)=>{windowListeners[k]=fn}},document,navigator,lsGet:()=>null,setSave(){},setTimeout(fn){const id=++timer;timeouts.set(id,fn);return id},clearTimeout:id=>timeouts.delete(id),setInterval(fn){const id=++timer;intervals.set(id,fn);return id},clearInterval:id=>intervals.delete(id)});
 vm.runInContext(code,c);
 const run=s=>vm.runInContext(s,c);
 const lock=()=>{let released=0;const w={release(){released++;this.listener?.();return Promise.resolve()},addEventListener(_,fn){this.listener=fn}};return {w,releases:()=>released}};
 return {run,audio,clicks,timeouts,intervals,locks,lock,document,listeners,windowListeners,beatEls,button};
}
test('lag jumps over missed beats without piling up audio or losing beat phase',()=>{
 const f=fake();f.run('metro(true)');assert.equal(f.clicks.length,1);
 f.audio.currentTime=121.03;f.run('tick()');
 const queued=f.clicks.slice(1);assert.ok(queued.length<=2,`queued ${queued.length} stale clicks`);
 assert.ok(queued.every(o=>o.startAt>=f.audio.currentTime));
 assert.equal(f.run('M.beat'),122);assert.ok(f.run('M.next')>f.audio.currentTime);
});
test('stop cancels already queued subdivision, flash and tick; restarting does not flash from prior run',()=>{
 const f=fake();f.run("metroMode='eighth';metro(true)");assert.equal(f.clicks.length,2);
 const oldFlash=[...f.timeouts.values()][0];f.run('metro(false)');
 assert.ok(f.clicks.every(o=>o.stops.length>=2),'queued clicks must be stopped immediately');assert.equal(f.timeouts.size,0);assert.equal(f.intervals.size,0);
 f.run('metro(true)');oldFlash();assert.ok(f.beatEls.every(e=>!e.className),'old flash changed new run');
});
test('stop before wake lock arrives releases it; new run retains only its own lock',async()=>{
 const f=fake();f.run('metro(true)');assert.equal(f.locks.length,1);f.run('metro(false);metro(true)');assert.equal(f.locks.length,2);
 const old=f.lock(),current=f.lock();f.locks[0](old.w);await Promise.resolve();await Promise.resolve();assert.equal(old.releases(),1);
 f.locks[1](current.w);await Promise.resolve();await Promise.resolve();assert.equal(current.releases(),0);f.run('metro(false)');assert.equal(current.releases(),1);
});
test('backgrounding and leaving the page stop the metronome, never auto-resume',()=>{
 const f=fake();f.run('metro(true)');f.document.visibilityState='hidden';f.listeners.visibilitychange();assert.equal(f.run('M.on'),false);assert.equal(f.intervals.size,0);assert.match(f.button.textContent,/Старт/);
 f.document.visibilityState='visible';f.listeners.visibilitychange();assert.equal(f.run('M.on'),false);
 f.run('metro(true)');f.windowListeners.pagehide();assert.equal(f.run('M.on'),false);
});
