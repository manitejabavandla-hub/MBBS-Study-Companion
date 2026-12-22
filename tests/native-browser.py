"""Native reader browser integration with synthetic loopback identities only."""
import os
from pathlib import Path
import subprocess
import time
from urllib.request import urlopen
from playwright.sync_api import sync_playwright, expect

ROOT=Path(__file__).resolve().parents[1]
ORIGIN="http://127.0.0.1:8814"

def opened(context,uid,expected):
    r=context.request.post(ORIGIN+"/session/open",headers={"Origin":ORIGIN,"Authorization":"Bearer "+uid})
    assert r.status==expected, (expected,r.status)

def scope(page):
    return page.locator('meta[name="reader-scope"]').get_attribute("content")

def snapshot(context,scope):
    r=context.request.get(ORIGIN+"/session/profile",headers={"X-MBBS-Reader-Scope":scope})
    assert r.status==200
    return r.json()

def page_for(browser):
    ctx=browser.new_context(viewport={"width":390,"height":844})
    ctx.route("**/*",lambda route: route.continue_() if route.request.url.startswith(ORIGIN+"/") else route.abort())
    page=ctx.new_page()
    page.on("dialog",lambda dialog: dialog.accept())
    return ctx,page

def enter(page):
    page.goto(ORIGIN+"/app/")
    expect(page.locator("html")).to_have_attribute("data-reading","",timeout=15000)
    expect(page.locator("h1")).to_have_text("Subjects")

def profile(page):
    page.locator("#readerAccount").click()
    expect(page.locator("#profileSheet")).to_be_visible()

def end(page):
    page.locator("#readerEnd").click()
    page.wait_for_url(lambda url:url.startswith(ORIGIN+"/?next="),timeout=30000)

