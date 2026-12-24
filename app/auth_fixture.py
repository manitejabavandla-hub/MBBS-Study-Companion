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
AUTH="http://127.0.0.1:9099"
CDN="https://www.gstatic.com/firebasejs/13.5.1/"
PACK=json.loads((Path(__file__).resolve().parent/'.private/reader.json').read_text())
SDK = {
    "firebase-app.js": "5e91c45ba27eba8764731a071d7892413bd3aede7d5ea3ad718bbb82c61b9115",
    "firebase-auth.js": "ff4b1670d5e7b94fb34f9cb5e74268bba34cbc7c3820898ff5c50dd7afeac2a7",
}
WRAPPERS = {
    "firebase-app.js": """
        export * from './real-firebase-app.js';
        import {initializeApp as init} from './real-firebase-app.js';
        export function initializeApp(config, name) {
          if (config.projectId !== 'mbbs-study-companion') throw Error('Unexpected target');
          return init({projectId:'demo-mbbs-local',apiKey:'fake-key',
            appId:'1:123:web:demo',authDomain:'demo-mbbs-local.firebaseapp.com'}, name);
        }""",
    "firebase-auth.js": """
        export * from './real-firebase-auth.js';
        import * as A from './real-firebase-auth.js';
        export function getAuth(app) {
          const auth = A.getAuth(app);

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



def install(ctx,base,profiles=None,synthetic=False):
    root=Path(__file__).resolve().parent
    pack=json.loads((root/".synthetic/fixture.json").read_text()) if synthetic else PACK
    origin=base.split("/app/")[0]
    sdk=load_sdk()
    if profiles is None:profiles={}
    def route(r):
        url=r.request.url
        if url.startswith(origin+"/reader/"):
            # Only the emulator receives the test credential.
            assert r.request.headers.get("origin")==origin, "missing request origin"
            key=url.split("/reader/")[1]
            token=r.request.headers.get("authorization","").removeprefix("Bearer ")
            if not token or r.request.method!="POST":
                return r.fulfill(status=401)
            info=local("/identitytoolkit.googleapis.com/v1/accounts:lookup?key=fake-key",{"idToken":token})
            if not info["users"][0].get("emailVerified"):
                return r.fulfill(status=401)
            uid=info["users"][0]["localId"]
            if key=="erase-progress":
                profiles.pop(uid,None)
                profiles.pop(("journal",uid),None)
            if key in ("journal","save-journal"):uid=("journal",uid)
            if key in ("pulse","erase-progress"):return r.fulfill(status=204)
            if synthetic and profiles.get("blocked"):
                if key=="reset-browsers":
                    profiles["blocked"]=False
                    return r.fulfill(status=204)
                if key=="open":return r.fulfill(status=403,headers={"X-Reader-Recovery":"available"})
            if key=="open":return r.fulfill(headers={"x-study":"student"},json=pack["catalog"])
            if key in ("progress","journal"):return r.fulfill(json=profiles.get(uid,{"version":0,"data":{}}))
            if key in ("save-progress","save-journal"):
                body=r.request.post_data_json
                assert set(body)=={"version","data"}
                profiles[uid]={"version":body["version"]+1,"data":body["data"]}
                return r.fulfill(json={"version":profiles[uid]["version"]})
            return r.fulfill(content_type="application/json",body=json.dumps(pack["catalog"]) if key=="open" else pack["pages"][key])
        if url==base or url==base.rstrip('/'):
            # Only the loopback test document may contact the local Auth emulator.
            html=(root/('.synthetic/public' if synthetic else '.preview-dist')/'app/index.html').read_text()
            html=html.replace("connect-src 'self'", "connect-src 'self' "+AUTH).replace("frame-src ", "frame-src "+AUTH+" ")
            return r.fulfill(body=html,content_type="text/html; charset=utf-8")
        if url.startswith(AUTH+"/"):
            response=r.fetch()
            return r.fulfill(response=response,headers={**response.headers,"access-control-allow-origin":origin})
        if url.startswith(origin+"/"):return r.continue_()
        if url.startswith(CDN):
            name=url[len(CDN):]
            if name in sdk or name in WRAPPERS:
                return r.fulfill(body=sdk.get(name) or WRAPPERS[name],content_type="text/javascript",headers={"Access-Control-Allow-Origin":"*"})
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
        return r.abort()
    ctx.route("**/*",route)

def register(page):
    el=lambda name:page.locator("#account-"+name)
    email=uuid4().hex+"@example.invalid"
    pw=uuid4().hex
    expect(el("google")).to_be_visible(timeout=12000)
    expect(page.locator("#view")).to_have_count(0)
    el("switch").click()
    el("name").fill("Local test")
    el("email").fill(email)
    el("password").fill(pw)
    el("submit").click()
    expect(el("status")).to_contain_text("Account created",timeout=12000)
    expect(el("open")).to_be_hidden()
    codes=action_codes(email,"VERIFY_EMAIL")
    local("/identitytoolkit.googleapis.com/v1/accounts:update?key=fake-key",{"oobCode":codes[-1]})
    el("refresh").click()
    expect(el("open")).to_be_visible()
    expect(el("open")).to_be_enabled()
    return email,pw

def enter(page):
    if page.locator("#account-open").is_visible() and page.locator("#account-open").is_enabled():
        page.locator("#account-open").click()
    expect(page.locator("#view")).to_be_visible(timeout=12000)
