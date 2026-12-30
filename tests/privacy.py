"""Intercept the actual Google tag in a synthetic opt-in build. No events reach Google."""
import os
from pathlib import Path
from urllib.parse import unquote_plus
from urllib.request import urlopen

from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
SITE = "https://manitejabavandla-hub.github.io/MBBS-Study-Companion/"
TAG = "https://www.googletagmanager.com/gtag/js?id=G-64QXZTLDQK"
if os.getenv("SDK_DIR"):
    tag = (Path(os.environ["SDK_DIR"]) / "gtag.js").read_bytes()
else:
    with urlopen(TAG, timeout=30) as src:
        tag = src.read()
controller = (ROOT / "account.mjs").read_text()
# Production switch remains off. Expose report only inside this network-isolated test.
assert "const ANALYTICS_APPROVED = false" in controller
preview = controller.replace("const ANALYTICS_APPROVED = false", "const ANALYTICS_APPROVED = true")
preview += "\nwindow.testReport = report;"


def check(browser):
    ctx = browser.new_context()
    events, unexpected, loads = [], [], []

    def route(r):
        url = r.request.url
        if url.split("?")[0] == SITE:
            return r.fulfill(path=ROOT / "index.html", content_type="text/html")
        if url == SITE + "account.mjs":
            return r.fulfill(body=preview, content_type="text/javascript")
        if url == "https://mbbs-study-companion.web.app/analytics.html":
            return r.fulfill(path=ROOT / "privacy/analytics.html", content_type="text/html")
        if url.startswith("https://www.gstatic.com/firebasejs/"):
            return r.fulfill(body="""export function initializeApp() {return {}}
                export function getAuth() {return {currentUser:null}}
                export function onAuthStateChanged(a,cb) {cb(null)}""",
                headers={"Access-Control-Allow-Origin": "*"}, content_type="text/javascript")
        if url == TAG:
            loads.append(r.request.headers.get("referer"))
            return r.fulfill(body=tag, content_type="text/javascript")
        if ".google-analytics.com/g/collect" in url or ".analytics.google.com/g/collect" in url:
            events.append(unquote_plus(url + " " + (r.request.post_data or "") + str(r.request.headers)))
            return r.fulfill(status=204, headers={"Access-Control-Allow-Origin":"*"})
        unexpected.append(url.split("?")[0])
        return r.abort()

    ctx.route("**/*", route)
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(SITE + "?email=canary@example.invalid")
    page.click("#mbbs-account summary")
    box = page.locator("#account-analytics")
    box.click()
    expect(box).not_to_be_checked()
    assert loads == [] and events == []
    page.goto(SITE)
    page.click("#mbbs-account summary")
    page.fill("#account-email", "canary@example.invalid")
    page.fill("#account-password", "PRIVATE-FIELD")
    assert loads == [] and events == []
    box.check()
    expect(page.locator("#account-analytics-status")).to_contain_text("on for this visit")
    page.evaluate("""() => {
        testReport("login_success");
        testReport("registration_success");
        testReport("canary@example.invalid");
        const frame = document.querySelector("iframe");
        frame.contentWindow.postMessage("PRIVATE-FIELD", "*");
    }""")
    page.wait_for_timeout(7700)
    payload = " ".join(events)
    print("Intercepted", len(events), "requests. Unexpected destinations", unexpected)
    assert loads == [None] and not unexpected and not errors
    assert "canary" not in payload and "PRIVATE-FIELD" not in payload
    assert "example.invalid" not in payload and "form_submit" not in payload
    assert "uid=" not in payload and "user_id" not in payload and "form_start" not in payload
    for name in ("account_page_view", "login_success", "registration_success"):
        assert "en=" + name in payload, name
    box.uncheck()
    expect(page.locator("iframe")).to_have_count(0)
    count = len(events)
    page.evaluate("testReport('login_success')")
    page.wait_for_timeout(1200)
    assert len(events) == count
    ctx.close()


with sync_playwright() as pw:
    for engine in ("chromium", "webkit"):
        path = os.getenv("CHROMIUM_PATH") if engine == "chromium" else None
        b = getattr(pw, engine).launch(executable_path=path)
        check(b)
        print("PASS", engine, "opt-in, isolated event names, no form canaries, withdrawal")
        b.close()
