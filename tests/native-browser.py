"""Native reader browser integration with synthetic loopback identities only."""
import os
import json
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
        # Freehand page ink is scoped to the account and joins the existing
        # versioned profile. A second browser must restore the exact vectors.
        pa.locator("#draw").click()
        layer=pa.locator(".question .pageInk").first
        expect(layer).to_be_visible()
        box=layer.bounding_box()
        pa.mouse.move(box["x"]+30,box["y"]+65)
        pa.mouse.down()
        pa.mouse.move(box["x"]+90,box["y"]+71,steps=7)
        pa.mouse.up()
        expect(layer.locator("path")).to_have_count(1)
        drawing_key=prefix+"page-ink-v1-"+uid
        drawing=pa.evaluate("(key)=>localStorage.getItem(key)",drawing_key)
        assert drawing and pa.evaluate("backupData().freehand.length")==1
        assert not pa.evaluate("(key)=>localStorage.getItem(key)","mbbs-page-ink-v1-"+uid)
        pa.locator("#drawDone").click()
        pa.locator(".studyActions").first.get_by_text("Bookmark").click()
        pa.locator(".studyActions").first.get_by_text("Mark reviewed").click()
        pa.evaluate("scrollTo(0,0)")
        pa.goto(ORIGIN+"/app/#subjects")
        expect(pa.locator("h1")).to_have_text("Subjects")
        pa.evaluate("(key)=>localStorage.setItem(key,'dark')",prefix+"theme")
        assert pa.evaluate("async()=>!navigator.serviceWorker.controller&&(await caches.keys()).length===0")
        profile(pa)
        pa.locator("#profileEnable").click()
        expect(pa.locator("#profileStatus")).to_contain_text("Synced",timeout=20000)
        first=snapshot(a,sid)
        progress=first["payload"]["study"]
        assert set(progress)=={"saved","reviewed","recent","goal"}
        assert progress["saved"]==[uid] and uid in progress["reviewed"] and uid in progress["recent"]
        assert first["payload"]["settings"]["theme"]=="dark"
        assert first["payload"]["annotations"]["entries"][0]["marks"][0]["body"]=="fixture ink"
        assert first["payload"]["settings"]["reading"]["uid"]==uid
        assert first["payload"]["annotations"]["freehand"]==[{"uid":uid,"records":json.loads(drawing)}]
        # A stale HTTP 200 receipt is not a committed write. Keep the lease.
        pa.evaluate("(key)=>localStorage.setItem(key,'light')",prefix+"theme")
        def stale_receipt(route):
            if route.request.method=="POST":
                route.fulfill(status=200,json={"version":first["version"]})
            else:
                route.continue_()
        pa.route("**/session/profile",stale_receipt)
        pa.locator("#readerEnd").click()
        expect(pa.locator("#handoffWarning")).to_be_visible()
        assert snapshot(a,sid)==first
        opened(b,"test-student",409)
        pa.unroute("**/session/profile",stale_receipt)
        # Hold a real response after the first write. A last edit during this
        # save must reach the gateway before the browser gives up its lease.
        pa.evaluate("""() => {
          const original=window.fetch;
          window.fetch=async (url,options)=>{
            const res=await original(url,options);
            if(url==='/session/profile'&&options.method==='POST'){
              window.fetch=original;
              await new Promise(resolve=>{window.releaseWrite=resolve});
            }
            return res;
          };
        }""")
        pa.locator("#profileSync").click()
        pa.wait_for_function("()=>typeof window.releaseWrite==='function'")
        assert snapshot(a,sid)["payload"]["settings"]["theme"]=="light"
        pa.evaluate("(key)=>localStorage.setItem(key,'dark')",prefix+"theme")
        pa.locator("#readerEnd").click()
        expect(pa.locator("#readerEnd")).to_be_disabled()
        opened(b,"test-student",409)
        pa.evaluate("window.releaseWrite()")
        pa.wait_for_url(lambda url:url.startswith(ORIGIN+"/?next="),timeout=30000)
        opened(b,"test-student",204)
        final=snapshot(b,sid)
        assert final["version"]==first["version"]+2
        assert final["payload"]==first["payload"]
        enter(pb)
        assert scope(pb)==sid
        profile(pb)
        pb.locator("#profileEnable").click()
        pb.wait_for_function("(key)=>localStorage.getItem(key)==='dark'",arg=prefix+"theme",timeout=20000)
        expect(pb.locator("html")).to_have_attribute("data-reading","",timeout=20000)
        expect(pb.locator(".resume")).to_be_visible()
        assert pb.evaluate("(key)=>JSON.parse(localStorage.getItem(key))[0].body",prefix+"ink-v1-"+uid)=="fixture ink"
        assert pb.evaluate("(key)=>localStorage.getItem(key)",drawing_key)==drawing
        restored=pb.evaluate("(key)=>JSON.parse(localStorage.getItem(key))",prefix+"study-v1")
        assert {k:restored[k] for k in progress}==progress and restored["name"]==""
        pb.goto(ORIGIN+"/app/#surgery/1/ch1/LAQ")
        expect(pb.locator(".question .pageInk path").first).to_be_visible()
        pb.set_viewport_size({"width":820,"height":1024})
        expect(pb.locator(".question .pageInk path")).to_have_count(0)
        assert pb.evaluate("(key)=>localStorage.getItem(key)",drawing_key)==drawing
        pb.set_viewport_size({"width":390,"height":844})
        expect(pb.locator(".question .pageInk path").first).to_be_visible()
        pb.locator("#draw").click()
        layer_b=pb.locator(".question .pageInk").first
        box_b=layer_b.bounding_box()
        pb.mouse.move(box_b["x"]+30,box_b["y"]+110)
        pb.mouse.down()
        pb.mouse.move(box_b["x"]+95,box_b["y"]+117,steps=7)
        pb.mouse.up()
        expect(layer_b.locator("path")).to_have_count(2)
        drawing_b=pb.evaluate("(key)=>localStorage.getItem(key)",drawing_key)
        assert drawing_b!=drawing
        pb.locator("#drawDone").click()
        pb.goto(ORIGIN+"/app/#subjects")
        expect(pb.locator("h1")).to_have_text("Subjects")
        profile(pb)
        pb.evaluate("(key)=>localStorage.setItem(key,'light')",prefix+"theme")
        with pb.expect_response(lambda r:r.url==ORIGIN+"/session/profile" and r.request.method=="POST",timeout=20000) as pending:
            pb.locator("#profileSync").click()
        assert pending.value.status==200
        expect(pb.locator("#profileStatus")).to_contain_text("Synced",timeout=20000)
        assert snapshot(b,sid)["payload"]["settings"]["theme"]=="light"
        assert snapshot(b,sid)["payload"]["annotations"]["freehand"][0]["records"]==json.loads(drawing_b)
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
        pa.locator("#readerEnd").click()
        expect(pa.locator("#handoffWarning")).to_be_visible()
        expect(pa.locator("#profilePull")).to_be_enabled()
        expect(pa.locator("#profileExportCloud")).to_be_enabled()
        assert snapshot(a,sid)["version"]==cloud_version
        opened(b,"test-student",409)
        pa.locator("#profilePull").click()
        pa.wait_for_function("(key)=>localStorage.getItem(key)==='light'",arg=prefix+"theme",timeout=20000)
        expect(pa.locator("html")).to_have_attribute("data-reading","",timeout=20000)
        assert pa.evaluate("(key)=>localStorage.getItem(key)",prefix+"textSize") is None
        assert pa.evaluate("(key)=>localStorage.getItem(key)",drawing_key)==drawing_b
        opened(other,"test-other",204)
        enter(po)
        other_scope=scope(po)
        assert other_scope!=sid
        assert snapshot(other,other_scope)=={"version":0,"payload":None}
        assert other.request.get(ORIGIN+"/session/profile",headers={"X-MBBS-Reader-Scope":sid}).status==403
        # Same browser storage can contain old account keys; another signed-in
        # account must not read, render or export those drawings.
        po.evaluate("([key,value])=>localStorage.setItem(key,value)",[drawing_key,drawing])
        po.goto(ORIGIN+"/app/#surgery/1/ch1/LAQ")
        expect(po.locator(".question").first).to_be_visible()
        expect(po.locator(".question .pageInk path")).to_have_count(0)
        assert po.evaluate("backupData().freehand===undefined")
        profile(pa)
        pa.locator("#profileErase").click()
        expect(pa.locator("#profileStatus")).to_contain_text("Cloud copy deleted",timeout=20000)
        assert snapshot(a,sid)["payload"] is None
        assert pa.evaluate("(key)=>JSON.parse(localStorage.getItem(key))[0].body",prefix+"ink-v1-"+uid)=="fixture ink"
        assert pa.evaluate("(key)=>localStorage.getItem(key)",drawing_key)==drawing_b
        end(pa)
        opened(b,"test-student",204)
        enter(pb)
        profile(pb)
        expect(pb.locator("#profileConflict")).to_be_visible(timeout=20000)
        assert snapshot(b,sid)["payload"] is None
        pb.evaluate("dispatchEvent(new Event('offline'))")
        pb.wait_for_url(lambda url:url.startswith(ORIGIN+"/?next="),timeout=15000)
        print("PASS native reader, two-browser limit, bidirectional drawings, layout guard, scoped annotations, sync, conflict, deletion and offline lock")
    finally:
        for ctx in (a,b,c,other):ctx.close()

