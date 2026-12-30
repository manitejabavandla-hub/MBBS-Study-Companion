"""Exercise the shipped UI and Firebase Web SDK using only loopback Auth Emulator accounts."""
import hashlib
import json
import os
from pathlib import Path
import re
import sys
import subprocess
import time
from urllib.parse import urlparse
from urllib.request import Request, ProxyHandler, build_opener, urlopen
from uuid import uuid4

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
GATEWAY = "http://127.0.0.1:8812"
HOME = "http://127.0.0.1:9099/MBBS-Study-Companion/"
AUTH = "http://127.0.0.1:9099"
CDN = "https://www.gstatic.com/firebasejs/13.5.1/"
STAGE = "--stage" in sys.argv
SDK = {
    "firebase-app.js": "5e91c45ba27eba8764731a071d7892413bd3aede7d5ea3ad718bbb82c61b9115",
    "firebase-auth.js": "ff4b1670d5e7b94fb34f9cb5e74268bba34cbc7c3820898ff5c50dd7afeac2a7",
}
FILES = {p.relative_to(ROOT).as_posix(): p for p in ROOT.rglob("*.html")
         if p.parent in (ROOT, ROOT / "paper2")}
FILES["account.mjs"] = ROOT / "account.mjs"
if STAGE:
    HOME += "staging/"
    FILES = {p.name: p for p in (ROOT / "staging").iterdir()}
    SDK["firebase-firestore-lite.js"] = "ef7cd75a1347fd49b53c2e77c6f941b2e1b5ec1a8319bf80ac979ea3202f8fb9"
# Only the SDK entry points are wrapped. The HTML and account module run unchanged.
WRAPPERS = {
    "firebase-app.js": """
        export * from './real-firebase-app.js';
        import {initializeApp as init} from './real-firebase-app.js';
        export function initializeApp(config, name) {
          if (config.projectId !== 'mbbs-study-companion') throw Error('Unexpected target');
          return init({projectId:'demo-mbbs-local',apiKey:'fake-key',
            appId:'1:123:web:demo',authDomain:'demo-mbbs-local.firebaseapp.com'}, name);
        }""",
    "firebase-firestore-lite.js": """
        export * from './real-firebase-firestore-lite.js';
        import * as F from './real-firebase-firestore-lite.js';
        let db;
        export function getFirestore(app) {
          if (!db) {
            db = F.getFirestore(app);
            F.connectFirestoreEmulator(db,"127.0.0.1",8080);
          }
          return db;
        }""",
    "firebase-auth.js": """
        export * from './real-firebase-auth.js';
        import * as A from './real-firebase-auth.js';
        export function getAuth(app) {
          const auth = A.getAuth(app);
          if (app.name === "mbbs-staging") globalThis.testAuth = auth;
          A.connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});
          return auth;
        }"""
}


def local(path, data=None):
    body = None if data is None else json.dumps(data).encode()
    req = Request(AUTH + path, data=body, headers={"Content-Type": "application/json"})
    with build_opener(ProxyHandler({})).open(req, timeout=5) as response:
        return json.load(response)


def action_codes(email, kind):
    result = local("/emulator/v1/projects/demo-mbbs-local/oobCodes")
    return [c["oobCode"] for c in result["oobCodes"]
            if c["email"] == email and c["requestType"] == kind]


def load_sdk():
    files = {}
    for name, digest in SDK.items():
        if os.getenv("SDK_DIR"):
            data = (Path(os.environ["SDK_DIR"]) / name).read_bytes()
        else:
            with urlopen(CDN + name, timeout=45) as r:
                data = r.read()
        assert hashlib.sha256(data).hexdigest() == digest, name
        files["real-" + name] = data
    return files


