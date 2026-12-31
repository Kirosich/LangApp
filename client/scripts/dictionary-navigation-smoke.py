"""Built UI: dictionary lookup, detail/actions, route compatibility and practice navigation.
All API responses are synthetic; no live account or data is used."""
from pathlib import Path
from urllib.parse import urlparse, parse_qs
import mimetypes, os
from playwright.sync_api import sync_playwright, expect

root = Path(os.environ.get('CLIENT_DIST', Path(__file__).resolve().parent.parent / 'dist'))
base = 'http://127.0.0.1:3852'
cards = [
    {'id':1,'language':'en','term':'encourage','translation_ru':'вдохновлять','theme':'music','status':'active','mastered_at':None,'transcription':'/ɪnˈkʌrɪdʒ/','example_sentence':'Books encourage me to create.','progress':{'fsrs_due':'2027-01-03T10:00:00Z'},'usage':None},
    {'id':2,'language':'en','term':'return','translation_ru':'возвращаться','theme':'life','status':'backlog','mastered_at':'2026-12-30','progress':None},
    {'id':3,'language':'kz','term':'сәлем','translation_ru':'привет','theme':'life','status':'active','mastered_at':None,'progress':None},
] + [{'id':i,'language':'en','term':f'word {i:03}','translation_ru':f'слово {i}','theme':'life','status':'backlog','mastered_at':None,'progress':None} for i in range(4,130)]
events, mutations = [], []
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH'),
                                 headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
    ctx=browser.new_context(viewport={'width':320,'height':780},is_mobile=True,has_touch=True,service_workers='block')
    ctx.add_init_script("""localStorage.setItem('langapp_credentials',btoa('test:fake'));localStorage.setItem('langapp_language','en');localStorage.setItem('langapp.ui-sounds.v1','off');""")
    def route(r):
        u=urlparse(r.request.url); p=u.path; data=[]
        if p.startswith('/api/'):
            if p == '/api/cards':
                q=parse_qs(u.query)
                data=[c for c in cards if not q.get('language') or c['language']==q['language'][0]]
            elif p.startswith('/api/cards/') and r.request.method=='POST':
                mutations.append(p)
                cid=int(p.split('/')[3]); card=next(c for c in cards if c['id']==cid)
                card['mastered_at']=None if p.endswith('/unmaster') else '2026-12-31'
                data={}
            elif p == '/api/stats': data={'by_theme':[],'due_today':7,'minutes_by_language':{}}
            elif p == '/api/appearance': data={'accent':'rose'}
            elif p == '/api/quests': data={'daily':[],'weekly':[]}
            elif p == '/api/vocab': data={'known':1,'by_level':[],'tracking_since':'2026-12-30'}
            elif p == '/api/goals': data={'goal':None}
            elif p == '/api/notifications/inbox': data={'items':[],'unread':0}
            elif p == '/api/product-analytics/settings': data={'enabled':True}
            elif p == '/api/product-analytics/event':
                events.append(r.request.post_data_json); r.fulfill(status=204,body=''); return
            elif p == '/api/backlog/settings': data=[{'language':'en','enabled':True},{'language':'kz','enabled':True}]
            r.fulfill(json=data); return
        f=root/p.lstrip('/'); f=f if f.is_file() else root/'index.html'
        r.fulfill(body=f.read_bytes(),content_type=mimetypes.guess_type(f.name)[0] or 'application/octet-stream')
    ctx.route(base+'/**',route)
    page=ctx.new_page(); errors=[]; page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(base+'/learn/vocabulary')
    expect(page.get_by_role('heading',name='Словарь',exact=True)).to_be_visible()
    expect(page.get_by_role('navigation').get_by_role('link',name='Сегодня')).to_have_attribute('aria-current','page')
    expect(page.get_by_role('navigation').get_by_role('link',name='Словарь')).to_have_count(0)
    assert page.url.endswith('/browse'), page.url
    expect(page.get_by_text('128 слов')).to_be_visible()
    expect(page.get_by_role('button',name='Показать ещё 48')).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth && document.querySelector('main').scrollWidth <= innerWidth")
    assert page.locator('nav a').count()==3
    expect(page.get_by_role('navigation').get_by_role('link',name='Настройки')).to_have_count(0)
    expect(page.locator('header').get_by_role('link',name='Настройки')).to_have_attribute('href','/settings')
    assert page.locator('header').get_by_role('link',name='Настройки').bounding_box()['x'] < page.get_by_role('button',name='Уведомления').bounding_box()['x']
    gear=page.locator('header').get_by_role('link',name='Настройки').locator('svg')
    sun=page.get_by_role('button',name='Светлая тема').locator('svg')
    assert gear.locator('path').get_attribute('d').endswith('Z')
    assert not sun.locator('path').get_attribute('d').endswith('Z')
    expect(gear).to_have_attribute('width','20')

    assert page.evaluate("document.querySelector('header').scrollWidth <= innerWidth")
    search=page.get_by_role('searchbox')
    search.fill('вдохновлять')
    expect(page.get_by_text('Найдено: 1 из 128')).to_be_visible()
    expect(page.get_by_role('button',name='encourage вдохновлять В изучении')).to_be_visible()
    page.get_by_role('button',name='encourage вдохновлять В изучении').click()
    expect(page.get_by_text('Books encourage me to create.')).to_be_visible()
    expect(page.get_by_text('Следующее повторение: 2027-01-03')).to_be_visible()
    expect(page.get_by_role('link',name='Изменить')).to_have_attribute('href','/cards/1/edit')
    page.get_by_role('button',name='Отметить «знаю»').click()
    expect(page.get_by_role('button',name='encourage вдохновлять Отмечено «знаю»')).to_be_visible()
    page.get_by_role('button',name='Вернуть в изучение').click()
    expect(page.get_by_role('button',name='encourage вдохновлять В изучении')).to_be_visible()
    assert mutations==['/api/cards/1/master','/api/cards/1/unmaster']
    search.fill(''); page.get_by_role('button',name='Фильтры').click()
    page.get_by_label('Статус').select_option('mastered')
    expect(page.get_by_text('Найдено: 1 из 128 · фильтры включены')).to_be_visible()
    expect(page.get_by_role('button',name='return возвращаться Отмечено «знаю»')).to_be_visible()
    page.get_by_role('button',name='Сбросить фильтры').click()
    page.get_by_label('Тема',exact=True).select_option('music')
    expect(page.get_by_text('Найдено: 1 из 128 · фильтры включены')).to_be_visible()
    page.get_by_role('button',name='Сбросить фильтры').click()
    page.get_by_role('button',name='Фильтры').click()
    page.get_by_role('button',name='Показать ещё 48').click()
    expect(page.get_by_text('word 129',exact=True)).to_be_visible()
    page.get_by_role('navigation').get_by_role('link',name='Практика').click()
    expect(page.get_by_role('heading',name='Практика')).to_be_visible()
    expected=['/quiz','/study','/learn/leech-drill','/theory?tab=dialogues','/theory?tab=reading','/writing','/theory','/learn/exams','/guitarism/']
    actual=page.locator('main a').evaluate_all('(links)=>links.map(a=>a.getAttribute("href"))')
    assert actual==expected, actual
    page.get_by_role('link',name='Квизы',exact=False).click()
    expect(page.get_by_text('Практика',exact=True).first).to_be_visible()
    assert page.url.endswith('/quiz')
    expect(page.locator('nav a[aria-current="page"]')).to_have_text('Практика')
    page.get_by_role('navigation').get_by_role('link',name='Сегодня').click()
    expect(page.get_by_role('heading',name='Сегодня')).to_be_visible()
    expect(page.get_by_role('link',name='Учить слова',exact=False)).to_have_attribute('href','/study?flow=1&from=home')
    expect(page.get_by_role('link',name='Прогресс словарного запаса')).to_have_attribute('href','/progress')
    expect(page.get_by_role('link',name='Все слова')).to_have_attribute('href','/browse')
    page.get_by_role('link',name='Все слова').click()
    expect(page.get_by_text('128 слов')).to_be_visible()
    expect(page.get_by_role('searchbox')).to_be_in_viewport()
    page.locator('select').last.select_option('kz')
    expect(page.get_by_text('1 слово',exact=True)).to_be_visible()
    expect(page.get_by_text('сәлем',exact=True)).to_be_visible()
    expect(page.get_by_text('encourage',exact=True)).to_have_count(0)
    page.get_by_role('button',name='Светлая тема').click()
    expect(page.locator('html')).to_have_attribute('data-theme','light')
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth && document.querySelector('main').scrollWidth <= innerWidth")
    page.locator('select').last.select_option('en')
    expect(page.get_by_text('128 слов')).to_be_visible()
    page.set_viewport_size({'width':390,'height':844})
    page.get_by_role('button',name='Тёмная тема').click()
    page.screenshot(path='/tmp/dictionary-mobile.png')
    page.get_by_role('navigation').get_by_role('link',name='Практика').click()
    page.screenshot(path='/tmp/practice-mobile.png')
    page.locator('header').get_by_role('link',name='Настройки').click()
    expect(page.get_by_role('heading',name='Настройки',exact=True)).to_be_visible()
    expect(page.locator('header').get_by_role('link',name='Настройки')).to_have_attribute('aria-current','page')
    expect(page.locator('nav a[aria-current=page]')).to_have_count(0)
    assert not errors, errors
    assert any(e.get('surface')=='dictionary' for e in events), events
    print('PASS: legacy dictionary route, 3 tabs, header settings, home dictionary entry, search in both languages, pagination, details, reversible known mark, filters, all practice links, guided home entry, language isolation, rose/light/dark, 320px overflow, analytics')
    browser.close()