def study_run(browser):
    a,pa=page_for(browser)
    errors=[]
    pa.on("pageerror",lambda e:errors.append(str(e)))
    try:
        opened(a,"test-student",204)
        enter(pa)
        panel=pa.locator(".studyPanel")
        sheet=pa.locator("#studySheet")
        def library(name):
            panel.get_by_role("button",name=name,exact=True).click()
            expect(sheet).to_be_visible()
        def close():
            sheet.get_by_role("button",name="Close").click()
        def fits():
            assert pa.evaluate("document.documentElement.scrollWidth<=innerWidth+1 && [...document.querySelectorAll('dialog[open]')].every(d=>d.scrollWidth<=d.clientWidth+1)")
        for width in (320,390,820,1280):
            pa.set_viewport_size({"width":width,"height":810})
            fits()
            library("Search")
            fits()
            expect(sheet.get_by_role("status")).to_have_text("543 questions")
            close()
        pa.set_viewport_size({"width":320,"height":750})
        library("Get started")
        sheet.get_by_label("Nickname on this browser").fill("A <test>")
        goal=sheet.get_by_label("Daily goal in questions")
        goal.fill("0")
        sheet.get_by_text("Save preferences").click()
        expect(sheet).to_be_visible()
        goal.fill("4")
        sheet.get_by_text("Save preferences").click()
        expect(panel).to_contain_text("Today, A <test>")
        expect(panel.locator("test")).to_have_count(0)
        library("Important")
        expect(sheet.get_by_role("status")).to_have_text("277 questions")
        close()
        library("Search")
        sheet.get_by_label("Paper",exact=True).select_option("2")
        expect(sheet.get_by_role("status")).to_have_text("367 questions")
        sheet.get_by_text("Show more",exact=True).click()
        expect(sheet.locator("a")).to_have_count(40)
        sheet.get_by_role("searchbox").fill("congenital malformations")
        matches=sheet.locator("a[href^='#surgery/2/congenital/SAQ/']")
        expect(matches).to_have_count(4)
        target=matches.nth(1).get_attribute("href")
        matches.nth(1).click()
        expect(sheet).not_to_be_visible()
        expect(pa.locator(".studyActions")).to_have_count(4)
        assert pa.url.endswith(target)
        fits()
        actions=pa.locator(".studyActions")
        actions.nth(1).get_by_text("Bookmark").click()
        expect(actions.nth(1).get_by_text("Saved")).to_be_visible()
        for bar in actions.all():
            bar.get_by_text("Mark reviewed").click()
        actions.first.get_by_text("Reviewed").click()
        actions.first.get_by_text("Mark reviewed").click()
        for _ in range(4):
            pa.locator("#back").click()
        expect(panel).to_contain_text("4 / 4 questions")
        expect(panel).to_contain_text("1 / 55 chapters")
        expect(pa.locator(".resume")).to_be_visible()
        pa.reload()
        expect(panel).to_contain_text("Today, A <test>")
        panel.locator(".studyMetrics button").last.click()
        expect(sheet.locator("a")).to_have_count(54)
        sheet.get_by_text("Completed",exact=True).click()
        expect(sheet.locator("a")).to_have_count(1)
        close()
        # A local day change resets daily work without undoing the chapter.
        pa.evaluate("""() => {
          const k='mbbs-account-'+readerScope+'-study-v1',v=JSON.parse(localStorage.getItem(k));
          for(const id in v.reviewed)v.reviewed[id]='2000-1-1';
          localStorage.setItem(k,JSON.stringify(v));
        }""")
        pa.reload()
        expect(panel).to_contain_text("0 / 4 questions")
        expect(panel).to_contain_text("1 / 55 chapters")
        library("Recent")
        expect(sheet.locator("a").first).to_contain_text("Congenital malformations")
        close()
        library("Bookmarks")
        expect(sheet.locator("a")).to_have_count(1)
        assert sheet.locator("a").first.get_attribute("href")==target
        sheet.get_by_label("Progress",exact=True).select_option("pending")
        expect(sheet.locator("a")).to_have_count(0)
        sheet.get_by_label("Progress",exact=True).select_option("done")
        sheet.locator("a").first.click()
        expect(actions.nth(1).get_by_text("Saved")).to_be_visible()
        expect(actions.nth(1).get_by_text("Reviewed")).to_be_visible()
        pa.goto(ORIGIN+"/app/")
        profile(pa)
        expect(pa.locator(".studyProfile")).to_contain_text("A <test>")
        pa.locator("#studyBackup summary").click()
        with pa.expect_download() as download:
            pa.locator("#studyExport").click()
        path=download.value.path()
        backup=json.loads(path.read_text())
        assert set(backup)=={"format","scope","study"} and backup["format"]=="mbbs-study-v1"
        assert set(backup["study"])=={"saved","recent","reviewed","goal"}
        key="mbbs-account-"+scope(pa)+"-study-v1"
        pa.evaluate("""k=>{const v=JSON.parse(localStorage.getItem(k));v.saved=[];v.goal=6;
          localStorage.setItem(k,JSON.stringify(v))}""",key)
        with pa.expect_navigation():
            pa.locator("#studyFile").set_input_files(path)
        expect(panel).to_contain_text("0 / 6 questions")
        expect(panel).to_contain_text("A <test>")
        profile(pa)
        expect(pa.locator(".studyProfile")).to_contain_text("1 bookmark")
        pa.locator(".studyProfile summary").click()
        expect(pa.locator(".studyProfile")).to_contain_text("Safari")
        fits()
        end(pa)
        opened(a,"test-other",204)
        enter(pa)
        expect(panel).to_contain_text("0 / 5 questions")
        expect(panel).not_to_contain_text("A <test>")
        library("Bookmarks")
        expect(sheet.locator("a")).to_have_count(0)
        close()
        profile(pa)
        pa.locator("#studyFile").set_input_files(path)
        expect(pa.locator("#studyResult")).to_contain_text("Restore failed")
        assert snapshot(a,scope(pa))=={"version":0,"payload":None}
        pa.locator("#profileClose").click()
        # Corrupt storage must never be overwritten by an automatic visit.
        key="mbbs-account-"+scope(pa)+"-study-v1"
        pa.evaluate("k=>localStorage.setItem(k,'bad')",key)
        pa.goto(ORIGIN+"/app/#surgery/1/ch1/LAQ")
        pa.locator(".studyActions").first.get_by_text("Bookmark").click()
        expect(pa.locator(".studyNotice")).to_contain_text("Check browser storage")
        assert pa.evaluate("k=>localStorage.getItem(k)",key)=="bad"
        assert not errors,errors
        print("PASS dashboard, filters, bookmark links, recents, daily goal, chapter progress, preferences, account isolation and storage guard")
    finally:
        a.close()

