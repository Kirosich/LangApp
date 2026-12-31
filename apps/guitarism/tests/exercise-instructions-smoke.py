"""All exercise and song-stage instructions render, with synthetic unlocked local progress.
Neither private songbook content nor live accounts are used."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from urllib.parse import urlparse
import os,mimetypes,json,subprocess
root=Path(__file__).resolve().parent.parent
base='http://127.0.0.1:3857'
# Read public curriculum metadata from the same local artifact, not IIFE internals.
data=json.loads(subprocess.check_output(['node','-e',"const fs=require('fs'),vm=require('vm'),h=fs.readFileSync(process.argv[1],'utf8'),c={};vm.createContext(c);vm.runInContext(h.slice(h.indexOf('var TG='),h.indexOf('/* ---------- повторение ---------- */')),c);vm.runInContext(h.slice(h.indexOf('var SONGS=['),h.indexOf('var SNGI=')),c);console.log(JSON.stringify({ex:c.EX,songs:c.SONGS}))",str(root/'index.html')]))
seed={'s':{**{e['id']:'done' for e in data['ex']},**{'sng-'+g['id']:'done' for g in data['songs']}},'notes':{},'bpm':{},'hist':[],'rv':{},'days':[],'ts':{}}

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--mute-audio'])
    ctx=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,service_workers='block')
    ctx.add_init_script('localStorage.setItem("gitarism-v2:guest",'+json.dumps(json.dumps(seed))+')')
    def route(r):
        u=urlparse(r.request.url)
        if not u.path.startswith('/guitarism/'):
            r.fulfill(status=404,body='');return
        f=root/u.path.split('/guitarism/',1)[-1];f=f if f.is_file() else root/'index.html'
        r.fulfill(body=f.read_bytes(),content_type=mimetypes.guess_type(f.name)[0] or 'application/octet-stream')
    ctx.route(base+'/**',route);ctx.route('https://**',lambda r:r.abort())
    page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(base+'/guitarism/#overview')
    snapshot=page.evaluate("localStorage.getItem('gitarism-v2:guest')")
    ex_records=data['ex'];songs=data['songs']
    assert len(ex_records)==122 and len(set(e['id'] for e in ex_records))==122
    assert len(songs)==13 and sum(len(g['steps']) for g in songs)==62
    page.evaluate("location.hash='#ex-t-alt2'")
    expect(page.locator('h1')).to_have_text('Смена струн')
    expect(page.locator('.steps')).to_contain_text('3-я ↓, 2-я ↑')
    expect(page.locator('.steps')).to_contain_text('четвертями (одна нота на щелчок), затем восьмыми')
    expect(page.locator('.check')).to_contain_text('70 BPM ровными восьмыми')
    expect(page.locator('#bpmin')).to_have_value('70')
    # Full real hash route render, including original data from each card:
    result=page.evaluate("""async ([ex,songs])=>{
      const e=[];const navigate=(hash)=>new Promise(resolve=>{
        if(location.hash===hash){resolve();return}
        window.addEventListener('hashchange',()=>requestAnimationFrame(resolve),{once:true});location.hash=hash;
      });
      for(const x of ex){
        await navigate('#ex-'+x.id);
        const t=document.querySelector('h1')?.textContent;
        const steps=Array.from(document.querySelectorAll('.steps li')).map(el=>el.textContent);
        const checkpoint=document.querySelector('.check')?.textContent||'';
        if(t!==x.t||JSON.stringify(steps)!==JSON.stringify(x.steps)||!checkpoint.includes(x.check))e.push(x.id);
      }
      for(const g of songs){
        await navigate('#song-'+g.id);
        const steps=Array.from(document.querySelectorAll('.todo label span')).map(el=>el.textContent);
        if(JSON.stringify(steps)!==JSON.stringify(g.steps))e.push('song:'+g.id);
      }
      return e
    }""",[ex_records,songs])
    assert result==[],result
    assert page.evaluate("localStorage.getItem('gitarism-v2:guest')")==snapshot,'opening instructions changed progress'
    assert not errors,errors
    print('PASS: 122 exercise cards, 13 song pages / 62 song stages, alt picking notation and checkpoint, tempo, no progress mutations')
    browser.close()
