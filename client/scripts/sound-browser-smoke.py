from pathlib import Path
from urllib.parse import urlparse, parse_qs
import os, mimetypes
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent.parent/'dist'
BASE='http://127.0.0.1:3838'
questions=[{'term':'apple','options':['яблоко','груша'],'correct_answer':'яблоко'},{'term':'tree','options':['дом','дерево'],'correct_answer':'дерево'}]
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 context=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,service_workers='block')
 context.add_init_script('''localStorage.setItem('langapp_credentials', btoa('demo:demo'));localStorage.setItem('langapp_language','en'); window.cueDurations=[]; window.spokenVolumes=[]; window.SpeechSynthesisUtterance=class {constructor(text){this.text=text;}}; window.speechSynthesis.getVoices=()=>[{lang:'en-US',name:'Test'}];window.speechSynthesis.cancel=()=>{};window.speechSynthesis.speak=u=>window.spokenVolumes.push(u.volume); const start=AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start=function(...args){window.cueDurations.push(Number(this.buffer.duration.toFixed(3)));return start.apply(this,args)};''')
 ended=False
 cards=[{'id':1,'term':'apple','translation_ru':'яблоко','direction':'recall','recall':{'prompt':'яблоко','hint':'a____','sentence':'I have an ___.'}}, *[{'id':i,'term':term,'translation_ru':ru,'direction':'recognize'} for i,term,ru in [(2,'tree','дерево'),(3,'book','книга'),(4,'cloud','облако')]]]
 for card in cards: card.update(language='en',theme='test')
 def route(r):
  global ended
  p=urlparse(r.request.url).path
  if p.startswith('/api/'):
   data=[]
   if p=='/api/backlog/settings': data=[{'language':'kz','enabled':False,'new_cards_per_day':8},{'language':'en','enabled':True,'new_cards_per_day':8}]
   elif p=='/api/stats': data={'by_theme':[]}
   elif p=='/api/cards/due': data=cards
   elif p.startswith('/api/cards/') and p.endswith('/review'): data={'leveled_up':False}
   elif p=='/api/quiz':
    if parse_qs(urlparse(r.request.url).query).get('type')==['typing']:
     data={'type':'typing','questions':[{'card_id':7,'term':'возвращаться','language':'en','expected_answer':'to come back','accepted_answers':[{'term':'to return','card_id':8}],'prompt_language':'ru'}]}
    else: data={'type':'choice','questions':questions}
   elif p=='/api/sessions/start': data={'id':1}
   elif p.endswith('/end') and '/sessions/' in p: ended=True;data={'newly_earned_badges':[]}
   elif p=='/api/quests': data={'daily':[{'code':'daily_session','goal':1,'done':ended}]}
   elif p=='/api/telegram': data={'enabled':False}
   r.fulfill(json=data);return
  f=root/p.lstrip('/')
  if not f.is_file(): f=root/'index.html'
  r.fulfill(body=f.read_bytes(),content_type=mimetypes.guess_type(f.name)[0] or 'application/octet-stream')
 context.route(BASE+'/**',route)
 page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(BASE+'/quiz'); page.get_by_role('button',name='Начать',exact=True).click();page.get_by_role('button',name='яблоко').click();page.wait_for_timeout(150)
 assert page.evaluate('cueDurations.filter(x=>x!==0.055)')==[0.115],page.evaluate('cueDurations')
 page.get_by_role('button',name='Далее',exact=True).click();page.get_by_role('button',name='дом',exact=True).click();page.wait_for_timeout(145)
 assert page.evaluate('cueDurations.filter(x=>x!==0.055)')==[0.115,0.125],page.evaluate('cueDurations')
 page.get_by_role('button',name='Завершить',exact=True).click();page.get_by_text('Результат',exact=True).wait_for();page.wait_for_timeout(450)
 assert page.evaluate('cueDurations.filter(x=>x!==0.055)')==[0.115,0.125,0.54],page.evaluate('cueDurations')
 assert 0.055 in page.evaluate('cueDurations'), page.evaluate('cueDurations')
 page.goto(BASE+'/study'); page.get_by_role('button',name='Подсказка',exact=True).click();page.wait_for_function('cueDurations.includes(0.15)');page.get_by_text('яблоко',exact=True).click();page.wait_for_function('cueDurations.includes(0.09)');
 assert page.get_by_role('button',name='Легко',exact=True).is_disabled()
 page.get_by_role('button',name='Произнести',exact=True).click();assert page.evaluate('spokenVolumes')==[0.3],page.evaluate('spokenVolumes')
 page.get_by_role('button',name='Трудно',exact=True).click();page.wait_for_function('cueDurations.includes(0.16)');
 for term,rating,duration in [('tree','Заново',0.13),('book','Хорошо',0.19),('cloud','Легко',0.26)]:
  page.get_by_text(term,exact=False).first.click();page.get_by_role('button',name=rating,exact=True).click();page.wait_for_function(f'cueDurations.includes({duration})')
 page.get_by_text('Сессия завершена',exact=True).wait_for();page.locator('.spark-reward').wait_for();page.wait_for_function('cueDurations.includes(0.34)');
 page.get_by_role('link',name='Настройки').click();toggle=page.get_by_role('checkbox',name='Звуки интерфейса');toggle.wait_for();toggle.uncheck();assert page.evaluate("localStorage.getItem('langapp.ui-sounds.v1')")=='off'
 slider=page.get_by_role('slider',name='Громкость озвучки');assert slider.input_value()=='30';slider.fill('45');assert page.evaluate("localStorage.getItem('langapp.voice-volume.v1')")=='45'
 page.goto(BASE+'/study');page.get_by_text('яблоко',exact=True).click();page.get_by_role('button',name='Произнести',exact=True).click();assert page.evaluate('spokenVolumes')==[0.45],page.evaluate('spokenVolumes');assert page.evaluate('cueDurations')==[],page.evaluate('cueDurations')
 page.goto(BASE+'/quiz');page.get_by_role('button',name='Начать',exact=True).click();page.get_by_role('button',name='яблоко').click();page.wait_for_timeout(150);assert page.evaluate('cueDurations')==[],page.evaluate('cueDurations')
 page.goto(BASE+'/quiz?type=typing');page.locator('select').filter(has=page.locator('option[value=ru_to_lang]')).select_option('ru_to_lang')
 page.get_by_role('button',name='Начать',exact=True).click();page.get_by_placeholder('Ваш ответ…').fill('return');page.get_by_role('button',name='Проверить',exact=True).click();page.get_by_text('Верно, подходит и этот вариант.',exact=False).wait_for();page.get_by_role('button',name='Завершить',exact=True).click();page.get_by_text('1 / 1',exact=True).wait_for()
 assert not errors,errors
 print('PASS: mobile layout: tap / correct / retry / daily quest / hint / flip / all ratings / mascot / mute persisted / voice 30% and 45% independently / no page errors')
 browser.close()