def membership_run(browser,server):
    a,pa=page_for(browser)
    b,pb=page_for(browser)
    try:
        opened(a,"test-student",204)
        enter(pa)
        assert pa.evaluate("!decodeURIComponent(document.querySelector('meta[name=study-titles]').content).includes(notesCatalog.chapters[5].groups[0].ids[0])")
        pa.locator(".studyNav button").first.click()
        pa.locator("#studySheet select").first.select_option("2")
        expect(pa.locator("#studySheet a")).to_have_count(0)
        pa.locator("#studySheet .sheetHead button").click()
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


def beta_run(browser):
    admin,pa=page_for(browser)
    student,ps=page_for(browser)
    try:
        # Use real dashboard HTML and JS + real loopback HTTP authorization.
        # Replace only the external Firebase initialization with a synthetic user.
        pa.route(ORIGIN+"/native-account.mjs",lambda route:route.fulfill(status=200,content_type="text/javascript",body=""))
        pa.goto(ORIGIN+"/")
        selector=lambda name:pa.locator("#native-admin"+("-"+name if name else ""))
        def identity(token):
            pa.evaluate("""async token=>{
                const {renderAdmin,observeAdmin}=await import('/native-admin.js');
                const user={emailVerified:true};
                if(!window.fixtureAuth){
                  window.fixtureAuth={currentUser:user,token};
                  window.fixtureSDK={getIdToken:async()=>window.fixtureAuth.token};
                  observeAdmin(window.fixtureAuth,window.fixtureSDK);
                }
                window.fixtureAuth.currentUser=user;window.fixtureAuth.token=token;
                renderAdmin(user,window.fixtureAuth,window.fixtureSDK);
            }""",token)
        with pa.expect_response(lambda r:r.url==ORIGIN+"/admin/summary") as denied:
            identity("test-student")
        assert denied.value.status==403
        expect(selector("")).to_be_hidden()
        identity("test-owner")
        expect(selector("")).to_be_visible(timeout=15000)
        expect(selector("beta")).to_be_visible()
        assert pa.evaluate("document.documentElement.scrollWidth<=innerWidth")
        target=selector("beta-target");target.fill("test-student")
        expect(selector("beta-grant")).to_be_disabled()
        selector("beta-read").click()
        expect(selector("beta-state")).to_have_text("No beta access granted.")
        selector("beta-days").fill("14")
        selector("beta-grant").click()
        expect(selector("beta-result")).to_have_text("Beta access granted.")
        expect(selector("beta-state")).to_contain_text("revision 1")
        opened(student,"test-student",204)
        enter(ps)
        ps.goto(ORIGIN+"/app/#surgery/1")
        expect(ps.locator('a[href="#surgery/1/ch6"]')).to_contain_text("Premium · unlocked")
        # An independent owner change makes the reviewed revision stale.
        r=admin.request.post(ORIGIN+"/admin/beta/grant",headers={"Origin":ORIGIN,"Authorization":"Bearer test-owner","X-MBBS-Target-UID":"test-student","X-MBBS-Beta-Revision":"1","X-MBBS-Beta-Days":"10","X-MBBS-Beta-Scope":"all"})
        assert r.status==200
        selector("beta-revoke").click()
        expect(selector("beta-result")).to_contain_text("Access changed")
        expect(selector("beta-revoke")).to_be_disabled()
        selector("beta-read").click()
        expect(selector("beta-state")).to_contain_text("revision 2")
        selector("beta-revoke").click()
        expect(selector("beta-result")).to_have_text("Beta access revoked.")
        expect(selector("beta-state")).to_contain_text("revoked")
        # Student sees updated labels without logging out or changing URL.
        expect(ps.locator('a[href="#surgery/1/ch6"]')).to_contain_text("Premium · locked",timeout=45000)
        target.fill("test-other")
        expect(selector("beta-grant")).to_be_disabled()
        selector("beta-read").click()
        expect(selector("beta-state")).to_have_text("No beta access granted.")
        # A stale identity may not load even the aggregate dashboard.
        with pa.expect_response(lambda r:r.url==ORIGIN+"/admin/summary") as stale:
            identity("old-owner")
        assert stale.value.status==401
        expect(selector("")).to_be_hidden()
        expect(target).to_have_value("")
        expect(selector("accounts")).to_have_text("")
        # Also cover expiry after the dashboard opened with a recent login.
        identity("test-owner")
        expect(selector("")).to_be_visible()
        pa.evaluate("window.fixtureAuth.token='old-owner'")
        target.fill("test-student")
        selector("beta-read").click()
        expect(selector("beta-result")).to_contain_text("Sign out and sign in again")
        pa.evaluate("dispatchEvent(new Event('offline'))")
        expect(selector("")).to_be_hidden()
        expect(target).to_have_value("")
        expect(selector("beta-state")).to_have_text("")
        print("PASS local private-beta dashboard review, grant, stale conflict, revoke and safe clearing")
    finally:
        admin.close();student.close()

