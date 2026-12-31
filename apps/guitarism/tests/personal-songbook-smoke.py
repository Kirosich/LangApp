"""Synthetic file import, private account sync and personal song reader."""
from pathlib import Path
from urllib.parse import urlparse
import os,base64,mimetypes,json
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent.parent;base='http://127.0.0.1:3847'
docs={'alpha':({'notes':{'pos-g':'KEEP_SYNTHETIC_NOTE'}},1),'beta':({'notes':{}},1)}
song1={'id':'song-'+'a'*20,'title':'Синтетика А','text':'  Am\nСинтетическая строка <img src=x onerror=alert(1)>'}
song2={'id':'song-'+'b'*20,'title':'Синтетика Б','text':'Тестовая строка'}
def payload(songs):return {'name':'songs.json','mimeType':'application/json','buffer':json.dumps({'schema':'guitarism-personal-songs-v1','songs':songs},ensure_ascii=False).encode()}
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 ctx=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,service_workers='block')
 ctx.add_init_script("if(!sessionStorage.getItem('setup')){localStorage.setItem('langapp_credentials',btoa('alpha:demo'));sessionStorage.setItem('setup','1')}")
 def route(r):
  p=urlparse(r.request.url).path
  if p.startswith('/api/apps/guitarism/progress/'):
   user=base64.b64decode(r.request.headers['authorization'].split(' ')[1]).decode().split(':')[0];data,rev=docs[user]
   if r.request.method=='GET':r.fulfill(json={'data':data,'rev':rev})
   else:
    body=r.request.post_data_json
    if body.get('rev')!=rev:r.fulfill(status=409,json={'data':data,'rev':rev})
    else:docs[user]=(body['data'],rev+1);r.fulfill(json={'ok':True,'rev':rev+1})
   return
  f=root/p.removeprefix('/guitarism/');f=f if f.is_file() else root/'index.html'
  r.fulfill(body=f.read_bytes(),content_type=mimetypes.guess_type(f.name)[0] or 'application/octet-stream')
 ctx.route(base+'/**',route);ctx.route('https://**',lambda r:r.abort());page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda d:d.accept())
 page.goto(base+'/guitarism/#songs');page.get_by_role('link',name='Мои песни · 0').click()
 page.get_by_label('Файл сборника песен').set_input_files(payload([song1,song2]))
 page.get_by_text('Добавлено: 2 · уже было: 0.').wait_for()
 page.wait_for_timeout(1300)
 assert json.loads(docs['alpha'][0]['notes']['songbook:'+song1['id']])==song1
 assert docs['alpha'][0]['notes']['pos-g']=='KEEP_SYNTHETIC_NOTE'
 page.get_by_label('Файл сборника песен').set_input_files(payload([song1,song2]))
 page.get_by_text('Добавлено: 0 · уже было: 2.').wait_for()
 page.get_by_label('Файл сборника песен').set_input_files(payload([song1,{'id':'bad','title':'Bad','text':'test'}]))
 page.get_by_text('Сборник содержит неполную или повторяющуюся запись.').wait_for()
 page.get_by_label('Поиск моих песен').fill('Синтетика А')
 assert page.locator('#songbook-list a').count()==1
 page.get_by_role('link',name='Синтетика А').click()
 assert page.locator('.reader-source').text_content()==song1['text']
 assert page.locator('.reader-body').is_visible()
 assert page.locator('.personal-songreader img').count()==0
 assert page.get_by_role('button',name='▶ Старт').is_visible()
 page.get_by_role('button',name='Размер текста').click()
 assert page.locator('.reader-sizehint').text_content()=='Текст 22 px'
 page.get_by_text('Исходное форматирование и настройки').click()
 page.reload();page.locator('.reader-body').wait_for()
 page.evaluate("localStorage.setItem('langapp_credentials',btoa('beta:demo'));document.dispatchEvent(new Event('visibilitychange'))")
 page.get_by_text('Песня не найдена.').wait_for()
 assert not any(k.startswith('songbook:') for k in docs['beta'][0]['notes'])
 page.evaluate("localStorage.setItem('langapp_credentials',btoa('alpha:demo'));document.dispatchEvent(new Event('visibilitychange'))")
 page.locator('.reader-body').wait_for()
 data,rev=docs['alpha'];docs['alpha']=(data,rev+1)
 page.get_by_text('Исходное форматирование и настройки').click()
 page.get_by_role('button',name='Убрать из моих песен').click()
 page.get_by_role('heading',name='Библиотека').wait_for();page.wait_for_timeout(1500)
 assert docs['alpha'][0]['notes']['songbook:'+song1['id']]==''
 assert json.loads(docs['alpha'][0]['notes']['songbook:'+song2['id']])==song2
 assert not errors,errors
 print('PASS: private import, dedupe, invalid file rejection, search, preserved text, no injected HTML, sync/account isolation, conflict-safe removal')
 browser.close()
