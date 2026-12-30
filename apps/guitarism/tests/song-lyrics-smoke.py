"""Synthetic personal lyrics, focused song view and account sync; no real song text."""
from pathlib import Path
from urllib.parse import urlparse
import os,base64,mimetypes
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent.parent
base='http://127.0.0.1:3846'
docs={'alpha':({'notes':{'pos-g':'KEEP_SYNTHETIC_NOTE'}},1),'beta':({'notes':{}},1)}
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 ctx=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,service_workers='block')
 ctx.add_init_script("if(!sessionStorage.getItem('setup')){localStorage.setItem('langapp_credentials',btoa('alpha:demo'));sessionStorage.setItem('setup','1')}")
 def route(r):
  p=urlparse(r.request.url).path
  if p.startswith('/api/apps/guitarism/progress/'):
   user=base64.b64decode(r.request.headers['authorization'].split(' ')[1]).decode().split(':')[0]
   data,rev=docs[user]
   if r.request.method=='GET':r.fulfill(json={'data':data,'rev':rev})
   else:
    body=r.request.post_data_json
    if body.get('rev')!=rev:r.fulfill(status=409,json={'data':data,'rev':rev})
    else:docs[user]=(body['data'],rev+1);r.fulfill(json={'ok':True,'rev':rev+1})
   return
  f=root/p.removeprefix('/guitarism/');f=f if f.is_file() else root/'index.html'
  r.fulfill(body=f.read_bytes(),content_type=mimetypes.guess_type(f.name)[0] or 'application/octet-stream')
 ctx.route(base+'/**',route);ctx.route('https://**',lambda r:r.abort())
 page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(base+'/guitarism/#songs')
 page.locator('a.exitem.avail').first.click()
 song=page.evaluate('location.hash');sid=song.removeprefix('#song-');key='lyrics:sng-'+sid
 page.get_by_role('link',name='Играть с текстом').click()
 assert page.evaluate('location.hash')==song+'~play'
 assert page.get_by_role('button',name='▶ Старт').is_visible()
 assert page.get_by_role('link',name='← К разбору песни').is_visible()
 page.get_by_role('button',name='Добавить текст').click()
 text='[Am] Синтетическая строка\n[Dm7] <img src=x onerror=alert(1)>'
 page.get_by_role('textbox',name='Личный текст песни').fill(text)
 page.wait_for_timeout(1400)
 assert docs['alpha'][0]['notes'][key]==text
 assert docs['alpha'][0]['notes']['pos-g']=='KEEP_SYNTHETIC_NOTE'
 page.get_by_role('button',name='Готово').click()
 assert page.locator('.lyric-reader').inner_text()==text.replace('[Am]','Am').replace('[Dm7]','Dm7')
 assert page.locator('.lyric-chord').all_inner_texts()==['Am','Dm7']
 assert page.locator('.lyric-reader img').count()==0
 page.reload();page.get_by_text('Синтетическая строка',exact=False).wait_for()
 # Another account must never see or sync personal text from the first.
 page.evaluate("localStorage.setItem('langapp_credentials',btoa('beta:demo'));document.dispatchEvent(new Event('visibilitychange'))")
 page.get_by_role('button',name='Добавить текст').wait_for()
 assert page.locator('.lyric-reader').count()==0
 # Back to first account, remove text; concurrent stale server data must not revive it.
 page.evaluate("localStorage.setItem('langapp_credentials',btoa('alpha:demo'));document.dispatchEvent(new Event('visibilitychange'))")
 page.get_by_text('Синтетическая строка',exact=False).wait_for()
 data,rev=docs['alpha'];docs['alpha']=(data,rev+1)
 page.get_by_role('button',name='Изменить').click()
 page.get_by_role('textbox',name='Личный текст песни').fill('')
 page.get_by_role('button',name='Готово').click()
 page.wait_for_timeout(1500)
 assert docs['alpha'][0]['notes'][key]==''
 assert docs['alpha'][0]['notes']['pos-g']=='KEEP_SYNTHETIC_NOTE'
 page.reload();page.get_by_role('button',name='Добавить текст').wait_for()
 page.get_by_role('link',name='← К разбору песни').click()
 assert page.evaluate('location.hash')==song
 assert not errors,errors
 print('PASS: focused mobile view, user text/chord markers, escaped HTML, server sync, account isolation and conflict-safe deletion')
 browser.close()
