"""Synthetic blank score-page images, offline pack and account isolation."""
from pathlib import Path
from urllib.parse import urlparse
import os,base64,mimetypes,json,zipfile,io
from PIL import Image
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent.parent;base='http://127.0.0.1:3850';writes=[]
def pack(compression=zipfile.ZIP_STORED):
 png=io.BytesIO();Image.new('RGB',(160,220),'white').save(png,'WEBP')
 b=io.BytesIO()
 with zipfile.ZipFile(b,'w',compression=compression) as z:
  z.writestr('manifest.json',json.dumps({'schema':'guitarism-private-score-pack-v1','title':'Тестовый сборник','pieces':[{'id':'piece-001','title':'Тест 1','pages':['page-001.webp']},{'id':'piece-002','title':'Тест 2','pages':['page-002.webp']}]}))
  for n in range(1,3):z.writestr(f'page-{n:03d}.webp',png.getvalue())
 return {'name':'scorebook.zip','mimeType':'application/zip','buffer':b.getvalue()}
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 ctx=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,service_workers='block')
 ctx.add_init_script("if(!sessionStorage.getItem('setup')){localStorage.setItem('langapp_credentials',btoa('alpha:demo'));sessionStorage.setItem('setup','1')}")
 def route(r):
  p=urlparse(r.request.url).path
  if p.startswith('/api/apps/guitarism/progress/'):
   if r.request.method=='GET':r.fulfill(json={'data':{'notes':{}},'rev':1})
   else:writes.append(r.request.post_data_json);r.fulfill(json={'ok':True,'rev':2})
   return
  f=root/p.removeprefix('/guitarism/');f=f if f.is_file() else root/'index.html'
  r.fulfill(body=f.read_bytes(),content_type=mimetypes.guess_type(f.name)[0] or 'application/octet-stream')
 ctx.route(base+'/**',route);ctx.route('https://**',lambda r:r.abort())
 page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda d:d.accept())
 page.goto(base+'/guitarism/#songs');page.get_by_role('link',name='Ноты и табулатуры').click()
 page.get_by_label('Файл сборника нот').set_input_files(pack(zipfile.ZIP_DEFLATED))
 page.get_by_text('Не подходит формат сборника нот.').wait_for()
 page.get_by_label('Файл сборника нот').set_input_files(pack())
 page.get_by_text('Сборник сохранён на этом устройстве.').wait_for()
 assert page.get_by_text('2 произведений',exact=False).is_visible()
 page.get_by_role('searchbox',name='Поиск нот').fill('Тест 1')
 page.get_by_role('link',name='Тест 1').click()
 page.locator('.score-pages img').wait_for()
 page.wait_for_function("document.querySelector('.score-pages img')?.naturalWidth>0")
 assert page.get_by_role('button',name='▶ Старт').is_visible()
 page.get_by_role('button',name='Увеличить').click();assert page.locator('.score-pages.zoom').is_visible()
 page.reload();page.locator('.score-pages img').wait_for()
 page.wait_for_function("document.querySelector('.score-pages img')?.naturalWidth>0")
 page.evaluate("localStorage.setItem('langapp_credentials',btoa('beta:demo'));document.dispatchEvent(new Event('visibilitychange'))")
 page.get_by_text('Произведение недоступно на этом устройстве.',exact=False).wait_for()
 assert page.locator('.score-pages img').count()==0
 page.evaluate("localStorage.setItem('langapp_credentials',btoa('alpha:demo'));document.dispatchEvent(new Event('visibilitychange'))")
 page.locator('.score-pages img').wait_for()
 page.get_by_role('link',name='← Ноты и табулатуры').click()
 page.get_by_role('button',name='Удалить сборник с устройства').click()
 page.get_by_text('Импортировать сборник').wait_for()
 assert not writes
 assert not errors,errors
 print('PASS: private offline score import, strict ZIP validation, search, image, zoom, reload, account switch, removal, no progress writes')
 browser.close()
