"""Synthetic staging only. Run after node build-staging.cjs."""
import json,os
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).parent/'.synthetic'
pack=json.loads((root/'fixture.json').read_text())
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
    if u.endswith('/reader/open'):return r.fulfill(json=pack['catalog'],headers={'X-Study':'student'})
    if '/reader/pages/' in u:return r.fulfill(body=pack['pages'][u.split('/reader/')[1]],content_type='application/json')
    if '/app/' in u:
        f=root/'public/app'/(u.split('/app/')[1] or 'index.html')
        if f.is_file():return r.fulfill(path=str(f))
    return r.fulfill(status=404)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
    for width in [320,390,820]:
        p=b.new_page(viewport={'width':width,'height':844},service_workers='block',color_scheme='dark' if width==390 else 'light')
        p.route('**/*',route)
        p.set_default_timeout(3500)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto('https://test.invalid/app/')
        p.locator('#studentNav').wait_for()
        p.reload()
        p.locator('#studentNav').wait_for()
        p.click('#profile')
        expect(p.locator('#account-logout')).to_be_visible()
        p.click('#account-open')
        p.locator('#studentNav').wait_for()
        v=p.locator('#view')
        def go(key,selector):
            p.evaluate('key=>location.hash=key',key)
            p.locator(selector).first.wait_for()
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),key
        expect(v).to_contain_text('Your week')
        assert 'Exam practice' not in v.inner_text()
        go('subjects','#view input')
        assert 'Orthopaedics' not in v.inner_text() and v.inner_text().index('Ophthalmology')<v.inner_text().index('Third year')
        go('surgery/1/demo1/LAQ','.rating')
        p.get_by_role('button',name='Mark complete',exact=False).first.click()
        assert not p.evaluate("read('review-demo1-LAQ1')")
        for i,n in enumerate([1,3,7]):
            p.locator('.rating').first.select_option(str(i))
            assert p.evaluate("""()=>{const d=new Date();return +read('review-demo1-LAQ1').split(':')[1]-Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000}""")==n
        go('due','text=Upcoming')
        expect(v).to_contain_text('Easy')
        go('home','.activityWeek')
        expect(v).to_contain_text('1 of 12')
        p.get_by_label('Previous week').click()
        expect(v).to_contain_text('0 completed')
        p.get_by_label('Next week').click()
        expect(v).to_contain_text('1 completed')
        go('notebook','.studyChoices')
        expect(v.locator('.grid a')).to_have_count(1)
        go('student','.developerCredit')
        expect(v).to_contain_text('Maniteja Bavandla')
        assert 'Your week' not in v.inner_text()
        p.get_by_label('Exam date').fill('2027-03-01')
        go('surgery/1/demo1/LAQ','.rating')
        p.locator('.rating').first.select_option('stop')
        assert not p.evaluate("read('review-demo1-LAQ1')")
        go('student','.developerCredit')
        expect(p.get_by_label('Exam date')).to_have_value('2027-03-01')
        p.evaluate("write('review-demo1-LAQ1','3:19000')")
        go("due","text=Due now")
        expect(v).to_contain_text("Mastered · Overdue")
        if width==390:
            go('student','.developerCredit')
            def sync(tab):
                tab.get_by_text('Sync progress now',exact=True).click()
                expect(tab.get_by_text('Synced at',exact=False)).to_be_visible()
            sync(p)
            peer=b.new_page(service_workers='block',viewport={'width':820,'height':1180})
            peer.route('**/*',route)
            peer.goto('https://test.invalid/app/#student')
            peer.locator('#studentNav').wait_for()
            sync(peer)
            assert peer.evaluate("read('day-demo1-LAQ1')")==p.evaluate("read('day-demo1-LAQ1')")
            peer.click('#studentNav a[href="#home"]')
            expect(peer.locator('#view')).to_contain_text('1 completed this week')
            peer.evaluate("location.hash='surgery/1/demo1/LAQ'")
            peer.get_by_role('button',name='Completed',exact=False).first.click()
            peer.evaluate("location.hash='student'")
            sync(peer)
            assert 'day-demo1-LAQ1' not in cloud['data']
            peer.close()
        assert not errors,errors
        print('PASS',width)
        p.close()
    b.close()
