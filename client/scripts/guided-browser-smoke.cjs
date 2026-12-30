// Mobile smoke for the guided flow, using only synthetic HTTP responses.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const root=process.env.CLIENT_DIST||path.resolve(__dirname,'../dist');
const out=process.env.FLOW_ARTIFACTS;
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{
 const filename=path.join(root,new URL(req.url,'http://localhost').pathname);
 const file=fs.existsSync(filename)&&fs.statSync(filename).isFile()?filename:path.join(root,'index.html');
 res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');
 fs.createReadStream(file).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox']});
 try{
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
 const errors=[],starts=[],ends=[],phrases=[],quizCalls=[],ratings=[],focusAnswers=[],productEvents=[];
 let focusEnabled=false;
 const stats={due_today:2,by_theme:[{theme:'travel'}],minutes_by_language:{en:{today:6},kz:{today:0}}};
 const quests={daily:[{code:'daily_cards',title:'Карточки',progress:7,goal:15,done:false},{code:'daily_minutes',title:'Минуты',progress:4,goal:15,done:false},{code:'daily_session',title:'Занятие',progress:1,goal:1,done:true},{code:'daily_grammar',title:'Грамматика',progress:0,goal:1,done:false},{code:'daily_writing',title:'Письмо',progress:0,goal:1,done:false}],weekly:[]};
 const first={id:41,language:'en',term:'itinerary',translation_ru:'маршрут',theme:'travel',direction:'recall',recall:{prompt:'маршрут',hint:'i________',sentence:'Send the ___.'}};
 const second={id:42,language:'en',term:'commute',translation_ru:'ездить на работу',theme:'travel',direction:'recognize'};
 let contextAnswered=false,empty=false;
 page.on('pageerror',e=>{ errors.push(e.message); console.error(e.stack); });
 await page.addInitScript(()=>{Object.defineProperty(navigator,'onLine',{get:()=>true});localStorage.setItem('langapp_credentials',btoa('test:fake'));localStorage.setItem('langapp_language','en');window.__cueDurations=[];const start=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...args){window.__cueDurations.push(Number(this.buffer.duration.toFixed(3)));return start.apply(this,args);};});
 await page.route('**/api/**',async r=>{
  const url=new URL(r.request().url()),p=url.pathname,body=r.request().postDataJSON?.()||null;
  let data=[];
  if(p==='/api/product-analytics/settings')data={enabled:true};
  else if(p==='/api/product-analytics/event'){productEvents.push(body);return r.fulfill({status:204,body:''});}
  else if(p==='/api/stats')data=stats;
  else if(p==='/api/quests')data=quests;
  else if(p==='/api/placement')data={levels:[]};
  else if(p.startsWith('/api/vocab'))data=null;
  else if(p.startsWith('/api/goals'))data={goal:null};
  else if(p.includes('weekly-recap'))data=null;
  else if(p==='/api/cards/due')data=empty?[]:[first,second];
  else if(p.match(/\/api\/cards\/\d+\/review/)){ratings.push(body);data={leveled_up:false};}
  else if(p==='/api/sessions/start'){starts.push(body);data={id:starts.length};}
  else if(p.match(/\/api\/sessions\/\d+\/end/)){ends.push({id:Number(p.split('/')[3]),...body});data={newly_earned_badges:[]};}
  else if(p==='/api/context-check/available')data={count:contextAnswered?0:1};
  else if(p==='/api/context-check/next')data={question:contextAnswered?null:{id:51,sentence:'We must ___ the address.'}};
  else if(p==='/api/context-check/51/answer'){contextAnswered=true;data={id:51,outcome:'target',expected:'make sure of',translation:'убедиться',sentence:'We must make sure of the address.'};}
  else if(p==='/api/quiz'){
   quizCalls.push(Object.fromEntries(url.searchParams));
   const type=url.searchParams.get('type');
   const word={card_id:41,language:'en',theme:'travel',term:'itinerary',translation_ru:'маршрут'};
   if(type==='choice')data={type,questions:[{...word,options:['маршрут','кошка'],correct_answer:'маршрут'}]};
   else if(type==='typing')data={type,questions:[{card_id:42,language:'en',term:'ездить на работу',theme:'travel',expected_answer:'to commute',prompt_language:'ru'}]};
   else if(type==='sentence')data={type,questions:[{...word,sentence:'Send the itinerary.',word_count:3,words:[{id:2,text:'itinerary.'},{id:0,text:'Send'},{id:1,text:'the'}]}]};
   else data={type,questions:[]};
  }else if(p==='/api/writing-focus')data=focusEnabled?[{id:99,stage:'recheck',title:'Articles'}]:[];
  else if(p==='/api/writing-focus/99/start')data={id:99,stage:'recheck',title:'Articles',drills:[{id:100,prompt:'I bought ___ book.',options:['a','the'],correct_answer:'a',topic_title:'Articles',topic_slug:'en-articles'}]};
  else if(p==='/api/writing-focus/99/submit'){focusAnswers.push(body);data={correct:1,total:1};}
  else if(p==='/api/practice-phrases'){phrases.push(body);data={id:10};}
  await r.fulfill({json:data});
 });
 const base='http://127.0.0.1:'+server.address().port;
 const shot=async name=>{if(out){await page.waitForTimeout(850);await page.screenshot({path:path.join(out,name+'.png'),fullPage:true});}};
 await page.goto(base+'/');
 await page.getByRole('link',{name:/Учить слова/}).waitFor();
 assert.equal(await page.getByRole('link',{name:'Тренировка дня',exact:true}).isVisible(),false);
 await shot('01-home');
 assert.deepEqual(await page.evaluate(()=>window.__cueDurations),[]);
 await page.getByRole('link',{name:/Учить слова/}).click();
 await page.getByText('маршрут',{exact:true}).click();
 await page.getByRole('button',{name:'Хорошо',exact:true}).click();
 await page.getByText('commute',{exact:true}).click();
 await page.getByRole('button',{name:'Хорошо',exact:true}).click();
 await page.getByText('Вспомнить в новом контексте',{exact:true}).waitFor();
 await shot('02-checkpoint');
 await page.getByRole('button',{name:'Продолжить',exact:true}).click();
 await page.getByRole('textbox',{name:'Пропущенное слово'}).fill('make sure of');
 await page.getByRole('button',{name:'Проверить',exact:true}).click();
 await page.getByText('Вспомнил нужное слово').waitFor();
 await page.getByRole('button',{name:'Продолжить',exact:true}).click();
 await page.getByText('Узнать перевод',{exact:true}).waitFor();
 await page.getByRole('button',{name:'Продолжить',exact:true}).click();
 await page.getByRole('button',{name:'маршрут',exact:true}).click();
 await page.getByRole('button',{name:'Завершить',exact:true}).click();
 await page.getByText('Вспомнить без вариантов',{exact:true}).waitFor();
 await page.getByRole('button',{name:'Продолжить',exact:true}).click();
 await page.getByPlaceholder('Ваш ответ…').fill('commute');
 await page.getByRole('button',{name:'Проверить',exact:true}).click();
 await page.getByText('Верно!',{exact:true}).waitFor();
 await page.getByRole('button',{name:'Завершить',exact:true}).click();
 await page.getByText('Собрать предложение',{exact:true}).waitFor();
 await page.getByRole('button',{name:'Продолжить',exact:true}).click();
 for(const word of ['Send','the','itinerary.'])await page.getByRole('button',{name:word,exact:true}).click();
 await page.getByRole('button',{name:'Завершить',exact:true}).click();
 await page.getByText('Составить свою фразу',{exact:true}).waitFor();
 await page.getByRole('button',{name:'Продолжить',exact:true}).click();
 await page.getByRole('textbox',{name:'Своя фраза'}).fill('I commute to work by train.');
 await shot('03-own-phrase');
 await page.getByRole('button',{name:'Сохранить фразу',exact:true}).click();
 await page.getByText('Фраза сохранена',{exact:true}).waitFor();
 await page.getByRole('button',{name:'На сегодня всё',exact:true}).click();
 await page.getByText('На сегодня достаточно',{exact:true}).waitFor();
 await page.getByText('Сегодня · 6 мин в приложении',{exact:true}).waitFor();
 await shot('04-summary');
 await page.waitForFunction(()=>window.__cueDurations.includes(0.76));
 assert.equal(await page.evaluate(()=>window.__cueDurations.filter(x=>x===0.76).length),1);
 await page.waitForFunction(()=>true);
 await new Promise(r=>setTimeout(r,150));
 const flow=productEvents.find(e=>e.event_type==='flow_start'&&e.surface==='home_study');
 assert.ok(flow,'guided Study entry tracked');
 const chain=productEvents.filter(e=>e.flow_id===flow.flow_id);
 assert.ok(chain.some(e=>e.event_type==='study_done'&&e.answered===2&&e.outcome==='complete'));
 assert.ok(chain.some(e=>e.event_type==='offer'&&e.step==='context'));
 assert.ok(chain.some(e=>e.event_type==='round_start'&&e.step==='choice'));
 assert.ok(chain.some(e=>e.event_type==='round_end'&&e.step==='phrase'&&e.correct===null));
 assert.ok(chain.some(e=>e.event_type==='flow_stop'));
 assert.ok(productEvents.every(e=>!('text' in e)&&!('answer' in e)&&!('card_id' in e)));
 assert.equal(phrases.length,1);
 assert.deepEqual(starts.map(x=>x.session_type),['study','context_check','quiz_choice','quiz_typing_reverse','quiz_sentence','practice_phrase']);
 assert.equal(ends.length,6);
 assert.deepEqual(ends.map(x=>x.cards_reviewed),[2,1,1,1,1,1]);
 assert.deepEqual(ends.map(x=>x.correct_count),[null,1,1,1,1,null]);
 assert.ok(quizCalls.every(q=>q.flow==='true'&&q.language==='en'));
 assert.ok(quizCalls[0].focusIds.includes('41')&&quizCalls[0].focusIds.includes('42'));
 assert.deepEqual(errors,[]);
 // Quick start skips settings, and exiting an empty Study must not make a fake session.
 await page.getByRole('link',{name:'Готово',exact:true}).click();
 await page.getByRole('link',{name:/Квиз · выбор варианта/}).click();
 const cuesBeforeEmpty=await page.evaluate(()=>window.__cueDurations.filter(x=>[0.34,0.54,0.76].includes(x)).length);
 await page.getByText('Как переводится?',{exact:true}).waitFor();
 await page.getByRole('button',{name:'На сегодня всё',exact:true}).click();
 await page.getByText('На сегодня достаточно',{exact:true}).waitFor();
 assert.equal(await page.evaluate(()=>window.__cueDurations.filter(x=>[0.34,0.54,0.76].includes(x)).length),cuesBeforeEmpty);
 const before=starts.length;empty=true;
 await page.goto(base+'/study?flow=1');
 await page.getByText('Закрепим слова',{exact:true}).waitFor();
 assert.equal(starts.length,before);
 assert.deepEqual(errors,[]);
 focusEnabled=true;
 await page.goto(base+'/flow?start=focus');
 await page.getByText('Проверка через неделю: Articles',{exact:true}).waitFor();
 await page.getByRole('button',{name:'Продолжить',exact:true}).click();
 await page.getByRole('button',{name:'a',exact:true}).click();
 await page.getByRole('button',{name:'Завершить',exact:true}).click();
 await page.getByText('1 из 1 ответов',{exact:true}).waitFor();
 assert.deepEqual(focusAnswers,[{stage:'recheck',answers:[{id:100,answer:'a'}]}]);
 assert.deepEqual(errors,[]);
 console.log('Mobile guided learning: dashboard, study, context, choice, reverse typing, sentence, phrase, exit summary and quick start — PASS');
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