def test_database(page, el):
    uid = page.evaluate("testAuth.currentUser.uid")
    assert page.evaluate("testAuth.app.name") == "mbbs-staging"
    page.click("#save")
    expect(page.locator("#result")).to_have_text("Test profile saved.", timeout=12000)
    page.click("#list")
    expect(page.locator("#result")).to_have_text("Administrator access required.")
    assert page.evaluate("""async cdn => {
        const F = await import(cdn+"firebase-firestore-lite.js");
        const db = F.getFirestore(testAuth.app);
        const uid = testAuth.currentUser.uid;
        const own = F.doc(db,"mbbsTestProfiles",uid);
        const tests = [
          () => F.setDoc(F.doc(db,"mbbsAdmins",uid),{enabled:true}),
          () => F.getDoc(F.doc(db,"mbbsTestProfiles","other")),
          () => F.getDocs(F.query(F.collection(db,"mbbsTestProfiles"),F.limit(25))),
          () => F.setDoc(own,{name:"A",role:"admin",updatedAt:F.serverTimestamp()}),
          () => F.setDoc(own,{name:"A",updatedAt:new Date(0)}),
          () => F.deleteDoc(F.doc(db,"mbbsTestProfiles","other")),
          () => F.getDoc(F.doc(db,"notes","private"))
        ];
        const results = [];
        for (const attempt of tests) {
          try { await attempt(); results.push("allowed"); }
          catch(e) { results.push(e.code); }
        }
        return results;
    }""", CDN) == ["permission-denied"] * 7
    target = ("http://127.0.0.1:8080/v1/projects/demo-mbbs-local/databases/(default)"
              "/documents/mbbsAdmins/" + uid)
    def role(value):
        req = Request(target, method="PATCH", data=json.dumps({
            "fields":{"enabled":{"booleanValue":value}}}).encode(),
            headers={"Authorization":"Bearer owner","Content-Type":"application/json"})
        with build_opener(ProxyHandler({})).open(req,timeout=5) as response:
            assert response.status == 200
    role(True)
    # Both the local Auth claim AND the revocable directory grant are required.
    req = Request(AUTH+"/identitytoolkit.googleapis.com/v1/projects/demo-mbbs-local/accounts:update",
        data=json.dumps({"localId":uid,"customAttributes":json.dumps({"mbbsDirectoryAdmin":True})}).encode(),
        headers={"Authorization":"Bearer owner","Content-Type":"application/json"})
    with build_opener(ProxyHandler({})).open(req,timeout=5) as response:
        assert response.status == 200
    page.evaluate("async()=>{await testAuth.currentUser.getIdToken(true)}")
    page.click("#list")
    expect(page.locator("#profiles")).to_contain_text("Updated student")
    # Verify an admin can list opted-in profiles but not read any other backup.
    assert page.evaluate("""async cdn => {
        const F = await import(cdn+"firebase-firestore-lite.js");
        const db = F.getFirestore(testAuth.app), uid = testAuth.currentUser.uid;
        const own = F.doc(db,"mbbsAnnotationBackups",uid);
        const other = F.doc(db,"mbbsAnnotationBackups","other");
        const value = version => ({format:"mbbs-annotations-v1",payload:"{}",version,updatedAt:F.serverTimestamp()});
        await F.setDoc(own,value(1));
        if ((await F.getDoc(own)).data().version !== 1) return false;
        const results = await Promise.allSettled([F.setDoc(own,value(2)),F.setDoc(own,value(2))]);
        if (results.filter(x=>x.status==="fulfilled").length !== 1 ||
            results.filter(x=>x.status==="rejected" && x.reason.code==="permission-denied").length !== 1) return false;
        for (const deny of [
          () => F.getDoc(other),
          () => F.getDocs(F.query(F.collection(db,"mbbsAnnotationBackups"),F.limit(25))),
          () => F.setDoc(other,value(1)),
          () => F.deleteDoc(other),
          () => F.setDoc(own,value(2)),
          () => F.setDoc(own,{...value(3),extra:true}),
          () => F.setDoc(own,{...value(3),payload:"x".repeat(200001)}),
          () => F.setDoc(own,{...value(3),updatedAt:new Date(0)})
        ]) {
          try { await deny(); return false; } catch(e) { if(e.code!=="permission-denied") return false; }
        }
        await F.deleteDoc(own);
        return !(await F.getDoc(own)).exists();
    }""", CDN)
    role(False)
    page.click("#list")
    expect(page.locator("#result")).to_have_text("Administrator access required.")
    expect(page.locator("#profiles li")).to_have_count(0)
    page.click("#remove")
    expect(page.locator("#result")).to_contain_text("Test profile removed")
    print("PASS owner profile, seven denied requests, console grant, admin listing and revocation", flush=True)


