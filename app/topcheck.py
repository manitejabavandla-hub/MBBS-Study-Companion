"""Local full release check. Run after the pinned private build."""
import json,os
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).parent/'.preview-dist'
pack=json.loads((root.parent/'.private/reader.json').read_text())
def route(r):
    u=r.request.url.split('?')[0]
    if 'gstatic.com/' in u:
        return r.fulfill(content_type='text/javascript',headers={'Access-Control-Allow-Origin':'*'},body="""export const initializeApp=()=>({}),getAuth=()=>({currentUser:{emailVerified:true,uid:'demo',displayName:'Demo User'}}),onAuthStateChanged=(a,f)=>f(a.currentUser),reload=async()=>{},getIdToken=async()=>'demo'""")
    if u.endswith('/reader/open'):return r.fulfill(json=pack['catalog'],headers={'X-Study':'student'})
    if '/reader/pages/' in u:return r.fulfill(body=pack['pages'][u.split('/reader/')[1]],content_type='application/json')
    if '/app/' in u:
        f=root/'app'/(u.split('/app/')[1] or 'index.html')
        if f.is_file():return r.fulfill(path=str(f))
    return r.fulfill(status=404)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
    import time,statistics
    assert not (root/'app/pages').exists()
    times=[]
    errors=[]
    for width in [320,390,820]:
        p=b.new_page(viewport={'width':width,'height':844},service_workers='block',color_scheme='dark' if width==820 else 'light')
        p.route('**/*',route)
        p.goto('https://test.invalid/app/#surgery/1/ch1/LAQ')
        p.locator('.question').first.wait_for(timeout=6000)
        p.screenshot(path=f'top{width}.png')
        edge=0
        for name in ['jumpWrap','pen','draw','type','theme']:
            el=p.locator('#'+name)
            box=el.bounding_box()
            print(width,name,box)
            assert box['x']>=edge and box['height']>=44 and box['width']>=44
            edge=box['x']+box['width']
            assert edge<=width and 'radial-gradient' in el.evaluate('e=>getComputedStyle(e).backgroundImage')
        p.locator('#pen').click()
        expect(p.locator('#pen')).to_have_attribute('aria-pressed','true')
        p.close()
