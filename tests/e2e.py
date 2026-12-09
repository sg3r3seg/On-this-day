"""E2E smoke test. Wikipedia is mocked with tests/fixtures (the shell has no access to it).
Run: python3 tests/e2e.py   (needs playwright + chrome; serves the repo on :8765)"""
import json, subprocess, sys, time, os, re
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FIX = json.load(open(os.path.join(ROOT, 'tests/fixtures/onthisday-12-09.json'), encoding='utf-8'))
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8765', '--directory', ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
fails = []
def check(cond, msg):
    print(('PASS ' if cond else 'FAIL ') + msg)
    if not cond: fails.append(msg)

mode = {'he_available': False, 'break': False}
def route(r):
    url = r.request.url
    if 'fonts.g' in url: return r.abort()
    if 'rest_v1/feed/onthisday' in url:
        if mode['break']: return r.fulfill(status=500, body='boom')
        if '//he.' in url and not mode['he_available']: return r.fulfill(status=404, body='{}')
        return r.fulfill(status=200, content_type='application/json', headers={'access-control-allow-origin': '*'}, body=json.dumps(FIX))
    if 'translate.googleapis.com' in url:
        from urllib.parse import urlparse, parse_qs
        q = parse_qs(urlparse(url).query)['q'][0]
        return r.fulfill(status=200, content_type='application/json', headers={'access-control-allow-origin': '*'}, body=json.dumps([[['תרגום: ' + q[:20], q, None, None, 1]], None, 'en']))
    if 'w/api.php' in url:
        body = {'query': {'pages': {'1': {'title': 'Douglas Engelbart', 'langlinks': [{'lang': 'he', '*': 'דאגלס אנגלברט'}]}}}}
        return r.fulfill(status=200, content_type='application/json', headers={'access-control-allow-origin': '*'}, body=json.dumps(body))
    return r.continue_()

