"""Synthetic live duel: second HTTP answer returns reveal now, stale poll can't undo it."""
from pathlib import Path
from urllib.parse import urlparse
import os,mimetypes
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent.parent/'dist';base='http://127.0.0.1:3842'
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 ctx=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,service_workers='block');ctx.add_init_script("localStorage.setItem('langapp_credentials',btoa('demo:demo'));localStorage.setItem('langapp_language','en');")
 q={'id':7,'phase':'question','q':0,'me':'me','other':'you','other_name':'Друг','total':2,'server_now':1000,'ms_left':7000,'question':{'prompt':'слово','options':['wrong','right','other']},'my_choice':None,'they_answered':True,'my_points':0,'their_points':0};rstate={**q,'phase':'reveal','server_now':1100,'ms_left':2500,'my_choice':1,'their_choice':0,'correct':1,'my_points':2}
 def route(r):
  p=urlparse(r.request.url).path
  if p.startswith('/api/'):
   data=[]
   if p=='/api/rooms/7':data=q # deliberately stale polls keep returning the old question
   elif p=='/api/rooms/7/answer':data={'ok':True,'state':rstate}
   elif p=='/api/appearance':data={'accent':'indigo'}
   elif p=='/api/backlog/settings':data=[{'language':'en','enabled':True,'new_cards_per_day':8},{'language':'kz','enabled':False,'new_cards_per_day':8}]
   elif p=='/api/notifications/inbox':data={'items':[],'unread':0}
   r.fulfill(json=data);return
  f=root/p.lstrip('/');f=f if f.is_file() else root/'index.html';r.fulfill(body=f.read_bytes(),content_type=mimetypes.guess_type(f.name)[0] or 'application/octet-stream')
 ctx.route(base+'/**',route);page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.goto(base+'/room/7')
 page.get_by_role('button',name='right',exact=True).click();page.get_by_text('ответ',exact=True).wait_for(timeout=1500);assert page.get_by_role('button',name='right',exact=True).is_disabled();assert 'border-emerald-500' in page.get_by_role('button',name='right',exact=True).get_attribute('class')
 page.wait_for_timeout(1600);assert page.get_by_text('ответ',exact=True).is_visible();assert not errors,errors
 print('PASS: immediate reveal from second answer, both answers visible, stale poll cannot revert')
 browser.close()