def run(browser):
    a,pa=page_for(browser)
    b,pb=page_for(browser)
    c,pc=page_for(browser)
    other,po=page_for(browser)
    try:
        opened(a,"test-student",204)
        opened(b,"test-student",409)
        opened(c,"test-student",403)
        assert b.request.get(ORIGIN+"/app/",max_redirects=0).status==303
        enter(pa)
        sid=scope(pa)
        prefix="mbbs-account-"+sid+"-"
        for route in ("surgery","surgery/1","surgery/1/ch1","surgery/1/ch1/LAQ"):
            pa.locator('a[href="#'+route+'"]').click()
        expect(pa.locator(".question").first).to_be_visible()
        uid=pa.evaluate("""() => {
          const uid=active.nodes[0].dataset.uid;
          const mark=makeMark("synthetic personal note",0,9);
          mark.style="yellow";mark.body="fixture ink";mark.lines=[[1,2,3,4]];
          if(storeMark(uid,mark))throw Error("Fixture mark not saved");
          return uid;
        }""")
        pa.goto(ORIGIN+"/app/#subjects")
        expect(pa.locator("h1")).to_have_text("Subjects")
        pa.evaluate("(key)=>localStorage.setItem(key,'dark')",prefix+"theme")
        assert pa.evaluate("async()=>!navigator.serviceWorker.controller&&(await caches.keys()).length===0")
        profile(pa)
        pa.locator("#profileEnable").click()
        expect(pa.locator("#profileStatus")).to_contain_text("Synced",timeout=20000)
        first=snapshot(a,sid)
        assert first["payload"]["settings"]["theme"]=="dark"
        assert first["payload"]["annotations"]["entries"][0]["marks"][0]["body"]=="fixture ink"
        assert first["payload"]["settings"]["reading"]["uid"]==uid
        end(pa)
        opened(b,"test-student",204)
        enter(pb)
        assert scope(pb)==sid
        profile(pb)
        pb.locator("#profileEnable").click()
        pb.wait_for_function("(key)=>localStorage.getItem(key)==='dark'",arg=prefix+"theme",timeout=20000)
        expect(pb.locator("html")).to_have_attribute("data-reading","",timeout=20000)
        expect(pb.locator(".resume")).to_be_visible()
        assert pb.evaluate("(key)=>JSON.parse(localStorage.getItem(key))[0].body",prefix+"ink-v1-"+uid)=="fixture ink"
        profile(pb)
        pb.evaluate("(key)=>localStorage.setItem(key,'light')",prefix+"theme")
        with pb.expect_response(lambda r:r.url==ORIGIN+"/session/profile" and r.request.method=="POST",timeout=20000) as pending:
            pb.locator("#profileSync").click()
        assert pending.value.status==200
        expect(pb.locator("#profileStatus")).to_contain_text("Synced",timeout=20000)
        assert snapshot(b,sid)["payload"]["settings"]["theme"]=="light"
        # A changed its local copy while B edited the cloud copy.
        pa.evaluate("(key)=>localStorage.setItem(key,'125')",prefix+"textSize")
        # Confirm the fixture actually produced divergent versions.
        assert pa.evaluate("(key)=>localStorage.getItem(key)",prefix+"textSize")=="125"
        local_meta=pa.evaluate("(key)=>JSON.parse(localStorage.getItem(key))",prefix+"cloud-sync")
        assert local_meta["enabled"] is True
        cloud_version=snapshot(b,sid)["version"]
        assert local_meta["version"]<cloud_version, "Fixture did not produce a stale local version"
        end(pb)
        opened(a,"test-student",204)
        enter(pa)
        profile(pa)
        try:
            expect(pa.locator("#profileConflict")).to_be_visible(timeout=20000)
        except AssertionError:
            print("Conflict fixture status:",pa.locator("#profileStatus").inner_text())
            print("Conflict fixture local version:",pa.evaluate("(key)=>JSON.parse(localStorage.getItem(key)).version",prefix+"cloud-sync"))
            print("Conflict fixture cloud version:",snapshot(a,sid)["version"])
            raise
        assert pa.evaluate("(key)=>localStorage.getItem(key)",prefix+"textSize")=="125"
        pa.locator("#profilePull").click()
        pa.wait_for_function("(key)=>localStorage.getItem(key)==='light'",arg=prefix+"theme",timeout=20000)
        expect(pa.locator("html")).to_have_attribute("data-reading","",timeout=20000)
        assert pa.evaluate("(key)=>localStorage.getItem(key)",prefix+"textSize") is None
        opened(other,"test-other",204)
        enter(po)
        other_scope=scope(po)
        assert other_scope!=sid
        assert snapshot(other,other_scope)=={"version":0,"payload":None}
        assert other.request.get(ORIGIN+"/session/profile",headers={"X-MBBS-Reader-Scope":sid}).status==403
        profile(pa)
        pa.locator("#profileErase").click()
        expect(pa.locator("#profileStatus")).to_contain_text("Cloud copy deleted",timeout=20000)
        assert snapshot(a,sid)["payload"] is None
        assert pa.evaluate("(key)=>JSON.parse(localStorage.getItem(key))[0].body",prefix+"ink-v1-"+uid)=="fixture ink"
        end(pa)
        opened(b,"test-student",204)
        enter(pb)
        profile(pb)
        expect(pb.locator("#profileConflict")).to_be_visible(timeout=20000)
        assert snapshot(b,sid)["payload"] is None
        pb.evaluate("dispatchEvent(new Event('offline'))")
        pb.wait_for_url(lambda url:url.startswith(ORIGIN+"/?next="),timeout=15000)
        print("PASS native reader, two-browser limit, scoped annotations, sync, conflict, deletion and offline lock")
    finally:
        for ctx in (a,b,c,other):ctx.close()

