"""Local Wrangler/workerd only. Intercept web SDK imports and Google account lookup."""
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
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
    assert page.evaluate("async()=>!navigator.serviceWorker.controller&&(await caches.keys()).length===0")

def enter(page):
    page.locator("#account-open").click()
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
    a.evaluate("""() => {
      const node=active.nodes[0], start=node.textContent.indexOf("blue notebook");
      const mark=makeMark(node.textContent,start,start+13);
      mark.style="yellow";mark.body="trial text";
      if(storeMark(node.dataset.uid,mark))throw Error("Failed to write mark");
    }""")
    draw(a)
    a.locator("#back").click()
    home(a)
    expect(a.locator(".pilotStatus strong")).to_have_text("1 text mark · 1 stroke")
    a.locator("#readerAccount").click()
    a.locator("#profileEnable").click()
    expect(a.locator("#profileStatus")).to_have_text("Synced.")
    stop(a)
    enter(b)
    b.locator("#readerAccount").click()
    b.locator("#profileEnable").click()
    expect(b.locator(".pilotStatus strong")).to_have_text("1 text mark · 1 stroke")
    home(b)
    b.locator("a.row").click()
    expect(b.locator(".question")).to_have_count(4)
    expect(b.locator(".question .pageInk path")).to_have_count(0)
    assert b.evaluate('backupData().entries[0].marks[0].body==="trial text"')
    draw(b)
    b.locator("#back").click()
    home(b)
    expect(b.locator(".pilotStatus strong")).to_have_text("1 text mark · 2 strokes")
    b.locator("#readerAccount").click()
    b.locator("#profileSync").click()
    expect(b.locator("#profileStatus")).to_have_text("Synced.")
    stop(b)
    enter(a)
    expect(a.locator(".pilotStatus strong")).to_have_text("1 text mark · 2 strokes")
    a.locator("a.row").click()
    expect(a.locator(".question .pageInk path")).to_have_count(1)
    a.evaluate("dispatchEvent(new Event('offline'))")
    expect(a.locator("#account-open")).to_be_visible()
    expect(a.locator(".question")).to_have_count(0)
    # Remove current registrations and clear only the synthetic test profile
    # by using a unique ephemeral Wrangler store for every browser engine.
    print("PASS pilot single-reader limit, tablet to phone to tablet sync, layout guard, offline lock")

if __name__=="__main__":
    import sys
    with sync_playwright() as pw:
        browser=getattr(pw,sys.argv[1]).launch()
        try:run(browser)
        finally:browser.close()
