"""Exercise the actual published data at a mobile width and a project URL prefix."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import json
import os
import threading
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
slug = json.loads((ROOT / 'tool.json').read_text())['id']

class Handler(SimpleHTTPRequestHandler):
    def translate_path(self, path):
        prefix = '/' + slug + '/'
        if path.startswith(prefix):
            path = '/' + path[len(prefix):]
        return super().translate_path(path)
    def log_message(self, *args):
        pass

server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=str(ROOT/'dist')))
threading.Thread(target=server.serve_forever, daemon=True).start()
try:
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None)
        page = browser.new_page(viewport={'width':390,'height':844})
        errors = []
        page.on('pageerror',lambda err: errors.append(str(err)))
        page.goto(f'http://127.0.0.1:{server.server_port}/{slug}/')
        expect(page.locator('#rows article').first).to_be_visible()
        expect(page.locator('#rows')).to_contain_text('rue de Meaux')
        expect(page.locator('#plates')).to_contain_text('GUIBORD STREET')
        page.click('#advance')
        expect(page.locator('#plates')).to_contain_text('GILFORD')
        assert '#sign=gilford.1879' in page.url
        page.reload()
        expect(page.locator('#atlas')).to_be_visible()
        expect(page.locator('#caption')).to_contain_text('deliberately')
        page.click('#zoom')
        expect(page.locator('#zoom')).to_have_attribute('aria-pressed','true')
        assert page.locator('#scan img').evaluate('img=>img.naturalWidth') == 960
        (ROOT/'browser-checks').mkdir(exist_ok=True)
        page.screenshot(path=str(ROOT/'browser-checks/gilford.png'))
        page.click('#evidence summary')
        expect(page.locator('#originals article')).to_have_count(2)
        expect(page.locator('#originals')).to_contain_text('1804-1869')
        expect(page.locator('#originals')).to_contain_text('1809-1869')
        expect(page.locator('#municipal')).to_have_attribute('href',json.loads((ROOT/'web/config.json').read_text())['sources'][0]['files']['municipal.csv'])
        page.locator('#stops button').last.click()
        expect(page.locator('#caption')).to_contain_text('March 31, 1809')
        page.click('#advance')
        for width in (320,1200):
            page.set_viewport_size({'width':width,'height':900})
            page.locator('#trails button').nth(1).click()
            page.click('#advance')
            expect(page.locator('#plates')).to_contain_text('HMCS DUNVER')
            page.click('#advance')
            expect(page.locator('#plates')).to_contain_text('rue Dunver')
            page.click('#advance')
            expect(page.locator('#caption')).to_contain_text('Royston')
            page.locator('#trails button').nth(2).click()
            page.click('#advance')
            expect(page.locator('#caption')).to_contain_text('July 23, 1953')
            expect(page.locator('#plates > div').first).to_contain_text('rue Wellington')
            page.click('#evidence summary')
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            page.locator('#trails button').first.click()
            page.click('#advance')
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.click('#evidence summary')
        page.click('#originals a[href*="id=979"]')
        expect(page.locator('#rows h3')).to_have_text('rue Gilford')
        expect(page.locator('#signs')).to_be_hidden()
        page.set_viewport_size({'width':390,'height':844})
        page.locator('#q').fill('zzzz-absent-place')
        page.get_by_role('button',name='Find place names').click()
        expect(page.locator('#status')).to_contain_text('No matching')
        page.locator('#clear').click()
        page.locator('#borough').select_option('Saint-Léonard')
        expect(page.locator('#rows article').first).to_contain_text('Saint-Léonard')
        page.get_by_role('button',name='Next').click()
        expect(page.locator('#status')).to_contain_text('Showing 11')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        (ROOT/'browser-checks').mkdir(exist_ok=True)
        page.screenshot(path=str(ROOT/'browser-checks/mobile.png'))
        page.reload()
        expect(page.locator('#status')).to_contain_text('Showing 11')
        page.locator('#clear').click()
        page.locator('#former').check()
        expect(page.locator('#rows article')).to_have_count(10)
        assert all('Former name' in entry for entry in page.locator('#rows article').all_inner_texts())
        page.locator('.solo').last.click()
        expect(page.locator('#status')).to_contain_text('Place 10 of')
        page.locator('#later').click()
        expect(page.locator('#status')).to_contain_text('Place 11 of')
        name = page.locator('#rows h3').inner_text()
        page.reload()
        expect(page.locator('#rows h3')).to_have_text(name)
        expect(page.locator('#former')).to_be_checked()
        page.click('#earlier')
        expect(page.locator('#status')).to_contain_text('Place 10 of')
        page.click('#later')
        page.click('#back')
        expect(page.locator('#status')).to_contain_text('Showing 11')
        expect(page.locator('#rows h3').first).to_have_text(name)
        expect(page.locator('.solo').first).to_be_focused()
        page.click('#random')
        expect(page.locator('#rows h3')).to_have_count(1)
        expect(page.locator('#former')).not_to_be_checked()
        assert 'story=' in page.url
        page.set_viewport_size({'width':320,'height':900})
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.goto(f'http://127.0.0.1:{server.server_port}/{slug}/?id=5387')
        expect(page.locator('#rows h3')).to_have_text('rue de Meaux')
        page.locator('#q').fill('jeanne-mance')
        page.click('#lookup button[type="submit"]')
        expect(page.locator('#rows')).to_contain_text('parc Jeanne-Mance')
        base=f'http://127.0.0.1:{server.server_port}/{slug}/'
        page.goto(base+'?q=Tansley&story=2138')
        expect(page.locator('#corner')).to_be_hidden()
        expect(page.locator('#rows h3')).to_have_text('rue Tansley')
        expect(page.locator('.history-note')).to_contain_text('Stanley 2nd')
        page.click('.history-note a')
        tiles=page.locator('#tiles button')
        expect(tiles).to_have_count(7)
        tiles.nth(2).click()
        tiles.nth(1).click()
        expect(page.locator('#feedback')).to_contain_text('Try moving')
        page.click('#give-hint')
        expect(page.locator('#hint')).to_contain_text('after the N')
        tiles.nth(0).press('Enter')
        tiles.nth(3).press('Space')
        assert page.url==base+'#puzzle=stanley&view=answer'
        page.reload()
        expect(page.locator('#sign-answer')).to_have_text('Stanley became Tansley')
        expect(page.locator('#tiles .moved')).to_have_text('S')
        page.click('#evidence-card summary')
        expect(page.locator('#original mark').last).to_have_text('Stanley 2nd')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.click('#new-sign')
        expect(page.locator('#options button')).to_have_count(3)
        page.locator('#options button').filter(has_text='Brunante').click()
        expect(page.locator('#sign-answer')).to_have_text('avenue de la Brunante')
        page.click('#history-link')
        expect(page.locator('#origin')).to_have_value('history')
        expect(page.locator('.history-note')).to_have_count(10)
        page.select_option('#origin','city')
        expect(page.locator('.history-note')).to_have_count(0)
        page.set_viewport_size({'width':1200,'height':840})
        page.goto(base+'#puzzle=stanley&view=play')
        tiles.first.drag_to(tiles.nth(3))
        expect(page.locator('#sign-answer')).to_be_visible()
        page.click('#again')
        expect(page.locator('#sign-answer')).to_be_hidden()
        assert page.url==base+'#puzzle=stanley&view=play'
        assert not errors,errors
        browser.close()
finally:
    server.shutdown()