def membership_run(browser,server):
    a,pa=page_for(browser)
    b,pb=page_for(browser)
    try:
        opened(a,"test-student",204)
        enter(pa)
        pa.goto(ORIGIN+"/app/#surgery/1")
        expect(pa.locator('a[href="#surgery/1/ch1"]')).to_contain_text("Free chapter")
        expect(pa.locator('a[href="#surgery/1/ch6"]')).to_contain_text("Premium · locked")
        pa.locator('a[href="#surgery/1/ch6"]').click()
        expect(pa.get_by_text("Payments are not available",exact=False)).to_be_visible()
        pa.goto(ORIGIN+"/app/#surgery/1/ch6/SAQ")
        expect(pa.get_by_text("Premium chapter",exact=True)).to_be_visible()
        pa.goto(ORIGIN+"/app/#surgery/1/ch1/LAQ")
        expect(pa.locator(".question").first).to_be_visible()
        opened(b,"test-other",204)
        enter(pb)
        pb.goto(ORIGIN+"/app/#surgery/1")
        expect(pb.locator('a[href="#surgery/1/ch6"]')).to_contain_text("Premium · unlocked")
        pb.goto(ORIGIN+"/app/#surgery/1/ch6")
        pb.locator('a[href^="#surgery/1/ch6/"]').first.click()
        expect(pb.locator(".question").first).to_be_visible()
        # Expire an active grant while the premium answer is visible. No click,
        # navigation, simulated timer, or client-controlled entitlement involved.
        sid=scope(pb)
        asset=pb.evaluate("new URL(active.group.asset,location.href).href")
        headers={"X-MBBS-Reader-Scope":sid}
        assert b.request.get(asset,headers=headers).status==200
        old_revision=pb.locator('meta[name="membership-revision"]').get_attribute("content")
        reading_key="mbbs-account-"+sid+"-reading"
        previous=pb.evaluate("key=>localStorage.getItem(key)",reading_key)
        assert previous
        server.stdin.write(b"expire\n");server.stdin.flush()
        assert server.stdout.readline()==b"applied\n"
        assert b.request.get(asset,headers=headers).status==402
        expect(pb.get_by_text("Premium chapter",exact=True)).to_be_visible(timeout=45000)
        expect(pb.locator(".question")).to_have_count(0)
        expect(pb.locator('meta[name="membership-revision"]')).not_to_have_attribute("content",old_revision)
        assert pb.evaluate("key=>localStorage.getItem(key)",reading_key)==previous
        assert b.request.get(asset,headers=headers).status==402
        # Expiry must not delete the personal profile or lock the free chapters.
        assert snapshot(b,sid)=={"version":0,"payload":None}
        pb.goto(ORIGIN+"/app/#surgery/1/ch1/LAQ")
        expect(pb.locator(".question").first).to_be_visible()
        expect(pa.locator(".question").first).to_be_visible()
        # A renewed synthetic grant restores access without signing out or paying.
        server.stdin.write(b"active\n");server.stdin.flush()
        assert server.stdout.readline()==b"applied\n"
        assert b.request.get(asset,headers=headers).status==200
        pb.goto(ORIGIN+"/app/#surgery/1")
        expect(pb.locator('a[href="#surgery/1/ch6"]')).to_contain_text("Premium · unlocked",timeout=45000)
        pb.goto(ORIGIN+"/app/#surgery/1/ch6")
        pb.locator('a[href^="#surgery/1/ch6/"]').first.click()
        expect(pb.locator(".question").first).to_be_visible()
        print("PASS free/premium labels, deep links, displayed-answer expiry and renewed synthetic grant")
    finally:
        a.close();b.close()

if __name__=="__main__":
    assert os.environ.get("NATIVE_READER_ROOT")
    with sync_playwright() as p:
        for engine,paid in ((p.chromium,False),(p.webkit,False),(p.chromium,True),(p.webkit,True)):
            env={**os.environ,"MBBS_NATIVE_FIXTURE":"1","MBBS_MEMBERSHIP_FIXTURE":"1" if paid else "0"}
            server=subprocess.Popen(["node",str(ROOT/"tests/native-fixture.mjs")],cwd=ROOT,env=env,stdin=subprocess.PIPE,stdout=subprocess.PIPE)
            try:
                for _ in range(100):
                    try:
                        with urlopen(ORIGIN+"/",timeout=.5) as r:
                            if r.status==200:break
                    except OSError:time.sleep(.1)
                else:raise RuntimeError("Loopback native fixture unavailable")
                browser=engine.launch(**({"executable_path":os.environ["CHROMIUM_PATH"]} if engine==p.chromium and os.environ.get("CHROMIUM_PATH") else {}))
                try:
                    if paid:membership_run(browser,server)
                    else:run(browser)
                finally:browser.close()
            finally:
                server.terminate();server.wait(timeout=10)
