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
    for width in (390,820):
        p=b.new_page(viewport={'width':width,'height':844},service_workers='block',color_scheme='dark' if width==390 else 'light')
        p.route('**/*',route)
        p.set_default_timeout(4000)
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto('https://test.invalid/app/')
        p.click('#account-open')
        p.locator('#studentNav').wait_for()
        questions=0
        for text in pack['pages'].values():
            data=json.loads(text)
            start=time.perf_counter()
            p.evaluate('key=>location.hash=key',data['key'])
            expected=[q['uid'] for q in data['questions']]
            p.locator('.question[data-uid="'+expected[0]+'"]').first.wait_for(state='attached')
            times.append(round((time.perf_counter()-start)*1000))
            assert p.locator('.question').evaluate_all('ns=>ns.map(n=>n.dataset.uid)')==expected
            assert p.locator('.references').count()==1
            assert p.locator('.question svg').count()>=sum(q['answer'].count('<svg') for q in data['questions'])
            assert p.locator('.question table').count()==sum(q['answer'].count('<table') for q in data['questions'])
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),data['key']
            assert p.locator('#view[data-stamp],#viewer[data-stamp]').count()==0
            assert p.locator('#view').evaluate("v=>getComputedStyle(v,'::after').content")== 'none'
            questions+=len(expected)
        assert questions==543 and not errors,errors
        print('PASS',width,questions,len(pack['pages']))
        p.close()
    print('Local mocked median ms',statistics.median(times))
    b.close()
