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
        assert not errors,errors
        browser.close()
finally:
    server.shutdown()
