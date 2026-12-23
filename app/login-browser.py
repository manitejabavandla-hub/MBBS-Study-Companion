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
        install(ctx,base)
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
        expect(p.locator('.question')).to_have_count(2)
        expect(p.locator('iframe,details,a[download]')).to_have_count(0)
        p.evaluate('document.fonts.ready')
        assert p.evaluate("document.fonts.check('700 24px Notes')")
        fit()
        toggle=p.locator('.completion button').first
        toggle.click()
        expect(toggle).to_have_attribute('aria-pressed','true')
        expect(p.locator('.completion span').last).to_have_text('1 of 2 complete')
        flag=p.locator('.revisionFlag').first
        flag.click()
        expect(flag).to_have_attribute('aria-pressed','true')
        p.evaluate('location.hash="surgery"')
        p.click('.revisionLink')
        expect(p.locator('.grid .row')).to_have_count(1)
        p.select_option('select[aria-label="Paper"]','2')
        expect(p.locator('.grid .row')).to_have_count(0)
        p.select_option('select[aria-label="Paper"]','1')
        p.select_option('select[aria-label="Question type"]','LAQ')
        fit()
        p.click('.grid .row')
        expect(flag).to_have_attribute('aria-pressed','true')
        expect(toggle).to_have_attribute('aria-pressed','true')
        p.click('#back')
        expect(p.locator('.revisionTabs')).to_be_visible()
        p.evaluate('location.hash="surgery/1/ch1"')
        p.locator('a[href$="/LAQ"]').click()
        expect(toggle).to_have_attribute('aria-pressed','true')
        p.reload()
        enter(p)
        expect(flag).to_have_attribute('aria-pressed','true')
        fit()
        p.click('#pen')
        p.locator('.question article li').first.click()
        p.click('#yellow')
        p.fill('#margin','Local note')
        p.click('#handwriting')
        pad=p.locator('#ink').bounding_box()
        p.mouse.move(pad['x']+10,pad['y']+10)
        p.mouse.down()
        p.mouse.move(pad['x']+45,pad['y']+32,steps=6)
        p.mouse.up()
        p.click('#saveMark')
        p.click('#myNotes')
        p.click('#backups')
        p.click('#saveLocal')
        expect(p.locator('#backupStatus')).to_contain_text('saved in this browser')
        p.click('#loadLocal')
        expect(p.locator('#backupStatus')).to_contain_text('1 already here')
        p.reload()
        enter(p)
        expect(toggle).to_have_attribute('aria-pressed','true')
        toggle.click()
        expect(toggle).to_have_attribute('aria-pressed','false')
        toggle.click()
        p.locator('.yellow[data-margin]').click()
        assert p.input_value('#margin')=='Local note'
        expect(p.locator('#undoStroke')).to_be_enabled()
        p.click('#cancelMark')
        p.click('#theme')
        p.click('#type')
        p.click('#larger')
        p.click('#plainFont')
        p.click('#fontDone')
        p.select_option('#jump',index=2)
        p.evaluate('scrollBy(0,210)')
        q=p.locator('.question').nth(1)
        p.evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))')
        before=q.bounding_box()['y']
        p.click('#back')
        p.locator('a[href$="/SAQ"]').click()
        expect(p.locator('.question')).to_have_count(7)
        p.go_back()
        p.locator('a[href$="/LAQ"]').click()
        q.wait_for()
        p.select_option('#jump',index=2)
        p.evaluate('scrollBy(0,210)')
        p.click('#back')
        p.locator('a[href$="/SAQ"]').wait_for()
        p.evaluate('location.hash="subjects"')
        p.click('.resume')
        q.wait_for()
        p.evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))')
        assert abs(q.bounding_box()['y']-before)<5,(before,q.bounding_box()['y'])
        p.evaluate('location.hash="subjects"')
        p.fill('input[type=search]','ENT')
        p.get_by_text('Otorhinolaryngology').wait_for()
        p.fill('input[type=search]','')
        p.get_by_text('General Surgery',exact=True).click()
        p.get_by_text('Paper I',exact=True).click()
        expect(p.get_by_text('Download')).to_have_count(0)
        p.evaluate('location.hash="subjects"')
        p.click('#profile')
        p.click('#account-logout')
        expect(p.locator('#account-google')).to_be_visible()
        p.fill('#account-email',email)
        p.fill('#account-password',pw)
        p.click('#account-submit')
        enter(p)
        p.click('.resume')
        q.wait_for()
        other=ctx.new_page()
        other.goto(base)
        other.click('#account-logout')
        expect(p.locator('#account-google')).to_be_visible(timeout=12000)
        other.close()
        register(p)
        enter(p)
        q.wait_for()
        expect(toggle).to_have_attribute('aria-pressed','false')
        expect(flag).to_have_attribute('aria-pressed','false')
        assert p.evaluate('backupData().entries.length')==0
        expect(p.locator('.yellow[data-margin]')).to_have_count(0)
        toggle.click()
        prefix=p.evaluate('readerPrefix')
        p.evaluate('window.dispatchEvent(new Event("offline"))')
        expect(p.locator('#account-open')).to_be_visible()
        expect(p.locator('.question')).to_have_count(0)
        p.click('#account-delete')
        p.click('#account-cancel')
        expect(p.locator('#account-open')).to_be_visible()
        p.click('#account-delete')
        p.click('#account-erase')
        expect(p.locator('#account-status')).to_contain_text('Account deleted',timeout=12000)
        assert p.evaluate('(prefix)=>!Object.keys(localStorage).some(k=>k.startsWith(prefix))',prefix)
        assert p.evaluate('Object.keys(localStorage).some(k=>k.endsWith("annotation-recovery-v1"))')
        with ctx.expect_page(timeout=15000) as new:
            p.click('#account-google')
        popup=new.value
        popup.locator("#add-account-button").click(timeout=10000)
        popup.locator("#email-input").fill("google-"+email)
        popup.locator("#display-name-input").fill("Google Student")
        popup.locator("#sign-in").click()
        expect(p.locator('#account-display')).to_have_text("Google Student",timeout=10000)
        enter(p)
        q.wait_for()
        assert not errors,errors
        print('PASS',engine.name,'Google emulator, verification, email login, reader, in-app backups, cross-tab logout, account isolation, offline lock',flush=True)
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