def run(browser, width, sdk):
    mobile = width <= 768
    ctx = browser.new_context(viewport={"width": width, "height": 844 if mobile else 900},
                              is_mobile=mobile, has_touch=mobile, service_workers="block")
    ctx.set_default_timeout(7000)
    errors = []
    blocked = []
    offline = False

    def route(r):
        url = r.request.url
        if STAGE and url.startswith("http://127.0.0.1:8080/"):
            response = r.fetch()
            return r.fulfill(response=response, headers={**response.headers,"access-control-allow-origin":urlparse(HOME).scheme+"://"+urlparse(HOME).netloc})
        if url.startswith(GATEWAY + "/"):
            return r.continue_()
        if url.startswith(AUTH + "/") and not url.startswith(HOME):
            return r.continue_()
        if url.startswith(HOME):
            name = urlparse(url).path.removeprefix(urlparse(HOME).path) or "index.html"
            if name in FILES:
                return r.fulfill(path=FILES[name], content_type="text/javascript" if name.endswith((".mjs", ".js"))
                                 else "text/html; charset=utf-8")
        if url.startswith(CDN):
            if offline:
                return r.abort()
            name = url[len(CDN):]
            if name in sdk or name in WRAPPERS:
                return r.fulfill(body=sdk.get(name) or WRAPPERS[name], content_type="text/javascript",
                                 headers={"Access-Control-Allow-Origin": "*"})
        # Fetch public popup helper scripts without passing browser headers, cookies or referrers.
        if r.request.resource_type == "script" and url.startswith("https://apis.google.com/"):
            callback = re.fullmatch(r"https://apis.google.com/js/api.js(?:[?]onload=(__iframefcb[0-9]+))?", url)
            if callback:
                key = "api.js"
                url = "https://apis.google.com/js/api.js"
            elif url.startswith("https://apis.google.com/_/scs/") and "m=gapi_iframes/" in url:
                key = "iframe-helper.js"
            else:
                return r.abort()
            if key not in sdk:
                cached = Path(os.environ["SDK_DIR"]) / key if os.getenv("SDK_DIR") else None
                if cached and cached.is_file():
                    sdk[key] = cached.read_bytes()
                else:
                    with urlopen(url, timeout=20) as a:
                        sdk[key] = a.read()
            data = sdk[key]
            if callback and callback[1]:
                data = data.replace(b'"gapi_onload"', ('"' + callback[1] + '"').encode())
            return r.fulfill(body=data, content_type="text/javascript")
        # The emulator's Google account picker references optional styling on third-party CDNs.
        if url.startswith("https://apis.google.com/") and r.request.resource_type != "script":
            # Block optional GAPI diagnostics. No non-script traffic leaves the browser.
            return r.abort()
        if urlparse(url).hostname not in ("unpkg.com", "fonts.googleapis.com", "fonts.gstatic.com",
                                         "cdnjs.cloudflare.com", "lh3.googleusercontent.com"):
            blocked.append(urlparse(url).hostname)
        return r.abort()

    ctx.route("**/*", route)
    page = ctx.new_page()
    page.on("pageerror", lambda e: errors.append(str(e)))
    el = lambda name: page.locator("#account-" + name)
    status = lambda msg: expect(el("status")).to_contain_text(msg)
    uid = uuid4().hex[:12]
    email = uid + "@example.invalid"
    pw = uuid4().hex
    user = "Student <b>Test</b> " + "a" * 60

    def check_width():
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), width

    def login(password):
        el("email").fill(email)
        el("password").fill(password)
        el("submit").click()

    try:
        page.goto(HOME)
        expect(el("google")).to_be_visible(timeout=45000)
        expect(el("google")).to_be_enabled()
        check_width()
        el("switch").click()
        el("name").fill(user)
        el("show").click()
        expect(el("password")).to_have_attribute("type", "text")
        el("show").click()
        expect(el("password")).to_have_attribute("type", "password")
        login("short")
        assert el("password").evaluate("i => !i.checkValidity()")
        login(pw)
        status("Account created.")
        expect(el("display")).to_have_text(user)
        assert el("display").locator("b").count() == 0
        expect(el("verify-actions")).to_be_visible()
        expect(el("edit")).to_be_hidden()
        check_width()
        assert len(action_codes(email, "VERIFY_EMAIL")) == 1
        el("refresh").click()
        status("Email not verified yet")
        expect(el("resend")).to_be_enabled(timeout=35000)
        el("resend").click()
        status("Firebase accepted the verification email request")
        expect(el("resend")).to_be_disabled()
        codes = action_codes(email, "VERIFY_EMAIL")
        assert len(codes) >= 2
        api = "/identitytoolkit.googleapis.com/v1/accounts:"
        local(api + "update?key=fake-key", {"oobCode": codes[-1]})
        el("refresh").click()
        expect(el("edit")).to_be_visible()
        el("edit-name").fill("Updated student")
        el("edit").locator("button").click()
        status("Profile saved")
        page.reload()
        expect(el("display")).to_have_text("Updated student")
        if STAGE:
            test_database(page, el)
            check_width()
        other = ctx.new_page()
        other.goto(HOME)
        expect(other.locator("#account-address")).to_have_text(email)
        el("logout").click()
        expect(other.locator("#account-guest")).to_be_visible()
        other.close()
        login("wrong-password")
        status("incorrect")
        expect(el("password")).to_have_value("")
        el("reset").click()
        status("If an account exists")
        expect(el("reset")).to_be_disabled()
        new_pw = uuid4().hex
        local(api + "resetPassword?key=fake-key", {
            "oobCode": action_codes(email, "PASSWORD_RESET")[-1], "newPassword": new_pw})
        login(pw)
        status("incorrect")
        login(new_pw)
        expect(el("address")).to_have_text(email)
        el("logout").click()
        expect(el("guest")).to_be_visible()
        print("PASS registration, resend, verification, profile, persistence, logout, recovery", flush=True)

        with ctx.expect_page(timeout=35000) as new:
            el("google").click()
        popup = new.value
        popup.locator("#add-account-button").click()
        popup.locator("#email-input").fill("google-" + email)
        popup.locator("#display-name-input").fill("Google Student")
        popup.locator("#sign-in").click()
        status("Signed in with Google")
        expect(el("display")).to_have_text("Google Student")
        el("logout").click()
        expect(el("guest")).to_be_visible()
        print("PASS simulated Google provider popup", flush=True)

        if STAGE:
            expect(page.locator("#tools")).to_be_hidden()
            assert not page.locator("#cards, #finder, #profiles li").count()
            assert not errors and not blocked, (errors, blocked)
            return
        expect(page.locator("#progress")).to_contain_text("12 cards due")
        page.select_option("#subject", label="Surgery")
        expect(page.locator("#progress")).to_contain_text("3 cards due")
        page.click("#reveal")
        expect(page.locator("#answer")).to_be_visible()
        page.click("#known")
        page.fill("#q", "Local question")
        page.fill("#a", "Local answer")
        page.click("#add button")
        page.reload()
        expect(page.locator("#progress")).to_contain_text("12 cards due • 13 total")
        page.click("a.surg")
        page.click("#paper1 > summary")
        page.fill("#finder", "shock")
        expect(page.locator("#count")).to_have_text(re.compile("^[1-9]"))
        page.goto(HOME + "paper2/index.html")
        page.fill("#finder", "orthopaedic infections")
        page.locator(".answer:visible").first.click()
        assert "boneinfection.html#" in page.url
        expect(page.locator(":target")).to_be_visible()
        page.click('label[for="script"]')
        expect(page.locator("#script")).not_to_be_checked()
        page.fill("#finder", "zznotfound")
        expect(page.locator("#count")).to_have_text("0 matching answers")
        print("PASS flashcards, search, chapter link and presentation switch", flush=True)
        page.goto(GATEWAY + "/theory.html")
        expect(el("guest")).to_be_visible(timeout=30000)
        assert "?next=" in page.url
        expect(page.locator("#cards")).to_have_count(0)
        login(new_pw)
        expect(el("open")).to_be_visible()
        el("open").click()
        expect(page.locator("#paper1")).to_be_visible(timeout=10000)
        page.click("#paper1 > summary")
        page.fill("#finder", "shock")
        expect(page.locator("#count")).to_have_text(re.compile("^[1-9]"))
        page.get_by_role("button", name="End reading").click()
        expect(el("open")).to_be_visible()
        assert ctx.request.get(GATEWAY + "/theory.html", max_redirects=0).status == 303
        page.goto(GATEWAY + "/")
        el("open").click()
        expect(page.locator("#cards")).to_be_visible()
        page.click("#known")
        page.fill("#q", "Personal question")
        page.fill("#a", "Personal answer")
        page.click("#add button")
        saved = page.evaluate("""() => Object.keys(localStorage).filter(k=>k.startsWith('mbbs-v1-'))
                              .map(k=>JSON.parse(localStorage.getItem(k)))""")
        assert len(saved) == 1 and set(saved[0]) == {"due", "custom"}
        assert len(saved[0]["due"]) == 12 and len(saved[0]["custom"]) == 1
        assert saved[0]["custom"][0]["a"] == "Personal answer"
        page.reload()
        expect(page.locator("#progress")).to_contain_text("12 cards due • 13 total")
        page.evaluate("window.dispatchEvent(new Event('offline'))")
        expect(el("open")).to_be_visible()
        el("logout").click()
        expect(el("guest")).to_be_visible()
        assert ctx.request.get(GATEWAY + "/study.html", max_redirects=0).status == 303
        print("PASS local private gateway, deep link, stop, offline event and logout", flush=True)
        offline = True
        page.goto(HOME)
        status("could not load")
        expect(el("retry")).to_be_enabled()
        expect(page.locator("#reveal")).to_be_enabled()
        assert not errors and not blocked, (errors, blocked)
        print("PASS failed SDK load, no unexpected destinations or page exceptions", flush=True)
    except Exception:
        print("Failure at", width, "px", errors, blocked, flush=True)
        if page.locator("#account-status").count():
            print(el("status").inner_text(), flush=True)
        raise
    finally:
        ctx.close()


if __name__ == "__main__":
    files = load_sdk()
    gateway = subprocess.Popen(["node", "gateway/server.mjs", "--local-emulator"], cwd=ROOT)
    try:
        for _ in range(100):
            if gateway.poll() is not None:
                raise RuntimeError("Local gateway failed")
            try:
                with build_opener(ProxyHandler({})).open(GATEWAY, timeout=1):
                    break
            except OSError:
                time.sleep(.1)
        else:
            raise RuntimeError("Local gateway startup timed out")
        with sync_playwright() as pw:
            for engine, widths in (("chromium", (360, 1280)), ("webkit", (390, 768))):
                if set(sys.argv) & {"webkit","chromium"} and engine not in sys.argv:
                    continue
                path = os.getenv("CHROMIUM_PATH") if engine == "chromium" else None
                browser = getattr(pw, engine).launch(executable_path=path)
                for width in widths:
                    print(engine, browser.version, width, flush=True)
                    run(browser, width, files)
                browser.close()
    finally:
        gateway.terminate()
        gateway.wait(timeout=5)
