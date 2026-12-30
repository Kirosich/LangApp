"""Muted mobile answer feedback, keyboard-visible labels, and no re-scoring. Synthetic API only."""
from pathlib import Path
from urllib.parse import urlparse, parse_qs
import os, mimetypes
from playwright.sync_api import sync_playwright, expect

root=Path(__file__).resolve().parent.parent/'dist'
base='http://127.0.0.1:3849'
questions=[{'card_id':1,'language':'en','term':'apple','correct_answer':'яблоко','options':['груша','яблоко']},
           {'card_id':2,'language':'en','term':'pear','correct_answer':'груша','options':['груша','яблоко']}]
ends=[]
starts=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
    ctx=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,reduced_motion='reduce',service_workers='block')
    ctx.add_init_script("""localStorage.setItem('langapp_credentials',btoa('test:fake'));localStorage.setItem('langapp_language','en');
        localStorage.setItem('langapp.ui-sounds.v1','off');
        window.SpeechSynthesisUtterance=class {constructor(text){this.text=text;}};Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[{lang:'en-US',name:'Synthetic'}],addEventListener:()=>{},removeEventListener:()=>{},cancel:()=>{},speak:()=>{}}});""")
    def route(r):
        u=urlparse(r.request.url);p=u.path; data=[]
        if p.startswith('/api/'):
            if p=='/api/stats':data={'by_theme':[]}
            elif p=='/api/notifications/inbox':data={'items':[],'unread':0}
            elif p=='/api/product-analytics/settings':data={'enabled':False}
            elif p=='/api/backlog/settings':data=[{'language':'en','enabled':True},{'language':'kz','enabled':False}]
            elif p=='/api/sessions/start':
                starts.append(r.request.post_data_json);data={'id':len(starts)}
            elif p.endswith('/end') and p.startswith('/api/sessions/'):
                ends.append(r.request.post_data_json);data={}
            elif p=='/api/quiz':
                kind=parse_qs(u.query)['type'][0]
                data={'type':kind,'questions':questions if kind!='typing' else [{'card_id':3,'language':'en','term':'яблоко','expected_answer':'apple','prompt_language':'ru'}]}
            r.fulfill(json=data);return
        f=root/p.lstrip('/');f=f if f.is_file() else root/'index.html'
        r.fulfill(body=f.read_bytes(),content_type=mimetypes.guess_type(f.name)[0] or 'application/octet-stream')
    ctx.route(base+'/**',route)
    page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    for kind in ('choice','listening'):
        page.goto(base+'/quiz?type='+kind)
        page.get_by_role('button',name='Начать',exact=True).click()
        status=page.locator('[role=status][aria-atomic=true]')
        wrong=page.get_by_role('button',name='груша',exact=True)
        right=page.get_by_role('button',name='яблоко',exact=True)
        expect(wrong).to_be_enabled();expect(status).to_have_text('')
        wrong.click();expect(status).to_contain_text('Правильный ответ: яблоко')
        expect(status).to_be_visible();expect(wrong).to_be_disabled();expect(right).to_be_disabled()
        page.get_by_role('button',name='Далее',exact=True).click()
        expect(status).to_have_text('');expect(wrong).to_be_enabled()
        wrong.click();expect(status).to_contain_text('Верно!');expect(wrong).to_be_disabled()
        page.get_by_role('button',name='Завершить',exact=True).click()
        expect(page.get_by_text('1 / 2',exact=True)).to_be_visible()
    page.goto(base+'/quiz?type=typing');page.get_by_role('button',name='Начать',exact=True).click()
    page.get_by_role('textbox',name='Ваш ответ').fill('apple');page.get_by_role('button',name='Проверить',exact=True).click()
    expect(page.locator('[role=status][aria-atomic=true]')).to_have_text('Верно!')
    page.get_by_role('button',name='Завершить',exact=True).click();expect(page.get_by_text('1 / 1',exact=True)).to_be_visible()
    assert not errors,errors
    assert [(e['cards_reviewed'],e['correct_count']) for e in ends]==[(2,1),(2,1),(1,1)],ends
    browser.close()
    print('PASS: muted mobile choice/listening wrong and correct feedback, reset, locked answers, labeled input, unchanged scores')
