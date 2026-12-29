"""Run after a planner-only production build with mocked authentication."""
import json,os
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).parent/'.preview-dist'
pack=json.loads((root.parent/'.private/reader.json').read_text())
cloud={'version':0,'data':{}}
def route(r):
    if r.request.url.endswith('/reader/progress'):return r.fulfill(json=cloud)
    if r.request.url.endswith('/reader/save-progress'):
        data=r.request.post_data_json
        assert data['version']==cloud['version']
        cloud.update(version=cloud['version']+1,data=data['data'])
        return r.fulfill(json={'version':cloud['version']})
    u=r.request.url.split('?')[0]
    if 'gstatic.com/' in u:
        return r.fulfill(content_type='text/javascript',headers={'Access-Control-Allow-Origin':'*'},body="""export const initializeApp=()=>({}),getAuth=()=>({currentUser:{emailVerified:true,uid:'demo',displayName:'Demo User'}}),onAuthStateChanged=(a,f)=>f(a.currentUser),reload=async()=>{},getIdToken=async()=>'demo'""")
    if u.endswith('/reader/open'):return r.fulfill(json=pack['catalog'])
    if '/reader/pages/' in u:return r.fulfill(body=pack['pages'][u.split('/reader/')[1]],content_type='application/json')
    if '/app/' in u:
        f=root/'app'/(u.split('/app/')[1] or 'index.html')
        if f.is_file():return r.fulfill(path=str(f))
    return r.fulfill(status=404)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
    assert not pack['pages'] and not pack['catalog']['chapters']
    for width in (320,390,820):
        p=b.new_page(viewport={'width':width,'height':844},service_workers='block')
        p.route('**/*',route)
        p.set_default_timeout(3500)
        p.on('pageerror',lambda e:print(str(e)[:130]))
        p.goto('https://test.invalid/app/')
        p.locator('#studentNav').wait_for()
        expect(p.locator('#view h1')).to_have_text('Subjects')
        p.click('#studentNav a[href="#home"]')
        p.get_by_label('Topic you studied').fill('Review one')
        p.get_by_text('Log study topic',exact=True).click()
        v=p.locator('#view')
        expect(v).to_contain_text('1 completed this week')
        p.click('#studentNav a[href="#notebook"]')
        p.get_by_label('Revision for Review one').select_option('3')
        p.click('#studentNav a[href="#due"]')
        expect(v).to_contain_text('Review one')
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        p.click('#studentNav a[href="#subjects"]')
        expect(v).to_contain_text('Notes coming soon')
        assert not p.locator('a[href="#surgery"]').count()
        p.click('#studentNav a[href="#student"]')
        expect(v).to_contain_text('Your profile')
        print('PASS',width)
        p.close()
    b.close()
