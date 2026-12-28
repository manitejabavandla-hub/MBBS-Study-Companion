"""Browser regression: direct ink on the compiled reader; no remote accounts."""
from auth_fixture import install,register,enter,PACK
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
        install(ctx,base,profiles)
        p=ctx.new_page()
        p.set_default_timeout(8000)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('download',lambda d:errors.append("unexpected file"))
        p.goto(base+'#surgery/1/ch1/LAQ')
        def fit():
            for width in [320,390,820,1280]:
                p.set_viewport_size({'width':width,'height':800})
                assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
        expect(p.locator('#account-google')).to_be_visible()
        fit()
        p.click('#privacyLink')
        expect(p.locator('#privacy')).to_be_visible()
        p.click('#closePrivacy')
        email,pw=register(p)
        enter(p)
        def restored():
            expect(p.locator('#view')).to_be_visible(timeout=12000)
            p.reload()
            expect(p.locator('#view')).to_be_visible(timeout=12000)
        def logout():
            p.goto(base+"#manage/")
            p.reload()
            p.click('#account-logout')
            expect(p.locator('#account-google')).to_be_visible(timeout=12000)
        restored()
        logout()
        p.fill('#account-email',email)
        p.fill('#account-password',pw)
        p.click('#account-submit')
        restored()
        print('PASS email, verification, auto restore')
        logout()
        with ctx.expect_page(timeout=15000) as new:
            p.click('#account-google')
        popup=new.value
        popup.locator("#add-account-button").click(timeout=10000)
        popup.locator("#email-input").fill("google-"+email)
        popup.locator("#display-name-input").fill("Google Student")
        popup.locator("#sign-in").click()
        restored()
        logout()
        assert not errors,errors
        print("PASS Google emulator, auto restore, logout")
    finally:
        browser.close()
if __name__ == '__main__':
    with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(ROOT))) as server:
        thread=threading.Thread(target=server.serve_forever,daemon=True)
        thread.start()
        try:
            with sync_playwright() as p:
                for engine in (p.chromium,):
                    check(engine,f'http://127.0.0.1:{server.server_port}/app/')
        finally:
            server.shutdown()
