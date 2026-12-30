"""Local Wrangler/workerd only. Intercept web SDK imports and Google account lookup."""
import os
import base64
import json
import time
from playwright.sync_api import expect,sync_playwright

ORIGIN="https://127.0.0.1:8822"
now=int(time.time())
claims={"sub":"pilot-fixture","aud":"mbbs-study-companion",
        "iss":"https://securetoken.google.com/mbbs-study-companion","iat":now-2,
        "auth_time":now-30,"exp":now+3000,"email_verified":True,"firebase":{"sign_in_provider":"google.com"}}
encoded=base64.urlsafe_b64encode(json.dumps(claims).encode()).decode().rstrip("=")
fake_auth="""
const user={uid:"pilot-fixture",emailVerified:true,displayName:"Device test"};
export function getAuth(){return {authStateReady:async()=>{},currentUser:user}}
export function onAuthStateChanged(auth,next){queueMicrotask(()=>next(user))}
export async function getIdToken(){return "test."""+encoded+""".fixture"}
"""

def route_request(route):
    url=route.request.url
    if url.startswith(ORIGIN+"/"):
        route.continue_()
    elif url.startswith("https://www.gstatic.com/firebasejs/") and url.endswith("/firebase-auth.js"):
        route.fulfill(status=200,content_type="text/javascript",headers={"Access-Control-Allow-Origin":ORIGIN},body=fake_auth)
    elif url.startswith("https://www.gstatic.com/firebasejs/") and url.endswith("/firebase-app.js"):
        route.fulfill(status=200,content_type="text/javascript",headers={"Access-Control-Allow-Origin":ORIGIN},body="export const initializeApp=()=>({});")
    else:
        route.abort()

def device(browser,width,height):
    context=browser.new_context(ignore_https_errors=True,viewport={"width":width,"height":height})
    context.route("**/*",route_request)
    page=context.new_page()
    page.on("dialog",lambda dialog:dialog.accept())
    page.set_default_timeout(12000)
    page.goto(ORIGIN+"/")
    expect(page.locator("#account-open")).to_be_visible()
    return page

def home(page):
    expect(page.locator("html")).to_have_attribute("data-reading","")
    expect(page.locator("h1")).to_have_text("Device sync test")
    expect(page.locator(".pilotBuild")).to_have_text("Build local")
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
    assert page.evaluate("async()=>!navigator.serviceWorker.controller&&(await caches.keys()).length===0")

def enter(page, *, returning=False):
    page.locator("#account-open").click()
    if returning:
        # Pulling a newer copy deliberately reloads the reader. Wait for
        # acknowledgement on the settled document before evaluating its DOM.
        expect(page.locator("#pilotSyncHint")).to_have_text("Synced.",timeout=20000)
    home(page)

def stop(page):
    page.locator("#readerEnd").click()
    expect(page.locator("#account-open")).to_be_visible()

def draw(page):
    page.locator("#draw").click()
    layer=page.locator(".question .pageInk").first
    expect(layer).to_be_visible()
    box=layer.bounding_box()
    page.mouse.move(box["x"]+25,box["y"]+70)
    page.mouse.down()
    page.mouse.move(box["x"]+90,box["y"]+78,steps=7)
    page.mouse.up()
    expect(layer.locator("path")).to_have_count(1)
    page.locator("#drawDone").click()

def check_transfer(page, strokes):
    # Confirm the server's committed state separately from the local counter.
    state=page.evaluate("""async () => {
      const r=await pilotRequest('/session/profile',{cache:'no-store',signal:AbortSignal.timeout(8000),
          headers:{'X-MBBS-Reader-Scope':readerScope}});
      if(!r.ok)return {status:r.status};
      const {version,payload}=await r.json();
      return {version,marks:payload?.annotations?.entries[0]?.marks.length,
         strokes:payload?.annotations?.freehand?.[0]?.records.reduce((n,r)=>n+r.strokes.length,0)};
    }""")
    assert state.get("marks")==1 and state.get("strokes")==strokes, state
    return state["version"]

def wait_for_home_copy(page, label):
    try:
        expect(page.locator(".pilotStatus strong")).to_have_text(label,timeout=15000)
    except AssertionError:
        print("Pilot sync state",page.evaluate("""() => {
          const m=JSON.parse(localStorage.getItem('mbbs-account-'+readerScope+'-cloud-sync'));
          return {version:m?.version,enabled:m?.enabled,hidden:document.hidden,
             atHome:!location.hash||location.hash==='#subjects',
             status:document.getElementById('profileStatus')?.textContent,
             layoutCount:backupData().freehand?.[0]?.records.length};
        }"""))
        raise

