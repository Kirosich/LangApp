"""Mobile personal course with visible, user-provided chord rows; no lyric fixtures from real songs."""
from pathlib import Path
from urllib.parse import urlparse
import json,os,mimetypes
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent.parent
base='http://127.0.0.1:3854'
def song(i,ch):
 return {'id':'song-'+('%020x'%i),'title':'Учебная песня '+str(i),'text':f'{ch}\n/Пробная строка /затем вторая.\n{ch}\nДлинная строка без маркеров из вымышленных слов для проверки переноса в очень узком экране.\n{ch}\nФинальная строка.'}
# source has both reliable slash markers and ambiguous columns, which must stay separate.
songs=[song(i,'Am C') for i in range(1,8)]+[song(i,'F#m Am') for i in range(8,12)]+[song(i,'E+5 Dm6') for i in range(12,16)]+[{'id':'song-'+'f'*20,'title':'Без аккордов','text':'Только условный текст.'}]
private_file=os.environ.get('GUITARISM_PRIVATE_SONGBOOK')
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 ctx=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,service_workers='block',color_scheme='dark')
 def route(r):
  p=urlparse(r.request.url).path
  f=root/p.removeprefix('/guitarism/');f=f if f.is_file() else root/'index.html'
  body=f.read_bytes()
  if f.name=='index.html':
   body=body.replace(b'})();\n</script>',b'window.__guitarTest={seed:(songs)=>{state=norm({notes:Object.fromEntries(songs.map(g=>["songbook:"+g.id,JSON.stringify(g)]))});render();},chosen:l=>personalChosen(l,personalPool()),done:l=>personalDone(l,personalPool()),open:l=>personalLevelOpen(l,personalPool()),metro:()=>M.on,counts:()=>[0,1,2,3].map(l=>personalPool().filter(g=>g.level===l).length),render:render};})();\n</script>')
  r.fulfill(body=body,content_type=mimetypes.guess_type(f.name)[0] or 'application/octet-stream')
 ctx.route(base+'/**',route);ctx.route('https://**',lambda r:r.abort());page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(base+'/guitarism/#songs')
 def seed(records):
  page.evaluate('songs=>__guitarTest.seed(songs)',records)
 seed(songs)
 assert page.get_by_text('Уровень 1 из 3').is_visible()
 assert page.locator('.course-pick').filter(has=page.get_by_role('button',name='Выбрать')).count()==6
 assert page.get_by_text('Без аккордов').count()==0
 for i in range(3):
  page.get_by_role('button',name='Выбрать',exact=True).first.click()
 assert page.get_by_text('Разучи выбранные песни').is_visible()
 assert page.get_by_role('button',name='Выбрать',exact=True).count()==0
 selection=page.evaluate('__guitarTest.chosen(1)')
 # cannot complete without all stages or select a locked level by action.
 for id in selection:
  page.goto(base+'/guitarism/#pstudy-'+id)
  assert page.get_by_role('button',name='Песня выучена ✓').is_disabled()
  for j in range(4):page.locator('input[data-act=personal-step]').nth(j).check()
  assert page.get_by_role('button',name='Песня выучена ✓').is_enabled()
  page.get_by_role('button',name='Песня выучена ✓').click()
  assert page.get_by_role('button',name='Повторить разбор').is_visible()
 page.goto(base+'/guitarism/#songs')
 assert page.get_by_text('Уровень 2 из 3').is_visible()
 assert page.evaluate('__guitarTest.done(1)')==3
 assert page.evaluate('__guitarTest.open(3)')==False
 page.get_by_role('button',name='Выбрать',exact=True).first.click()
 page.get_by_role('link',name='Учить',exact=True).click()
 page.get_by_role('link',name='Играть с текстом').click()
 assert not page.locator('.nav').is_visible() and not page.locator('.tabbar').is_visible()
 assert page.locator('.song-aligned').count()>0
 assert page.locator('.reader-source').text_content()==songs[7]['text']
 assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
 page.get_by_role('button',name='Размер текста').click()
 assert page.locator('.reader-sizehint').text_content()=='Текст 22 px'
 page.get_by_role('button',name='▶ Старт').click()
 assert page.get_by_role('button',name='■ Стоп').is_visible()
 page.get_by_role('link',name='Назад').click()
 assert not page.evaluate('__guitarTest.metro()')
 assert page.locator('.tabbar').is_visible()
 # private corpus: only aggregate metrics, no screenshot or text output
 if private_file:
  records=json.loads(Path(private_file).read_text())['songs'];seed(records)
  counts=page.evaluate('()=>__guitarTest.counts()')
  assert sum(counts)==105 and all(n>=3 for n in counts[1:]),counts
  for width in [320,390]:
   page.set_viewport_size({'width':width,'height':844})
   for g in records:
    page.evaluate('id=>{location.hash="#mysong-"+id;__guitarTest.render()}',g['id'])
    assert page.locator('.reader-source').text_content()==g['text']
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), (width,g['id'])
    assert page.locator('.reader-body').is_visible()
  print('PASS: private corpus 105 songs × 2 viewports, original source retained; levels/counts',counts)
 assert not errors,errors
 print('PASS: 3 selections, staged practice, level unlock, reader preserves source, compact metronome, no horizontal overflow, stop on exit')
 browser.close()
