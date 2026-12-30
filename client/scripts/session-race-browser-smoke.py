"""Synthetic mobile regressions: reordered network responses, session lifecycle and auth boundaries."""
from pathlib import Path
from urllib.parse import urlparse, parse_qs
from base64 import b64encode
import os, mimetypes
from playwright.sync_api import sync_playwright, expect

root=Path(__file__).resolve().parent.parent/'dist'
base='http://127.0.0.1:3860'
auth_a=b64encode(b'alpha:fake').decode();auth_b=b64encode(b'beta:fake').decode()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
    ctx=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,service_workers='block')
    ctx.add_init_script(f"if(!sessionStorage.getItem('initialized')){{localStorage.setItem('langapp_credentials','{auth_a}');localStorage.setItem('langapp_language','en');localStorage.setItem('langapp.ui-sounds.v1','off');sessionStorage.setItem('initialized','1');}}")
    starts=[];ends=[];pending_starts=[];pending_stats=[];pending_quizzes=[];hold_stats=False;hold_quiz=False;empty=False;two_questions=False
    def route(r):
        u=urlparse(r.request.url);p=u.path;q=parse_qs(u.query);lang=q.get('language',['en'])[0]
        auth=r.request.headers.get('authorization');data=[]
        if p.startswith('/api/'):
            if p=='/api/backlog/settings':data=[{'language':'en','enabled':True},{'language':'kz','enabled':True}]
            elif p=='/api/product-analytics/settings':data={'enabled':False}
            elif p=='/api/notifications/inbox':data={'items':[],'unread':0}
            elif p=='/api/quests':data={'daily':[],'weekly':[]}
            elif p=='/api/placement':data={'levels':[]}
            elif p=='/api/goals':data={'goal':None}
            elif p=='/api/vocab' or p.endswith('/weekly-recap'):data=None
            elif p=='/api/stats':
                data={'due_today':77 if lang=='en' else 3,'by_theme':[]}
                if hold_stats and lang=='en':pending_stats.append((r,data));return
            elif p=='/api/quiz':
                data={'type':'choice','questions':[] if empty else [{'card_id':1,'language':lang,'term':'apple' if lang=='en' else 'алма','correct_answer':'яблоко','options':['яблоко','груша']}]}
                if two_questions and data['questions']:data['questions'].append({**data['questions'][0],'card_id':2,'term':'pear','correct_answer':'груша'})
                if hold_quiz:pending_quizzes.append((r,data));return
            elif p=='/api/sessions/start':
                starts.append((auth,r.request.post_data_json));pending_starts.append((r,len(starts)));return
            elif p.startswith('/api/sessions/') and p.endswith('/end'):
                ends.append((auth,int(p.split('/')[3]),r.request.post_data_json));data={'newly_earned_badges':[]}
            r.fulfill(json=data);return
        f=root/p.lstrip('/');f=f if f.is_file() else root/'index.html';r.fulfill(body=f.read_bytes(),content_type=mimetypes.guess_type(f.name)[0] or 'application/octet-stream')
    ctx.route(base+'/**',route);page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    def wait_list(xs,n):
        for _ in range(100):
            if len(xs)>=n:return
            page.wait_for_timeout(25)
        assert len(xs)>=n,(xs,n)
    def release_start(i):
        wait_list(pending_starts,i+1);r,id=pending_starts[i];r.fulfill(json={'id':id})
    def start():
        page.get_by_role('button',name='Начать',exact=True).click();page.get_by_role('button',name='яблоко',exact=True).wait_for()
    def answer_and_finish():
        page.get_by_role('button',name='яблоко',exact=True).click();page.get_by_role('button',name='Завершить',exact=True).click();expect(page.get_by_text('1 / 1',exact=True)).to_be_visible()
    # Fast completed first round while server response is held. Then start round two before old response.
    page.goto(base+'/quiz?type=choice');start();wait_list(pending_starts,1);answer_and_finish()
    page.get_by_role('button',name='Новый квиз',exact=True).click();start();wait_list(pending_starts,2);answer_and_finish()
    release_start(1);release_start(0);wait_list(ends,2)
    assert sorted((id,b['cards_reviewed'],b['correct_count']) for _,id,b in ends)==[(1,1,1),(2,1,1)],ends
    # Empty round must not create a session, and a later real round must use its own ID.
    page.get_by_role('button',name='Новый квиз',exact=True).click();empty=True;page.get_by_role('button',name='Начать',exact=True).click();expect(page.get_by_text('Недостаточно карточек для этого квиза.')).to_be_visible();page.wait_for_timeout(150);assert len(starts)==2
    page.get_by_role('button',name='Назад',exact=True).click();empty=False;start();wait_list(pending_starts,3)
    page.get_by_role('button',name='яблоко',exact=True).click()
    # Explicit language switch exits old round, counts its existing answer under original language.
    page.locator('header + div select').select_option('kz');expect(page.get_by_text('Настройки упражнения')).to_be_visible();expect(page.get_by_text('apple',exact=True)).to_have_count(0)
    release_start(2);wait_list(ends,3);assert ends[-1][1]==3 and ends[-1][2]['cards_reviewed']==1 and starts[-1][1]['language']=='en'
    # Loading an old language quiz must not resurrect it on switching.
    hold_quiz=True;page.get_by_role('button',name='Начать',exact=True).click();wait_list(pending_quizzes,1);page.locator('header + div select').select_option('en');r,data=pending_quizzes[0];r.fulfill(json=data);page.wait_for_timeout(250);expect(page.get_by_text('Настройки упражнения')).to_be_visible();assert len(starts)==3;hold_quiz=False
    # Dashboard: delayed English response after Kazakh loads must not overwrite it.
    hold_stats=True;page.goto(base+'/');wait_list(pending_stats,1);page.locator('header + div select').select_option('kz');expect(page.get_by_role('link',name='Учить слова · 3')).to_be_visible()
    r,data=pending_stats[0];r.fulfill(json=data);page.wait_for_timeout(250);expect(page.get_by_role('link',name='Учить слова · 3')).to_be_visible();expect(page.get_by_role('link',name='Учить слова · 77')).to_have_count(0)
    # Finish a session before its ID arrives, then switch identity (shared-browser simulation).
    hold_stats=False;page.goto(base+'/quiz?type=choice');start();wait_list(pending_starts,4);answer_and_finish();page.evaluate(f"localStorage.setItem('langapp_credentials','{auth_b}')");release_start(3);page.wait_for_timeout(250);assert len(ends)==3,ends
    # A stale 401 from the first user's request cannot clear a later login.
    page.evaluate(f"localStorage.setItem('langapp_credentials','{auth_a}');localStorage.setItem('langapp_language','en')");hold_stats=True;page.goto(base+'/');wait_list(pending_stats,2);page.evaluate(f"localStorage.setItem('langapp_credentials','{auth_b}')");r,_=pending_stats[1];r.fulfill(status=401,json={'error':'Unauthorized'});page.wait_for_timeout(250);assert page.evaluate("localStorage.getItem('langapp_credentials')")==auth_b
    # Backgrounding longer than three minutes closes the first segment;
    # resuming the quiz must not carry the first answer into the second segment.
    hold_stats=False;two_questions=True;page.goto(base+'/quiz?type=choice');start();wait_list(pending_starts,5)
    page.get_by_role('button',name='яблоко',exact=True).click();page.get_by_role('button',name='Далее',exact=True).click()
    page.evaluate("""() => {window.__realNow=Date.now;window.__mockNow=Date.now();Date.now=()=>window.__mockNow;Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));}""")
    page.evaluate("""() => {window.__mockNow+=181000;Object.defineProperty(document,'hidden',{configurable:true,get:()=>false});document.dispatchEvent(new Event('visibilitychange'));Date.now=window.__realNow;delete document.hidden;}""")
    wait_list(pending_starts,6);page.get_by_role('button',name='груша',exact=True).click();page.get_by_role('button',name='Завершить',exact=True).click();expect(page.get_by_text('2 / 2',exact=True)).to_be_visible()
    release_start(5);release_start(4);wait_list(ends,5)
    segments={id:b for _,id,b in ends if id in (5,6)}
    assert set(segments)=={5,6} and all(b['cards_reviewed']==1 and b['correct_count']==1 for b in segments.values()),segments
    assert segments[5]['idle_seconds']>=180 and segments[6]['idle_seconds']==0,segments
    # Changing settings while a quiz query is in flight cannot relabel its session.
    hold_quiz=True;two_questions=False;page.get_by_role('button',name='Новый квиз',exact=True).click();page.get_by_role('button',name='Начать',exact=True).click();wait_list(pending_quizzes,2)
    page.get_by_role('button',name='Ввод с клавиатуры',exact=True).click();r,data=pending_quizzes[1];r.fulfill(json=data);wait_list(pending_starts,7);assert starts[-1][1]['session_type']=='quiz_choice',starts[-1]
    answer_and_finish();release_start(6);wait_list(ends,6);assert ends[-1][1]==7 and ends[-1][2]['cards_reviewed']==1
    assert not errors,errors
    browser.close();print('PASS: reordered session IDs, empty quiz, language navigation, dashboard race, cross-account end, stale 401, background split, frozen round type')
