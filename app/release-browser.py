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
    if '/reader/pages/' in u:
        data=pack['pages'][u.split('/reader/')[1]]
        if isinstance(data,list):
            data=json.dumps([page for k in data for page in json.loads(pack['pages'][k])])
        return r.fulfill(body=data,content_type='application/json')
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
        p.locator('#studentNav').wait_for()
        expect(p.locator('#studentNav a[href="#subjects"]')).to_have_attribute('aria-current','page')
        expect(p.locator('#view h1')).to_have_text('Subjects')
        questions=0
        docs=pack['catalog'].get('pyqs',[])
        if docs:
            assert [d['count'] for d in docs]==[60,49,54,25,42,50,43,34,39,34,29,35,35,32]
            for i,doc in enumerate(docs):
                p.evaluate("location.hash='subjects'")
                if i==0:
                    p.locator('#view a[href="#surgery"]').click()
                    for n in [1,2]:expect(p.locator(f'#view a[href="#surgery/{n}"]')).to_be_visible()
                subject={4:'oph',5:'ent'}.get(i)
                if subject and any(c['paper']==subject for c in pack['catalog']['chapters']):
                    p.locator('#view a[href="#'+subject+'/1"]').click()
                    for c in pack['catalog']['chapters']:
                        if c['paper']==subject: expect(p.locator('#view a[href="#'+subject+'/1/'+c['id']+'"]')).to_be_visible()
                p.locator(f'#view a[href="#pyqs/{i}"]').click()
                paper=p.locator('.pyqPaper')
                expect(paper).to_be_visible()
                assert not (root/'app'/doc['key']).exists()
                for n,(_,lines,*extras) in enumerate(page for k in doc['keys'] for page in json.loads(pack['pages'][k])):
                    slot=paper.locator('.pyqSlot').nth(n)
                    slot.evaluate("e=>e.scrollIntoView({block:'center'})")
                    slot.locator('svg').wait_for()
                    if extras:
                        assert slot.locator('svg image').count()==2
                        assert slot.locator('svg a').evaluate_all('els=>els.map(e=>e.getAttribute("href"))')==[r[-1] for r in extras[0]]
                    assert slot.locator('text').all_text_contents()==[line[0] for line in lines]
                assert paper.locator('svg').count()<15
                p.locator('#view select').select_option('0')
                paper.locator('.pyqSlot').first.locator('svg').wait_for()
                p.get_by_text('Zoom in',exact=True).filter(visible=True).first.click()
                assert paper.evaluate('p=>p.scrollWidth>p.clientWidth')
                assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
                p.get_by_text('Fit page',exact=True).filter(visible=True).first.click()
            print('PASS PYQs',width)
        for name,text in pack['pages'].items():
            if name.startswith('pages/pyq-'):continue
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
        assert questions==sum(g['count'] for c in pack['catalog']['chapters'] for g in c['groups']) and not errors,errors
        print('PASS',width,questions,len(pack['pages']))
        p.close()
    print('Local mocked median ms',statistics.median(times))
    b.close()
