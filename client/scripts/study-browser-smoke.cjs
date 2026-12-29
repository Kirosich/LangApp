// Run against built client in a disposable Playwright environment:
// npm run build; NODE_PATH=/path/to/playwright/node_modules node scripts/study-browser-smoke.cjs
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const root = process.env.CLIENT_DIST || path.resolve(__dirname,'../dist');
const mime = {'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml'};
const server = http.createServer((req,res)=>{
  const filename=path.join(root,new URL(req.url,'http://localhost').pathname);
  const file=fs.existsSync(filename)&&fs.statSync(filename).isFile()?filename:path.join(root,'index.html');
  res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');
  fs.createReadStream(file).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try {
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  const errors=[], ratings=[], contextAnswers=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{localStorage.setItem('langapp_credentials',btoa('test:fake'));localStorage.setItem('langapp_language','en');});
  const card={id:41,language:'en',term:'itinerary',translation_ru:'маршрут',theme:'travel',direction:'recognize',example_sentence:'Send the itinerary.'};
  await page.route('**/api/**', async route=>{
   const p=new URL(route.request().url()).pathname;
   const body=route.request().postDataJSON?.() || null;
   let data=[];
   if(p==='/api/cards/due')data=[card];
   else if(p==='/api/cards/41/direction')data={...card,direction:'recall',recall:{prompt:'маршрут',hint:'i________',sentence:'The ___ was ready.'}};
   else if(p==='/api/cards/41/review'){
    ratings.push(body);
    if(ratings.length===1)return route.abort('failed');
    data={card_id:41,leveled_up:false,xp_gained:10};
   }else if(p==='/api/sessions/start')data={id:1};
   else if(p.match(/\/api\/sessions\/\d+\/end/))data={newly_earned_badges:[]};
   else if(p==='/api/context-check/available')data={count:1};
   else if(p==='/api/context-check/next')data={question:{id:1,sentence:'Please ___ the door is locked.'}};
   else if(p==='/api/context-check/1/answer'){contextAnswers.push(body);data={id:1,outcome:'target',expected:'make sure',translation:'убедиться',sentence:'Please make sure the door is locked.'};}
   await route.fulfill({json:data});
  });
  await page.goto('http://127.0.0.1:'+server.address().port+'/study');
  await page.getByText('itinerary',{exact:true}).click();
  await page.getByRole('button',{name:/Узнаю, но сам не вспомню/}).click();
  await page.getByRole('button',{name:/Слово уже активное/}).waitFor();
  assert.equal(await page.getByText('Вспомни по-английски',{exact:true}).count(),0);
  await page.getByRole('button',{name:'Хорошо',exact:true}).click();
  await page.getByRole('button',{name:'Повторить отправку'}).waitFor();
  assert.equal(await page.getByText('itinerary',{exact:true}).count(),1);
  assert.equal(await page.getByRole('button',{name:'Хорошо',exact:true}).isDisabled(),true);
  await page.getByRole('button',{name:'Повторить отправку'}).click();
  await page.getByRole('button',{name:'Продолжить · слова в новом контексте'}).waitFor();
  assert.equal(ratings.length,2);
  assert.deepEqual(ratings[0],ratings[1]);
  assert.equal(ratings[0].asked_direction,'recognize');
  await page.getByRole('button',{name:'Продолжить · слова в новом контексте'}).click();
  const input=page.getByRole('textbox',{name:'Пропущенное слово'});
  await input.fill('make');await input.press('Space');await input.pressSequentially('sure');
  assert.equal(await input.inputValue(),'make sure');
  await page.getByRole('button',{name:'Проверить',exact:true}).click();
  await page.getByText('Вспомнил нужное слово').waitFor();
  await page.getByRole('button',{name:'На сегодня всё',exact:true}).click();
  await page.getByText('1 / 1',{exact:true}).waitFor();
  assert.deepEqual(contextAnswers,[{answer:'make sure'}]);
  assert.deepEqual(errors,[]);
  console.log('Mobile Study: original prompt, lost response, exact retry, context question, keyboard space, summary — PASS');
 } finally {await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