def run(browser):
    a=device(browser,820,1180)
    b=device(browser,390,844)
    c=device(browser,360,800)
    enter(a)
    b.locator("#account-open").click()
    expect(b.locator("#account-status")).to_contain_text("Another device")
    c.locator("#account-open").click()
    expect(c.locator("#account-status")).to_contain_text("Two browsers")
    a.locator("a.row").click()
    expect(a.locator(".question")).to_have_count(4)
    # Go through the reader's editor. Saving directly to storage skips
    # the margin decoration that is part of the ink layout fingerprint.
    a.locator(".question article strong").first.evaluate("""node => {
        const range=document.createRange();
        range.selectNodeContents(node);
        const selection=getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
    }""")
    a.locator("#useText").click()
    expect(a.locator("#quote")).to_have_text("blue notebook")
    a.locator("#yellow").click()
    a.locator("#margin").fill("trial text")
    a.locator("#saveMark").click()
    expect(a.locator(".question [data-margin=true]")).to_have_text("blue notebook")
    draw(a)
    a.locator("#back").click()
    home(a)
    expect(a.locator(".pilotStatus strong")).to_have_text("1 text mark · 1 stroke")
    a.locator("#readerAccount").click()
    a.locator("#profileEnable").click()
    expect(a.locator("#profileStatus")).to_have_text("Synced.")
    first=check_transfer(a,1)
    # An unavailable cloud copy must not result in a silent handoff.
    # The same browser should be able to retry without surrendering its lease.
    def outage(route):
        route.fulfill(status=503,body="Unavailable")
    a.route("**/session/profile",outage)
    a.locator("#readerEnd").click()
    expect(a.locator("#handoffWarning")).to_be_visible()
    expect(a.locator("#readerEnd")).to_contain_text("Retry")
    expect(a.locator("#leaveLocal")).to_be_enabled()
    expect(a.locator("#profileStatus")).to_contain_text("Sync not completed")
    b.locator("#account-open").click()
    expect(b.locator("#account-status")).to_contain_text("Another device")
    a.unroute("**/session/profile",outage)
    assert check_transfer(a,1)==first
    stop(a)
    enter(b)
    b.locator("#readerAccount").click()
    b.locator("#profileEnable").click()
    wait_for_home_copy(b,"1 text mark · 1 stroke")
    home(b)
    b.locator("a.row").click()
    expect(b.locator(".question")).to_have_count(4)
    expect(b.locator(".question .pageInk path")).to_have_count(0)
    b.locator(".question [data-margin=true]").click()
    expect(b.locator("#margin")).to_have_value("trial text")
    b.locator("#margin").fill("from the phone")
    b.locator("#saveMark").click()
    expect(b.locator("#noteSheet")).not_to_be_visible()
    draw(b)
    b.locator("#back").click()
    home(b)
    expect(b.locator(".pilotStatus strong")).to_have_text("1 text mark · 2 strokes")
    b.locator("#readerAccount").click()
    b.locator("#profileSync").click()
    expect(b.locator("#profileStatus")).to_have_text("Synced.")
    second=check_transfer(b,2)
    assert second>first
    stop(b)
    enter(a,returning=True)
    wait_for_home_copy(a,"1 text mark · 2 strokes")
    home(a)
    assert check_transfer(a,2)==second
    a.locator("a.row").click()
    expect(a.locator(".question")).to_have_count(4)
    expect(a.locator(".question .pageInk path")).to_have_count(1)
    a.locator(".question [data-margin=true]").click()
    expect(a.locator("#margin")).to_have_value("from the phone")
    a.locator("#cancelMark").click()
    # Simulate a mobile interruption and a fresh opening from the account.
    # No stale hash may create a reading position ahead of the first pull.
    a.evaluate("dispatchEvent(new Event('offline'))")
    expect(a.locator("#account-open")).to_be_visible()
    expect(a.locator(".question")).to_have_count(0)
    enter(a,returning=True)
    expect(a.locator(".pilotStatus strong")).to_have_text("1 text mark · 2 strokes")
    a.locator("#readerAccount").click()
    expect(a.locator("#profileStatus")).to_have_text("Synced.")
    a.route("**/session/profile",outage)
    a.locator("#readerEnd").click()
    expect(a.locator("#handoffWarning")).to_be_visible()
    a.locator("#leaveLocal").click()
    expect(a.locator("#account-open")).to_be_visible()
    enter(b,returning=True)
    wait_for_home_copy(b,"1 text mark · 2 strokes")
    assert check_transfer(b,2)>=second
    # Each browser engine uses a disposable, separate Wrangler store.
    print("PASS pilot single-reader limit, tablet to phone to tablet sync, layout guard, offline lock, safe retry, reconnect and explicit local-only exit")

if __name__=="__main__":
    import sys
    with sync_playwright() as pw:
        browser=getattr(pw,sys.argv[1]).launch(**({"executable_path":os.environ["CHROMIUM_PATH"]} if sys.argv[1]=="chromium" and os.environ.get("CHROMIUM_PATH") else {}))
        try:run(browser)
        finally:browser.close()
