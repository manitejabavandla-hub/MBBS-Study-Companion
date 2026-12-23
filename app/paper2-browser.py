"""Validate the built public Paper II reader with local browser engines only.
Run after building the tested source pin. No real accounts or public site needed.
"""
from auth_fixture import install,register,enter,PACK
import functools
import http.server
import json
import os
import re
from pathlib import Path
import threading
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parent / '.preview-dist'
catalog = PACK['catalog']
release = json.loads((Path(__file__).resolve().parent / 'notes-release.json').read_text())
assert catalog['ref'] == release['ref'], 'Build the pinned release first'
chapters = [c for c in catalog['chapters'] if c['paper'] == 2]
assert len(chapters) == release['papers']['2']['chapters']

class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass


def check(engine, base):
    launch = {'executable_path': os.environ['CHROMIUM_PATH']} if engine.name == 'chromium' and os.environ.get('CHROMIUM_PATH') else {}
    browser = engine.launch(**launch)
    try:
        ctx = browser.new_context(service_workers='block' if engine.name=='webkit' else 'allow',viewport={'width': 390, 'height': 844}, has_touch=True)
        # Never fetch external references or services during local validation.
        origin = base.split('/app/')[0]
        ctx.route(re.compile(r'^https?://(?!' + re.escape(origin.split('://')[1]) + r'/)'), lambda route: route.abort())
        install(ctx,base)
        page = ctx.new_page()
        errors = []
        page.on('pageerror', lambda err: errors.append(str(err)))
        page.goto(base)
        register(page)
        enter(page)
        page.locator('#studentNav a[href="#subjects"]').click()
        # Avoid Playwright's string-polling eval under the existing strict CSP.
        if engine.name=="chromium":page.evaluate("""async () => {
          await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('Worker not ready')),12000))]);
          if(!navigator.serviceWorker.controller)await new Promise((resolve,reject)=>{
            const t=setTimeout(()=>reject(Error('Worker not controlling reader')),12000);
            navigator.serviceWorker.addEventListener('controllerchange',()=>{clearTimeout(t);resolve()},{once:true});
          });
        }""")
        page.get_by_text('General Surgery', exact=True).click()
        page.get_by_text('Paper II', exact=True).click()
        expect(page.locator('a[href^="#surgery/2/"]')).to_have_count(len(chapters))
        rendered = 0
        for chapter in chapters:
            route = 'surgery/2/' + chapter['id']
            page.locator('a[href="#' + route + '"]').click()
            expect(page.locator('h1')).to_have_text(chapter['title'])
            expect(page.locator('a[href^="#' + route + '/"]')).to_have_count(len(chapter['groups']))
            for group in chapter['groups']:
                page.locator('a[href="#' + route + '/' + group['type'] + '"]').click()
                expect(page.locator('.question')).to_have_count(group['count'])
                expect(page.locator('#references')).to_be_visible()
                assert page.locator('.question').evaluate_all('(nodes)=>nodes.map(n=>n.dataset.id)') == group['anchors'], route
                assert page.locator('.question').evaluate_all('(nodes)=>nodes.map(n=>n.dataset.uid)') == group['ids'], route
                assert page.locator('iframe, details').count() == 0, route
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), route
                rendered += group['count']
                page.locator('#back').click()
                expect(page.locator('a[href^="#' + route + '/"]')).to_have_count(len(chapter['groups']))
            page.locator('#back').click()
            expect(page.locator('a[href^="#surgery/2/"]')).to_have_count(len(chapters))
        assert rendered == release['papers']['2']['entries']
        # Make sure new content also opens directly at the correct anchor at
        # phone/tablet/desktop sizes, with the original typographic controls.
        page.goto(base+'#surgery/2/aetcom/VSAQ/V4')
        page.reload()
        enter(page)
        for width in (320, 820, 1280):
            page.set_viewport_size({'width': width, 'height': 844})
            expect(page.locator('.question')).to_have_count(4)
            expect(page.locator('#references')).to_be_visible()
            assert page.locator('.question').evaluate_all('(nodes)=>nodes.map(n=>n.dataset.id)') == ['V1','V2','V3','V4']
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), width
        assert not errors, errors
        print(f'PASS {engine.name}: {len(chapters)} chapter menus, {sum(len(c["groups"]) for c in chapters)} categories, {rendered} entries; AETCOM direct routes at 320/820/1280px')
        ctx.close()
    finally:
        browser.close()


if __name__ == '__main__':
    handler = functools.partial(Handler, directory=str(ROOT))
    with http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler) as server:
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            with sync_playwright() as p:
                for engine in (p.chromium, p.webkit):
                    check(engine, f'http://127.0.0.1:{server.server_port}/app/')
        finally:
            server.shutdown()
