"""Test production progress UI with real Recharts, delayed synthetic APIs and gestures."""
from pathlib import Path
from urllib.parse import urlparse, parse_qs
from datetime import date, timedelta
import mimetypes, os
from playwright.sync_api import sync_playwright, expect

root=Path(os.environ.get('CLIENT_DIST',Path(__file__).resolve().parent.parent/'dist'))
base='http://127.0.0.1:3854'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
    ctx=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,service_workers='block')
    ctx.add_init_script("""localStorage.setItem('langapp_credentials',btoa('test:fake'));localStorage.setItem('langapp_language','en');localStorage.setItem('langapp.ui-sounds.v1','off');""")
    page=ctx.new_page(); errors=[]; page.on('pageerror',lambda e:errors.append(str(e)))
    def route(r):
        u=urlparse(r.request.url); p=u.path; data=[]
        if p.startswith('/api/'):
            if p=='/api/stats': data={'by_theme':[],'due_today':7}
            elif p=='/api/appearance': data={'accent':'indigo'}
            elif p=='/api/backlog/settings': data=[{'language':'en','enabled':True},{'language':'kz','enabled':False}]
            elif p=='/api/quests': data={'daily':[],'weekly':[]}
            elif p=='/api/vocab': data={'known':1802,'language':'en','by_level':[{'level':'A1','known':800,'total':800},{'level':'A2','known':1002,'total':1200}],'tracking_since':'2026-12-30','history':[]}
            elif p=='/api/goals' or p=='/api/goals/preview': data={'goal':None}
            elif p=='/api/notifications/inbox': data={'items':[],'unread':0}
            elif p=='/api/product-analytics/settings': data={'enabled':False}
            elif p=='/api/placement': data={'levels':[]}
            elif p=='/api/context-check/summary': data={'target':0,'alternate':0,'other':0}
            elif p in ['/api/vocab/learned','/api/stats/time']:
                rr=parse_qs(u.query).get('range',['week'])[0]
                unit='month' if rr=='year' else 'day'
                n={'week':7,'month':30,'year':12}[rr]
                field='count' if 'vocab' in p else 'minutes'
                points=[{'key':f'2026-{i+1:02d}' if unit=='month' else (date(2026,12,31)-timedelta(days=n-1-i)).isoformat(),field:i+3} for i in range(n)]
                data={'range':rr,'unit':unit,'points':points,'total':sum(x[field] for x in points)}
            elif p not in ['/api/gamification/problem-cards','/api/gamification/badges','/api/gamification/heatmap','/api/gamification/cumulative','/api/gamification/topics-breakdown','/api/gamification/accuracy-trend','/api/gamification/listening-accuracy-trend','/api/gamification/milestones']:
                data={}
            r.fulfill(json=data);return
        f=root/p.lstrip('/'); f=f if f.is_file() else root/'index.html'
        r.fulfill(body=f.read_bytes(),content_type=mimetypes.guess_type(f.name)[0] or 'application/octet-stream')
    ctx.route(base+'/**',route)
    page.goto(base+'/progress')
    vp=page.locator('[data-progress-carousel]'); track=page.locator('[data-progress-track]'); dots=page.get_by_role('button',name='Страница',exact=False)
    expect(vp).to_be_visible()
    def aligned(i):
        expect(dots.nth(i)).to_have_attribute('aria-current','true')
        page.wait_for_function("""i => {const v=document.querySelector('[data-progress-carousel]');const t=document.querySelector('[data-progress-track]');const p=t.children[i];const a=v.getBoundingClientRect(),b=p.getBoundingClientRect();return Math.abs(a.left-b.left)<1 && Math.abs(a.width-b.width)<1 && v.scrollLeft===0 && Math.abs(a.height-b.height)<2 && [...t.children].every((x,j)=>x.inert===(i!==j));}""",arg=i,timeout=6000)
    aligned(0)
    # Tap dots including back and rapid transitions; tooltips/focus can't scroll the pager.
    dots.nth(1).tap(); aligned(1)
    page.get_by_role('tab',name='Месяц').tap(); aligned(1)
    expect(page.get_by_role('tab',name='Месяц')).to_have_attribute('aria-selected','true')
    page.get_by_role('tab',name='Год').tap(); aligned(1)
    expect(page.get_by_role('tab',name='Год')).to_have_attribute('aria-selected','true')
    page.get_by_role('tab',name='Неделя').tap(); aligned(1)
    vp.evaluate("(v)=>{v.scrollLeft=47;v.scrollTo(72,0)}"); aligned(1)
    # Real mobile touch input, starting over chart. Small drag snaps back.
    cd=ctx.new_cdp_session(page)
    def gesture(dx,dy=0,cancel=False):
        b=vp.bounding_box();sx=b['x']+b['width']/2;sy=b['y']+min(b['height']-25,135)
        def send(kind,x=None,y=None):
            points=[] if x is None else [{'x':x,'y':y,'id':1}]
            cd.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':points})
        send('touchStart',sx,sy)
        for j in range(1,5):
            send('touchMove',sx+dx*j/4,sy+dy*j/4)
            page.wait_for_timeout(20)
        send('touchCancel' if cancel else 'touchEnd')
    gesture(-25); aligned(1)
    gesture(-125,cancel=True); aligned(1)
    gesture(-125); aligned(2)
    gesture(130); aligned(1)
    # change orientation/width while selected then switch back; no manual nudge needed.
    page.set_viewport_size({'width':320,'height':780}); aligned(1)
    page.set_viewport_size({'width':430,'height':900}); aligned(1)
    dots.nth(2).tap(); dots.nth(0).tap(); aligned(0)
    dots.nth(1).tap(); aligned(1)
    page.screenshot(path='/tmp/progress-aligned.png')
    assert not errors, errors
    print('PASS: actual Progress/Recharts; all page geometry aligned after dots, taps, short/cancelled/completed swipes, viewport changes, and attempted scroll; range tabs usable')
    browser.close()
