"""Browser regression: owner login on the compiled reader; no remote accounts."""
from auth_fixture import install,register,PACK
import functools
import http.server
import os
from pathlib import Path
import threading
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parent / '.preview-dist'

class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

def check(engine, base):
    launch = {'executable_path': os.environ['CHROMIUM_PATH']} if engine.name == 'chromium' and os.environ.get('CHROMIUM_PATH') else {}
    browser = engine.launch(**launch)
    try:
        ctx=browser.new_context(service_workers='block',has_touch=True)
        profiles={}
        PACK["catalog"]["personalCopy"]=True
        install(ctx,base,profiles)
        p=ctx.new_page()
        p.set_default_timeout(8000)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('download',lambda d:errors.append("unexpected file"))
        p.goto(base)
        email,pw=register(p)
        p.click('#account-logout')
        for password in ('not-the-password',pw):
            p.fill('#account-email',email)
            p.fill('#account-password',password)
            p.click('#account-submit')
            if password!=pw:
                expect(p.locator('#account-status')).to_contain_text('MBBS app password')
                expect(p.locator('#view')).to_have_count(0)
        # The Firebase emulator checks actual SDK persistence. The reader API is
        # mocked here. Its server-side upgrade is covered in reader-service.test.cjs.
        pages=[p]
        for _ in range(2):
            other=browser.new_context(service_workers='block',has_touch=True)
            install(other,base,profiles)
            q=other.new_page()
            q.goto(base)
            q.fill('#account-email',email)
            q.fill('#account-password',pw)
            q.click('#account-submit')
            pages.append(q)
        installations=set()
        for q in pages:
            expect(q.locator('#studentNav')).to_be_visible(timeout=12000)
            installations.add(q.evaluate("localStorage.getItem('mbbs-installation')"))
            q.reload()
            expect(q.locator('#studentNav')).to_be_visible(timeout=12000)
            expect(q.locator('#account-recover')).to_be_hidden()
        assert len(installations)==3 and None not in installations
        p.click('#profile')
        p.click('#account-logout')
        expect(p.locator('#account-google')).to_be_visible()
        pages[2].reload()
        expect(pages[2].locator('#studentNav')).to_be_visible(timeout=12000)
        with ctx.expect_page(timeout=15000) as new:
            p.click('#account-google')
        popup=new.value
        popup.locator("#add-account-button").click(timeout=10000)
        popup.locator("#email-input").fill("google-"+email)
        popup.locator("#display-name-input").fill("Google Student")
        popup.locator("#sign-in").click()
        expect(p.locator('#studentNav')).to_be_visible(timeout=12000)
        p.reload()
        expect(p.locator('#studentNav')).to_be_visible(timeout=12000)
        for paper,count in [(1,176),(2,367)]:
            a=p.locator(f'a[href="#surgery/{paper}"]').first
            expect(a).to_contain_text(str(count))
            a.click()
            p.locator(f'a[href^="#surgery/{paper}/"]').first.wait_for()
            p.go_back()
        assert not errors,errors
        print('PASS',engine.name,'email verification, rejection, login, logout, Google emulator and both papers')
    finally:
        browser.close()
if __name__ == '__main__':
    with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(ROOT))) as server:
        thread=threading.Thread(target=server.serve_forever,daemon=True)
        thread.start()
        try:
            with sync_playwright() as p:
                for engine in (p.chromium,p.webkit):
                    check(engine,f'http://127.0.0.1:{server.server_port}/app/')
        finally:
            server.shutdown()
