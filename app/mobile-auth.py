from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os
root=Path(__file__).parent/'.preview-dist/app'
def route(r):
    if 'gstatic.com/' in r.request.url:
        return r.fulfill(content_type='text/javascript',headers={'Access-Control-Allow-Origin':'*'},body="""export const initializeApp=()=>({}),getAuth=()=>({}),onAuthStateChanged=(a,f)=>f(null),GoogleAuthProvider=class {},signInWithPopup=async()=>{throw Error('missing initial state')}""")
    f=root/(r.request.url.split('?')[0].split('/app/')[-1] or 'index.html')
    if f.is_file():return r.fulfill(path=str(f))
    return r.fulfill(status=404)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'])
    for ua in ['WhatsApp','Instagram','iPhone Safari','Android Chrome','blocked']:
        p=b.new_page(user_agent=ua,viewport={'width':390,'height':844})
        p.route('**/*',route)
        if ua=='blocked':p.add_init_script("Object.defineProperty(window,'sessionStorage',{get(){throw Error()}})")
        p.goto('https://example.invalid/app/?private=1')
        expect(p.locator('#account-email')).to_be_enabled()
        google=p.locator('#account-google')
        if ua in ['WhatsApp','Instagram']:expect(google).to_be_hidden()
        else:
            google.click(timeout=3000)
            expect(google).to_have_text('Retry Google sign-in')
            expect(google).to_be_enabled()
            expect(p.locator('#account-status')).to_contain_text('cannot keep' if ua=='blocked' else 'did not finish')
        expect(p.get_by_text('Copy app link')).to_be_visible()
        p.close()
        print('PASS',ua)
