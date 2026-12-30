"""Synthetic mobile inbox and real AudioBufferSource playback checks; no production records."""
from pathlib import Path
from urllib.parse import urlparse,parse_qs
from datetime import datetime,timezone
import os,mimetypes
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent.parent/'dist';base='http://127.0.0.1:3839'
entries=[];pending=[]
def add(kind,text,path):
 item={'id':len(entries)+1,'kind':kind,'text':text,'path':path,'created_at':datetime.now(timezone.utc).isoformat(),'read_at':None};entries.append(item);pending.append(item)
def unread():return sum(x['read_at'] is None for x in entries)
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 ctx=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,service_workers='block')
 ctx.add_init_script('''localStorage.setItem('langapp_credentials',btoa('demo:demo'));localStorage.setItem('langapp_language','en');window.cues=[];const start=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...args){window.cues.push(Number(this.buffer.duration.toFixed(3)));return start.apply(this,args)};''')
 def route(r):
  url=urlparse(r.request.url);p=url.path
  if p.startswith('/api/'):
   data=[]
   if p=='/api/backlog/settings':data=[{'language':'en','enabled':True,'new_cards_per_day':8},{'language':'kz','enabled':False,'new_cards_per_day':8}]
   elif p=='/api/telegram':data={'enabled':False}
   elif p=='/api/notifications':data=list(pending);pending.clear()
   elif p=='/api/notifications/inbox':data={'items':list(reversed(entries)) if parse_qs(url.query).get('limit')!=['0'] else [],'unread':unread()}
   elif p=='/api/notifications/read':
    post=r.request.post_data_json; now=datetime.now(timezone.utc).isoformat()
    for item in entries:
     if item['id']==post.get('id') or item['id']<=post.get('through_id',0):item['read_at']=now
    data={'unread':unread()}
   r.fulfill(json=data);return
  f=root/p.lstrip('/');f=f if f.is_file() else root/'index.html';r.fulfill(body=f.read_bytes(),content_type=mimetypes.guess_type(f.name)[0] or 'application/octet-stream')
 ctx.route(base+'/**',route);page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(base+'/settings');bell=page.get_by_role('button',name='Уведомления',exact=True);bell.click();page.get_by_text('Пока тихо',exact=True).wait_for();page.get_by_role('button',name='Закрыть',exact=True).click()
 add('duel','Друг приглашает на дуэль','/room/42');page.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
 page.get_by_text('Друг приглашает на дуэль',exact=False).wait_for();page.wait_for_function('cues.includes(0.37)');assert unread()==1
 bell.click();page.get_by_role('dialog').get_by_text('Друг приглашает на дуэль').wait_for();assert page.get_by_text('За последние 30 дней · 1 новых',exact=True).is_visible()
 page.get_by_role('button',name='Прочитать все').click();page.wait_for_function("!document.querySelector('[aria-label=\"1 непрочитанных\"]')");assert unread()==0
 page.get_by_role('dialog').get_by_text('Друг приглашает на дуэль').wait_for();page.get_by_role('button',name='Закрыть',exact=True).click()
 add('badge','Новый бейдж: Неделя подряд','/progress');page.evaluate("document.dispatchEvent(new Event('visibilitychange'))");page.get_by_text('Новый бейдж: Неделя подряд').wait_for();page.wait_for_function('cues.includes(0.52)')
 page.get_by_role('checkbox',name='Звуки интерфейса').uncheck();before=page.evaluate('cues.length');add('duel','Новый вызов','/room/43');page.evaluate("document.dispatchEvent(new Event('visibilitychange'))");page.get_by_text('Новый вызов',exact=False).wait_for();page.wait_for_timeout(250);assert page.evaluate('cues.length')==before
 assert not errors,errors;print('PASS: duel clash, badge chime, private unread history, mark all, mute, no page errors')
 browser.close()
