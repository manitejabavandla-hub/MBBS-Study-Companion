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
    for width in [320,390,820,1280]:
        p=b.new_page(viewport={'width':width,'height':844},service_workers='block',color_scheme='dark' if width==390 else 'light')
        p.route('**/*',route)
        p.goto('https://test.invalid/app/#subjects')
        p.locator('#studentNav').wait_for()
        for key in ['subjects','home','subjects']:
            p.evaluate('k=>location.hash=k',key)
            p.wait_for_timeout(250)
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
            assert p.locator('#studentNav a').evaluate_all('els=>els.length===5&&els.every(e=>e.scrollWidth<=e.clientWidth+1&&e.clientHeight>=44)')
        p.screenshot(path=f'glass{width}.png')
        nav=p.locator('#studentNav')
        def position():
            return nav.evaluate("""e=>{const s=getComputedStyle(e,'::after');return [new DOMMatrix(s.transform).m41,parseFloat(s.width),s.opacity]}""")
        for i in [4,0,2,3,1]:
            nav.locator('a').nth(i).click()
            expect(nav.locator('a').nth(i)).to_have_attribute('aria-current','page')
            p.wait_for_timeout(610)
            x,w,opacity=position()
            assert abs(x-i*w)<1 and opacity=='1',(width,i,x,w,opacity)
        def center(i):
            box=nav.locator('a').nth(i).bounding_box()
            return box['x']+box['width']/2,box['y']+box['height']/2
        for start,end in [(1,4),(4,0),(0,3)]:
            p.mouse.move(*center(start))
            p.mouse.down()
            p.mouse.move(*center(end),steps=9)
            expect(nav.locator('a').nth(start)).to_have_attribute('aria-current','page')
            expect(nav.locator('a').nth(end)).to_have_attribute('data-hovered','')
            p.mouse.up()
            expect(nav.locator('a').nth(end)).to_have_attribute('aria-current','page')
        p.mouse.move(*center(3))
        p.mouse.down()
        x,y=center(0)
        p.mouse.move(x,y-120,steps=7)
        p.mouse.up()
        expect(nav.locator('a').nth(3)).to_have_attribute('aria-current','page')
        nav.locator('a').first.press('Enter')
        expect(nav.locator('a').first).to_have_attribute('aria-current','page')
        p.emulate_media(reduced_motion='reduce')
        assert p.locator('#studentNav').evaluate("e=>getComputedStyle(e).backdropFilter==='none'")
        assert nav.evaluate("e=>getComputedStyle(e,'::after').transitionDuration==='0s'")
        print('PASS',width)
