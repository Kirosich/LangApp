"""Mobile theme isolation and both light/dark palettes on synthetic accounts."""
from pathlib import Path
from urllib.parse import urlparse
import os,mimetypes,base64
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent.parent/'dist';base='http://127.0.0.1:3841';preferences={}
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 ctx=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,service_workers='block')
 ctx.add_init_script("if(!sessionStorage.getItem('initialized')){localStorage.setItem('langapp_credentials',btoa('alpha:demo'));sessionStorage.setItem('initialized','1');}localStorage.setItem('langapp_language','en');")
 def route(r):
  p=urlparse(r.request.url).path
  if p.startswith('/api/'):
   data=[];auth=r.request.headers.get('authorization','Basic '+base64.b64encode(b'alpha:demo').decode());user=base64.b64decode(auth.split(' ')[1]).decode().split(':')[0]
   if p=='/api/appearance':
    if r.request.method=='PUT': preferences[user]=r.request.post_data_json['accent']
    data={'accent':preferences.get(user,'indigo')}
   elif p=='/api/backlog/settings':data=[{'language':'en','enabled':True,'new_cards_per_day':8},{'language':'kz','enabled':False,'new_cards_per_day':8}]
   elif p=='/api/telegram':data={'enabled':False}
   elif p=='/api/stats':data={'due_today':0,'by_theme':[],'minutes_by_language':{'en':{'today':0}}}
   elif p=='/api/notifications/inbox':data={'items':[],'unread':0}
   elif p.startswith('/api/goals'):data={'goal':None}
   elif p=='/api/quests':data={'daily':[],'weekly':[]}
   elif p.startswith('/api/vocab'):data=None
   r.fulfill(json=data);return
  f=root/p.lstrip('/');f=f if f.is_file() else root/'index.html';r.fulfill(body=f.read_bytes(),content_type=mimetypes.guess_type(f.name)[0] or 'application/octet-stream')
 ctx.route(base+'/**',route);page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(base+'/settings');pink=page.get_by_role('button',name='Розовый',exact=True);pink.click();page.wait_for_function("document.documentElement.dataset.accent==='rose'");page.wait_for_function("getComputedStyle(document.documentElement).getPropertyValue('--color-indigo-600').trim()==='#be185d'")
 assert preferences['alpha']=='rose';page.reload();page.wait_for_function("document.documentElement.dataset.accent==='rose'")
 if os.environ.get('APPEARANCE_SHOT'):
  page.wait_for_timeout(300);page.screenshot(path=os.environ['APPEARANCE_SHOT'])
 page.get_by_role('button',name='Светлая тема').click();page.wait_for_function("document.documentElement.dataset.theme==='light'");assert page.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--color-neutral-950').trim()")=='#ffe4f0'
 if os.environ.get('APPEARANCE_LIGHT_SHOT'):
  page.wait_for_timeout(300);page.screenshot(path=os.environ['APPEARANCE_LIGHT_SHOT'])
 page.get_by_role('button',name='Выйти',exact=True).click();page.wait_for_function("document.documentElement.dataset.accent==='indigo'")
 page.locator('input[autocomplete=username]').fill('beta');page.locator('input[type=password]').fill('demo');page.get_by_role('button',name='Войти',exact=True).click();page.wait_for_url(base+'/settings');page.goto(base+'/settings');page.get_by_role('button',name='Индиго',exact=True).wait_for();assert page.evaluate("document.documentElement.dataset.accent")=='indigo'
 page.get_by_role('button',name='Мята',exact=True).click();page.wait_for_function("document.documentElement.dataset.accent==='mint'");assert preferences=={'alpha':'rose','beta':'mint'}
 assert not errors,errors;print('PASS: pink accent, light/dark, reload, account switch, isolated saved colors')
 browser.close()
