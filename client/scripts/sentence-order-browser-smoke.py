"""Regression for duplicate word tiles: real built Quiz and guided flow, synthetic APIs only."""
from pathlib import Path
from urllib.parse import urlparse, parse_qs
import mimetypes, os, re
from playwright.sync_api import sync_playwright, expect

root = Path(os.environ.get('CLIENT_DIST', Path(__file__).resolve().parent.parent / 'dist'))
base = 'http://127.0.0.1:3851'
sentence = 'I tried to persuade him to stay.'
words = sentence.split()
question = {'card_id': 1, 'language': 'en', 'term': 'to persuade', 'translation_ru': 'уговаривать',
            'sentence': sentence, 'word_count': len(words),
            'words': [{'id': i, 'text': words[i]} for i in [5, 4, 2, 6, 1, 3, 0]]}
starts, ends, events = [], [], []
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH'),
                                 headless=True, args=['--no-sandbox', '--disable-dev-shm-usage'])
    ctx = browser.new_context(viewport={'width':390,'height':844}, is_mobile=True, has_touch=True,
                              reduced_motion='reduce', service_workers='block')
    ctx.add_init_script("""localStorage.setItem('langapp_credentials',btoa('test:fake'));
    localStorage.setItem('langapp_language','en');localStorage.setItem('langapp.ui-sounds.v1','off');""")
    def route(r):
        u = urlparse(r.request.url); p = u.path; data = []
        if p.startswith('/api/'):
            if p == '/api/stats': data = {'by_theme': [], 'minutes_by_language': {'en': {'today': 0}}}
            elif p == '/api/notifications/inbox': data = {'items': [], 'unread': 0}
            elif p == '/api/product-analytics/settings': data = {'enabled': True}
            elif p == '/api/product-analytics/event':
                events.append(r.request.post_data_json); r.fulfill(status=204, body=''); return
            elif p == '/api/backlog/settings': data = [{'language':'en','enabled':True},{'language':'kz','enabled':False}]
            elif p == '/api/context-check/available': data = {'count': 0}
            elif p == '/api/sessions/start': starts.append(r.request.post_data_json); data = {'id':len(starts)}
            elif p.startswith('/api/sessions/') and p.endswith('/end'): ends.append(r.request.post_data_json); data = {}
            elif p == '/api/quiz':
                kind = parse_qs(u.query)['type'][0]
                data = {'type':kind,'questions':[question] if kind == 'sentence' else []}
            r.fulfill(json=data); return
        f = root / p.lstrip('/'); f = f if f.is_file() else root / 'index.html'
        r.fulfill(body=f.read_bytes(), content_type=mimetypes.guess_type(f.name)[0] or 'application/octet-stream')
    ctx.route(base+'/**', route)
    page = ctx.new_page(); errors = []; page.on('pageerror', lambda e: errors.append(str(e)))
    def assemble_swapped(wrong=False):
        page.get_by_role('button',name='I',exact=True).click()
        page.get_by_role('button',name='tried',exact=True).click()
        page.get_by_role('button',name='to',exact=True).first.click()
        for w in (['him','persuade'] if wrong else ['persuade','him']):
            page.get_by_role('button',name=w,exact=True).click()
        page.get_by_role('button',name='to',exact=True).last.click()
        page.get_by_role('button',name='stay.',exact=True).click()
    # Standalone quiz: wrong ID order, but exact visible sentence.
    for wrong in (False, True):
        page.goto(base+'/quiz?type=sentence')
        page.get_by_role('button',name='Начать',exact=True).click()
        assemble_swapped(wrong)
        if wrong:
            expect(page.get_by_text('Не совсем — вот правильный порядок:',exact=True)).to_be_visible()
            for word in ('him','persuade'):
                expect(page.get_by_role('button',name=word,exact=True)).to_have_class(re.compile('border-red-500'))
        else:
            expect(page.get_by_text('Верно!',exact=True)).to_be_visible()
            for button in page.get_by_role('button',name='to',exact=True).all():
                expect(button).to_have_class(re.compile('border-emerald-500'))
        page.get_by_role('button',name='Завершить',exact=True).click()
        expect(page.get_by_text(('0' if wrong else '1')+' / 1',exact=True)).to_be_visible()
    # Same component in the guided sequence; earlier rounds return no questions.
    page.goto(base+'/flow')
    page.get_by_role('button',name='Продолжить',exact=True).click()
    expect(page.get_by_text('Собрать предложение',exact=True)).to_be_visible()
    assemble_swapped()
    expect(page.get_by_text('Верно!',exact=True)).to_be_visible()
    page.get_by_role('button',name='Завершить',exact=True).click()
    expect(page.get_by_text('1 из 1 ответов',exact=True)).to_be_visible()
    page.wait_for_timeout(150)
    assert [(e['cards_reviewed'],e['correct_count']) for e in ends] == [(1,1),(1,0),(1,1)], ends
    assert any(e['event_type']=='round_end' and e['step']=='sentence' and e['correct']==1 for e in events), events
    assert not errors, errors
    browser.close()
    print('PASS: duplicate tokens in both mobile quiz entries; wrong order rejected; visible feedback, totals, session and flow analytics agree')
