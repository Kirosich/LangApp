"""Mobile metronome controls in the static app. Synthetic guest storage; only generic beat clicks."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import os, mimetypes
root=Path(__file__).resolve().parent.parent
base='http://127.0.0.1:3844'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--mute-audio'])
    ctx=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,service_workers='block')
    ctx.add_init_script("""window.__beatProbe={starts:0,stops:0};const start=OscillatorNode.prototype.start,stop=OscillatorNode.prototype.stop;OscillatorNode.prototype.start=function(...args){window.__beatProbe.starts++;return start.apply(this,args)};OscillatorNode.prototype.stop=function(...args){window.__beatProbe.stops++;return stop.apply(this,args)};""")
    def route(r):
        p=root/r.request.url.split('/guitarism/',1)[-1].split('?',1)[0];f=p if p.is_file() else root/'index.html';r.fulfill(body=f.read_bytes(),content_type=mimetypes.guess_type(f.name)[0] or 'application/octet-stream')
    ctx.route(base+'/**',route);ctx.route('https://**',lambda r:r.abort())
    page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(base+'/guitarism/#ex-pos-g');start=page.locator('#mbtn');expect(start).to_have_text('▶ Старт')
    page.locator('#mmode').select_option('eighth');start.click();expect(start).to_have_text('■ Стоп');page.wait_for_function('window.__beatProbe.starts>=2')
    start.click();expect(start).to_have_text('▶ Старт');page.wait_for_timeout(400);before=page.evaluate('window.__beatProbe.starts');page.wait_for_timeout(650);assert page.evaluate('window.__beatProbe.starts')==before
    start.click();page.evaluate("Object.defineProperty(document,'visibilityState',{configurable:true,get:()=> 'hidden'});document.dispatchEvent(new Event('visibilitychange'))");expect(start).to_have_text('▶ Старт')
    page.evaluate("delete document.visibilityState;document.dispatchEvent(new Event('visibilitychange'))");expect(start).to_have_text('▶ Старт')
    start.click();page.evaluate("location.hash='#overview'");expect(page.locator('#mbtn')).to_have_count(0);page.evaluate("location.hash='#ex-pos-g'");expect(start).to_have_text('▶ Старт');assert not errors,errors
    browser.close();print('PASS: mobile metronome start/stop, eighth-note click queue, visibility pause and navigation cleanup')
