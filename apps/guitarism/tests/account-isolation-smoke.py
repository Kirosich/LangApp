"""Synthetic account switch and legacy migration, never reads real practice data."""
from pathlib import Path
from urllib.parse import urlparse
import os,base64,mimetypes
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent.parent;base='http://127.0.0.1:3843';docs={};writes=[];sentinel='SYNTHETIC_PRIVATE_NOTE'
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 ctx=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,service_workers='block')
 ctx.add_init_script("""if(!sessionStorage.getItem('setup')){localStorage.setItem('langapp_credentials',btoa('alpha:demo'));localStorage.setItem('gitarism-v1',JSON.stringify({notes:{'pos-g':'SYNTHETIC_PRIVATE_NOTE'},days:['2026-12-12']}));localStorage.setItem('gitarism-v1-dirty','1');sessionStorage.setItem('setup','1');}""")
 def route(r):
  u=urlparse(r.request.url)
  if u.path.startswith('/api/apps/guitarism/progress/'):
   auth=r.request.headers.get('authorization','');user=base64.b64decode(auth.split(' ')[1]).decode().split(':')[0]
   if r.request.method=='GET':
    if user not in docs:r.fulfill(status=404,json={'error':'No progress','rev':0})
    else:r.fulfill(json={'data':docs[user][0],'rev':docs[user][1]})
   else:
    body=r.request.post_data_json;writes.append((user,body['data']));rev=docs.get(user,(None,0))[1]+1;docs[user]=(body['data'],rev);r.fulfill(json={'ok':True,'rev':rev})
   return
  p=root/u.path.removeprefix('/guitarism/');f=p if p.is_file() else root/'index.html';r.fulfill(body=f.read_bytes(),content_type=mimetypes.guess_type(f.name)[0] or 'application/octet-stream')
 ctx.route(base+'/**',route);ctx.route('https://**',lambda r:r.abort());page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda d:d.accept())
 page.goto(base+'/guitarism/');button=page.get_by_role('button',name='Импортировать мой прогресс');button.wait_for();page.wait_for_timeout(900)
 assert 'alpha' in docs and sentinel not in str(docs['alpha']),docs.keys();assert not any(sentinel in str(w[1]) for w in writes)
 button.click();page.wait_for_timeout(1200);assert sentinel in str(docs['alpha'])
 # A different login on the same device starts from its own account scope.
 page.evaluate("localStorage.setItem('langapp_credentials',btoa('beta:demo'));document.dispatchEvent(new Event('visibilitychange'))")
 page.wait_for_function("localStorage.getItem('gitarism-v2:account:beta')!==null || document.body.innerText.includes('Импортировать мой прогресс')")
 page.wait_for_timeout(1200);assert 'beta' in docs and sentinel not in str(docs['beta']);assert sentinel in str(docs['alpha'])
 assert not any(u=='beta' and sentinel in str(data) for u,data in writes)
 assert page.evaluate("localStorage.getItem('gitarism-v1')!==null") # preserve the legacy backup
 assert not errors,errors;print('PASS: legacy cache requires explicit import, new account never gets previous progress, backup retained')
 browser.close()