def subject_run(browser):
    ctx,page=page_for(browser)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    try:
        opened(ctx,"test-student",204)
        enter(page)
        page.set_viewport_size({"width":320,"height":780})
        for slug,name,paper in [("ent","Otorhinolaryngology","1"),("ophthalmology","Ophthalmology","2")]:
            page.locator('a.row[href="#'+slug+'"]').click()
            expect(page.locator("h1")).to_have_text(name)
            expect(page.locator("#view a.row")).to_have_count(1)
            for path in [slug+"/"+paper,slug+"/"+paper+"/ch1",slug+"/"+paper+"/ch1/LAQ"]:
                page.locator('a.row[href="#'+path+'"]').click()
            expect(page.locator(".question")).to_contain_text("Practice only")
            page.locator(".studyActions").get_by_text("Bookmark").click()
            page.locator(".studyActions").get_by_text("Mark reviewed").click()
            for _ in range(4):
                page.locator("#back").click()
            expect(page.locator(".resume")).to_contain_text(name)
            page.locator(".studyNav").get_by_text("Bookmarks").click()
            sheet=page.locator("#studySheet")
            sheet.get_by_label("Subject",exact=True).select_option(slug)
            expect(sheet.locator("a")).to_have_count(1)
            expect(sheet.locator("a")).to_contain_text(slug+" example")
            assert sheet.evaluate("d=>d.scrollWidth<=d.clientWidth+1")
            sheet.get_by_role("button",name="Close").click()
        expect(page.locator(".studyMetrics")).to_contain_text("2 / 57 chapters")
        # Earlier consent covered annotations and settings only.
        page.evaluate("localStorage.setItem('mbbs-account-'+readerScope+'-cloud-sync',JSON.stringify({enabled:true}))")
        page.reload()
        expect(page.locator("html")).to_have_attribute("data-reading","")
        profile(page)
        expect(page.locator("#profileStatus")).to_contain_text("Sync paused")
        assert snapshot(ctx,scope(page))=={"version":0,"payload":None}
        page.locator("#profileEnable").click()
        expect(page.locator("#profileStatus")).to_contain_text("Synced")
        payload=snapshot(ctx,scope(page))["payload"]
        assert payload["study"]["saved"]==["ophthalmology-demo-1","ent-demo-1"]
        assert payload["settings"]["reading"]["subject"]=="Ophthalmology"
        assert not errors,errors
        print("PASS synthetic ENT and Ophthalmology navigation, single-paper routing, bookmarks, reviews and sync")
    finally:
        ctx.close()

if __name__=="__main__":
    assert os.environ.get("NATIVE_READER_ROOT")
    with sync_playwright() as p:
        for engine,mode in ((p.chromium,"subjects"),(p.webkit,"subjects"),(p.chromium,"study"),(p.webkit,"study"),(p.chromium,"normal"),(p.webkit,"normal"),(p.chromium,"paid"),(p.webkit,"paid"),(p.chromium,"beta"),(p.webkit,"beta")):
            env={**os.environ,"MBBS_NATIVE_FIXTURE":"1","MBBS_SUBJECT_FIXTURE":"1" if mode=="subjects" else "0","MBBS_MEMBERSHIP_FIXTURE":"1" if mode=="paid" else "0","MBBS_BETA_FIXTURE":"1" if mode=="beta" else "0"}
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
                    if mode=="subjects":subject_run(browser)
                    elif mode=="paid":membership_run(browser,server)
                    elif mode=="beta":beta_run(browser)
                    elif mode=="study":study_run(browser)
                    else:run(browser)
                finally:browser.close()
            finally:
                server.terminate();server.wait(timeout=10)
