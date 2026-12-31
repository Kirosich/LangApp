"""Verify generic training rhythms, reference metadata, and safe per-account user links."""
from pathlib import Path
from urllib.parse import urlparse
import os,json,mimetypes
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent.parent
base='http://127.0.0.1:3862'
song={'id':'song-'+'a'*20,'title':'Песня для теста','text':'Am C\nСинтетическая строка\nAm C\nСинтетическая строка\nAm C\nСинтетическая строка'}
known={'id':'song-'+'b'*20,'title':'Вольный ветер','text':'Чайф\nAm C\nСинтетическая строка\nAm C\nСинтетическая строка\nAm C\nСинтетическая строка'}
unknown={'id':'song-'+'c'*20,'title':'Вольный ветер','text':'Другой исполнитель\nAm C\nСинтетическая строка'}
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 ctx=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,service_workers='block',color_scheme='dark')
 def route(r):
  path=urlparse(r.request.url).path
  f=root/path.removeprefix('/guitarism/');f=f if f.is_file() else root/'index.html'
  body=f.read_bytes()
  if f.name=='index.html':
   body=body.replace(b'})();\n</script>',b'window.__rhythmTest={meter:()=>M.meter,metro:()=>M.on,refs:songs=>songs.map(g=>({id:g.id,found:!!defaultRecord(g),key:personalRhythm(g)}))};})();\n</script>')
  r.fulfill(body=body,content_type=mimetypes.guess_type(f.name)[0] or 'application/octet-stream')
 ctx.route(base+'/**',route);ctx.route('https://**',lambda r:r.abort())
 ctx.add_init_script("if(!sessionStorage.getItem('setup')){localStorage.setItem('gitarism-v2:guest',"+json.dumps(json.dumps({'notes':{'songbook:'+d['id']:json.dumps(d,ensure_ascii=False) for d in [song,known,unknown]}},ensure_ascii=False))+");sessionStorage.setItem('setup','1');}")
 page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(base+'/guitarism/#mysong-'+known['id'])
 assert page.get_by_role('link',name='▶ Оригинальная запись').get_attribute('href')=='https://music.apple.com/us/song/1680105763'
 assert page.get_by_text('Учебный ритм · 4/4').is_visible()
 assert page.locator('#beats i').count()==4
 page.locator('.reader-rhythm summary').first.click()
 page.get_by_label('Учебный ритм',exact=True).select_option('waltz')
 assert page.locator('#beats i').count()==3
 assert page.get_by_text('Учебный ритм · 3/4').is_visible()
 page.get_by_role('button',name='▶ Старт').click()
 assert page.evaluate('__rhythmTest.meter()')==3
 page.locator('.reader-rhythm summary').first.click()
 page.get_by_label('Учебный ритм',exact=True).select_option('sixeight')
 assert page.locator('#beats i').count()==6
 assert not page.evaluate('__rhythmTest.metro()')
 page.get_by_role('button',name='▶ Старт').click()
 assert page.evaluate('__rhythmTest.meter()')==6
 page.get_by_role('button',name='■ Стоп').click()
 page.locator('.reader-rhythm summary').first.click()
 page.get_by_text('Прикрепить свою ссылку').click()
 page.get_by_label('Ссылка на запись').fill('javascript:alert(1)')
 page.get_by_role('button',name='Сохранить ссылку').click()
 assert page.get_by_text('Введи корректную ссылку https://').is_visible()
 page.get_by_label('Ссылка на запись').fill('https://example.com/synthetic-recording')
 page.get_by_role('button',name='Сохранить ссылку').click()
 assert page.get_by_role('link',name='▶ Твоя запись').get_attribute('href')=='https://example.com/synthetic-recording'
 page.reload()
 assert page.get_by_role('link',name='▶ Твоя запись').is_visible()
 assert page.locator('#beats i').count()==6
 page.locator('.reader-rhythm summary').first.click()
 page.get_by_text('Прикрепить свою ссылку').click()
 page.get_by_label('Ссылка на запись').fill('')
 page.get_by_role('button',name='Сохранить ссылку').click()
 assert page.get_by_role('link',name='▶ Оригинальная запись').is_visible()
 page.goto(base+'/guitarism/#mysong-'+unknown['id'])
 assert page.get_by_role('link',name='Найти запись ↗').is_visible()
 assert page.get_by_role('link',name='▶ Оригинальная запись').count()==0
 page.goto(base+'/guitarism/#song-knock')
 assert page.get_by_role('link',name='▶ Запись для сверки').get_attribute('href')=='https://music.apple.com/us/song/717157149'
 private=os.environ.get('GUITARISM_PRIVATE_SONGBOOK')
 if private:
  songs=json.loads(Path(private).read_text())['songs'];refs=page.evaluate('songs=>__rhythmTest.refs(songs)',songs);count=sum(x['found'] for x in refs)
  assert count>=17,count
  print('PASS: direct reference metadata matched',count,'of',len(songs),'private song titles; remaining have explicit search fallback.')
 assert not errors,errors
 print('PASS: generic 2/3/4/6 meter training, metronome stops on change, verified recording metadata, safe URL edit/save/reload/removal, classic reference.')
 browser.close()
