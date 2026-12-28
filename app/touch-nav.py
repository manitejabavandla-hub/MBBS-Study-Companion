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
    for width in [390,820]:
        p=b.new_page(viewport={'width':width,'height':844},service_workers='block',has_touch=True,is_mobile=True)
        p.route('**/*',route)
        p.goto('https://test.invalid/app/#subjects')
        nav=p.locator('#studentNav')
        nav.wait_for()
        session=p.context.new_cdp_session(p)
        def touch(kind,i):
            rect=nav.locator('a').nth(i).bounding_box()
            points=[] if kind in ['End','Cancel'] else [dict(x=rect['x']+rect['width']/2,y=rect['y']+20)]
            session.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=points))
        def stable():
            return nav.evaluate("""e=>[e,...e.querySelectorAll('a,svg')].map(n=>{
              const r=n.getBoundingClientRect();return [r.x,r.y,r.width,r.height,getComputedStyle(n).transform]
            })""")
        initial=stable()
        for start,end,cancel in [(1,4,False),(4,0,False),(0,3,True)]:
            touch('Start',start)
            p.wait_for_timeout(240)
            assert nav.evaluate("e=>{const y=new DOMMatrix(getComputedStyle(e,'::after').transform).m22;return y>1.075&&y<1.125}")
            assert stable()==initial
            touch('Move',end)
            p.wait_for_timeout(60)
            assert stable()==initial
            expect(nav.locator('a').nth(end)).to_have_attribute('data-hovered','')
            touch('Cancel' if cancel else 'End',end)
            expect(nav.locator('a').nth(start if cancel else end)).to_have_attribute('aria-current','page')
            p.wait_for_timeout(600)
            assert stable()==initial
        for i in [1,4,0,2]:
            nav.locator('a').nth(i).tap()
            assert stable()==initial
        expect(nav.locator('a').nth(2)).to_have_attribute('aria-current','page')
        p.wait_for_timeout(650)
        assert nav.evaluate("e=>new DOMMatrix(getComputedStyle(e,'::after').transform).m22===1&&!e.hasAttribute('data-pressing')")
        p.emulate_media(reduced_motion='reduce')
        touch('Start',2)
        assert nav.evaluate("e=>!e.hasAttribute('data-pressing')")
        touch('Cancel',2)
        print('PASS touch',width)