try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for name, vp in [('desktop', {'width': 1280, 'height': 900}), ('mobile', {'width': 390, 'height': 844})]:
            ctx = b.new_context(viewport=vp, is_mobile=(name == 'mobile'), has_touch=(name == 'mobile'))
            ctx.route('**/*', route)
            pg = ctx.new_page()
            errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'Failed to load resource' not in m.text else None)
            pg.goto('http://localhost:8765/index.html?m=12&d=9&lang=he')
            pg.wait_for_selector('.card')
            check(pg.evaluate('document.documentElement.dir') == 'rtl', f'{name}: RTL in Hebrew')
            check('בדצמבר' in pg.inner_text('#dateTitle'), f'{name}: Hebrew date title')
            check(pg.locator('.card').count() == 2, f'{name}: highlights tab shows 2 cards')
            check(pg.locator('#fallbackNote, .notice:visible').count() == 1, f'{name}: Hebrew fallback notice visible')
            pg.wait_for_function("[...document.querySelectorAll('.chip')].some(c=>c.textContent.includes('אנגלברט'))", timeout=5000)
            check(True, f'{name}: Hebrew article title resolved via langlinks')
            href = pg.locator('.chip:has-text("אנגלברט")').first.get_attribute('href')
            check('he.wikipedia.org' in href, f'{name}: chip links to Hebrew Wikipedia')
            check(pg.evaluate('document.documentElement.scrollWidth <= window.innerWidth + 1'), f'{name}: no horizontal overflow')
            # every tab works
            for tid in ['events', 'israel', 'sports', 'games', 'film', 'music', 'tech', 'births', 'deaths', 'holidays', 'timeline', 'highlights']:
                pg.click(f'#tab-{tid}')
                n = pg.locator('.card').count()
                cnt = int(pg.inner_text(f'#tab-{tid} .count'))
                if tid == 'timeline': cnt_cards = n; check(pg.locator('.era').count() > 0, f'{name}: timeline has era headings')
                check((n == min(cnt, 24)) if cnt else pg.locator('.state').count() == 1, f'{name}: tab {tid} renders {n} cards (count {cnt})')
            pg.click('#tab-events')
            # translation
            pg.click('#tab-highlights')
            first = pg.locator('.card').first
            orig = first.locator('.card-text').inner_text()
            first.locator('.tr-btn').click()
            pg.wait_for_function("document.querySelector('.card .card-text').textContent.startsWith('תרגום')", timeout=5000)
            check(first.locator('.tr-note').is_visible(), f'{name}: translated card shows machine-translation note')
            first.locator('.tr-btn').click()
            check(first.locator('.card-text').inner_text() == orig, f'{name}: toggle restores English original')
            check(first.locator('a.src').get_attribute('href').startswith('https://en.wikipedia.org/'), f'{name}: source link kept after translating')
            pg.click('#tab-events')
            pg.click('#translateAllBtn')
            pg.wait_for_function("[...document.querySelectorAll('.card .card-text')].every(t=>t.textContent.startsWith('תרגום'))", timeout=8000)
            check(True, f'{name}: translate-all translates every visible card')
            pg.click('#moreBtn')
            pg.wait_for_function("[...document.querySelectorAll('.card .card-text')].every(t=>t.textContent.startsWith('תרגום'))", timeout=8000)
            check(True, f'{name}: cards loaded afterwards are auto-translated')
            pg.click('#translateAllBtn')
            pg.wait_for_function("[...document.querySelectorAll('.card .card-text')].every(t=>!t.textContent.startsWith('תרגום'))", timeout=8000)
            check(True, f'{name}: translate-all toggles back to originals')
            # all card source links are real https links
            bad = pg.evaluate("[...document.querySelectorAll('.card a.src')].filter(a=>!/^https:\\/\\/(en|he)\\.wikipedia\\.org\\//.test(a.href)).length")
            check(bad == 0, f'{name}: every card has a Wikipedia source link')
            check(pg.locator('.card').count() > 24, f'{name}: load more appended cards')
            # year filter
            pg.fill('#yearInp', '1968'); pg.click('#searchForm button[type=submit]')
            pg.wait_for_selector('.year-chip:not([hidden])')
            pg.click('#tab-events')
            check(pg.locator('.card').count() == 1, f'{name}: year filter 1968 -> 1 card')
            pg.fill('#yearInp', '1111'); pg.click('#searchForm button[type=submit]')
            pg.wait_for_selector('.state')
            check(pg.locator('.state .nearby button').count() > 0, f'{name}: empty year shows nearby years, no invented events')
            pg.fill('#yearInp', '99999'); 
            check(pg.input_value('#yearInp') == '9999', f'{name}: year input limited to 4 digits')
            pg.fill('#yearInp', '0'); pg.click('#searchForm button[type=submit]')
            check(pg.locator('#formError').is_visible(), f'{name}: invalid year rejected')
            pg.fill('#yearInp', '')
            # day select follows month length
            pg.select_option('#monthSel', '2')
            check(pg.locator('#daySel option').count() == 29, f'{name}: February has 29 days')
            pg.select_option('#monthSel', '4')
            check(pg.locator('#daySel option').count() == 30, f'{name}: April has 30 days')
            pg.select_option('#monthSel', '12'); pg.select_option('#daySel', '9'); pg.click('#searchForm button[type=submit]')
            pg.wait_for_selector('.card')
            # history
            check(pg.locator('.hchip').count() >= 1, f'{name}: history chips recorded')
            # random + today
            pg.click('#randomBtn'); pg.wait_for_selector('.card')
            pg.click('#todayBtn'); pg.wait_for_selector('.card')
            # share
            pg.click('#shareBtn')
            check(pg.locator('#shareMenu a').count() >= 4, f'{name}: share menu has social links')
            ctx.grant_permissions(['clipboard-read', 'clipboard-write'])
            pg.click('#shareMenu button:has-text("קישור")')
            pg.wait_for_selector('#toast', state='visible', timeout=3000); check(True, f'{name}: copy-link toast')
            pg.keyboard.press('Escape')
            if name == 'mobile': pg.screenshot(path='/tmp/otd-mobile-he.png', full_page=False)
            else: pg.screenshot(path='/tmp/otd-desktop-he.png', full_page=False)
            # language toggle
            pg.click('#langBtn'); pg.wait_for_selector('.card')
            check(pg.evaluate('document.documentElement.dir') == 'ltr', f'{name}: LTR in English')
            check('December' in pg.inner_text('#dateTitle'), f'{name}: English date title')
            check(pg.locator('.tr-btn').count() == 0 and not pg.locator('#toolbar').is_visible(), f'{name}: no translate buttons in English UI')
            pg.click('#tab-timeline'); pg.wait_for_selector('.era')
            if name == 'desktop': pg.screenshot(path='/tmp/otd-desktop-en-timeline.png')
            check(pg.evaluate('document.documentElement.scrollWidth <= window.innerWidth + 1'), f'{name}: no horizontal overflow (EN timeline)')
            # error state + retry
            mode['break'] = True
            pg.goto('http://localhost:8765/index.html?m=3&d=5&lang=en')
            pg.wait_for_selector('.state')
            check(pg.locator('.state button').count() == 1, f'{name}: error state with retry')
            mode['break'] = False
            pg.click('.state button'); pg.wait_for_selector('.card')
            check(pg.locator('.card').count() > 0, f'{name}: retry recovers')
            check(not errs, f'{name}: no JS console errors {errs}')
            ctx.close()
        b.close()
finally:
    srv.terminate()
print('\nFAILED: %d' % len(fails) if fails else '\nALL E2E CHECKS PASSED')
sys.exit(1 if fails else 0)
