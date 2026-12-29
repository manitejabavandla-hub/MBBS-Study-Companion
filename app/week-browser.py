"""Synthetic staging only. Run after node build-staging.cjs."""
import json,os
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).parent/'.synthetic'
pack=json.loads((root/'fixture.json').read_text())
cloud={'version':0,'data':{}}
journal={'version':0,'data':{}}
def route(r):
    if r.request.url.endswith('/reader/journal'):return r.fulfill(json=journal)
    if r.request.url.endswith('/reader/save-journal'):
        payload=r.request.post_data_json
        assert payload['version']==journal['version']
        journal.update(version=journal['version']+1,data=payload['data'])
        return r.fulfill(json={'version':journal['version']})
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
        expect(p.locator('#studentNav a[href="#subjects"]')).to_have_attribute('aria-current','page')
        expect(p.locator('#view h1')).to_have_text('Subjects')
        p.reload()
        p.locator('#studentNav').wait_for()
        p.click('#profile')
        expect(p.locator('#account-logout')).to_be_visible()
        p.click('#account-identifier summary')
        expect(p.locator('#account-uid')).to_have_value('demo')
        p.click('#account-open')
        p.locator('#studentNav').wait_for()
        v=p.locator('#view')
        def go(key,selector):
            p.evaluate('key=>location.hash=key',key)
            p.locator(selector).first.wait_for()
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),key
        expect(v.locator('h1')).to_have_text('Subjects')
        p.click('#studentNav a[href="#home"]')
        expect(v).to_contain_text('Your week')
        guide=v.locator('.installGuide')
        guide.locator('summary').click()
        expect(guide).to_contain_text('Open as Web App')
        expect(guide).to_contain_text('Android · Chrome')
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        go('student','.installGuide')
        expect(guide).to_be_visible()
        p.evaluate("Object.defineProperty(navigator,'standalone',{value:true,configurable:true})")
        go('home','.activityWeek')
        expect(guide).to_have_count(0)
        p.evaluate("delete navigator.standalone")
        assert 'Exam practice' not in v.inner_text()
        go('subjects','#view input')
        assert 'Orthopaedics' not in v.inner_text() and v.inner_text().index('Ophthalmology')<v.inner_text().index('Third year')
        go('surgery/1/demo1/LAQ','.rating')
        p.locator('#type').click()
        p.click('#relaxed')
        expect(p.locator('#relaxed')).to_have_attribute('aria-pressed','true')
        p.click('#focusMode')
        expect(p.locator('.toolbar')).to_be_hidden()
        p.click('#exitFocus')
        expect(p.locator('.toolbar')).to_be_visible()
        p.get_by_text('☆ Bookmark',exact=True).first.click()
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
        p.locator('.historyShortcuts').get_by_text('Bookmarked').click()
        expect(v.locator('.grid a')).to_have_count(1)
        expect(v.locator('.grid a')).to_contain_text('Bookmarked')
        go('student','.developerCredit')
        expect(p.get_by_text('Founder dashboard',exact=True)).to_have_count(0)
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
            p.evaluate('''write("ink-v1-demo1-LAQ1",JSON.stringify([{id:crypto.randomUUID(),version:crypto.randomUUID(),body:"Synthetic annotation",style:"yellow",quote:"Demo",start:0,left:"",right:"",lines:[]}]))''')
            for tab in (p,peer):
                tab.get_by_text('Enable automatic sync').click()
                if tab==peer:tab.get_by_text("Keep cloud copy").click()
                expect(tab.get_by_text('Notebook synced',exact=False)).to_be_visible()
            assert 'Synthetic annotation' in peer.evaluate("read('ink-v1-demo1-LAQ1')")
            peer.close()
        go('surgery/1/demo1/LAQ','.rating')
        p.context.set_offline(True)
        expect(p.get_by_text('Reading paused.',exact=False)).to_be_visible()
        expect(p.locator('.question')).to_have_count(0)
        p.context.set_offline(False)
        p.locator('.rating').first.wait_for(timeout=8000)
        assert not errors,errors
        print('PASS',width)
        p.close()
    b.close()

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
    for width in (320,390,820):
        p=b.new_page(viewport={'width':width,'height':844},color_scheme='dark' if width==390 else 'light',service_workers='block')
        p.set_default_timeout(3000)
        def dashboard(r):
            if r.request.url.endswith('/reader/open'):
                return r.fulfill(json=pack['catalog'],headers={'X-Study':'founder','X-Insights':'optional'})
            if r.request.url.endswith('/reader/overview'):
                return r.fulfill(json=dict(active=10,linked=40,profiles=37,weekly=12,finished=84,notebooks=None,reading=dict(daily=6,weekly=10,monthly=18,returning=5,average=12.5,sampledMinutes=225,days=[['2026-12-28',6,18],['2026-12-29',None,None]],chapters=[['Demo',10]],screens=[['small',5]])))
            return route(r)
        p.route('**/*',dashboard)
        p.goto('https://test.invalid/app/#student')
        p.get_by_text('Founder dashboard',exact=True).click()
        expect(p.locator('.founder')).to_contain_text('Online now')
        p.get_by_text('Service health & accounts').click()
        expect(p.locator('.founder a')).to_have_count(3)
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        p.get_by_text('Refresh',exact=True).click()
        expect(p.locator('.founder')).to_contain_text('12.5')
        expect(p.locator('.founderDays')).to_contain_text('Sampled minutes')
        expect(p.locator('.founderDays')).to_contain_text('2026-12-28')
        p.get_by_text('Close dashboard').click()
        expect(p.locator('.founder')).to_be_empty()
        expect(p.get_by_role('button',name='Share reading statistics')).to_have_count(0)
        choice=p.get_by_label('Share reading statistics')
        expect(choice).to_be_hidden()
        p.get_by_text('Privacy settings',exact=True).click()
        expect(choice).not_to_be_checked()
        choice.check()
        expect(choice).to_be_checked()
        p.evaluate("location.hash='surgery/1/demo1/LAQ'")
        p.locator('.question').first.wait_for()
        assert p.evaluate('readingSample()').endswith('|surgery/1/demo1')
        print('Founder PASS',width)
        p.close()
    b.close()

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
    p=b.new_page(service_workers='block')
    p.set_default_timeout(3000)
    def mfa(r):
        if 'gstatic.com/' in r.request.url:
            return r.fulfill(content_type='text/javascript',headers={'Access-Control-Allow-Origin':'*'},body="""
            export const initializeApp=()=>({}),getAuth=()=>({currentUser:null}),onAuthStateChanged=(a,f)=>f(null),
            getIdToken=async()=>'demo',GoogleAuthProvider=class{},signInWithPopup=async()=>{throw {code:'auth/multi-factor-auth-required'}},
            TotpMultiFactorGenerator={FACTOR_ID:'totp',assertionForSignIn:(uid,code)=>code},
            getMultiFactorResolver=a=>({hints:[{factorId:'totp',uid:'demo'}],resolveSignIn:async code=>{
              if(code!=='123456')throw Error();
              a.currentUser={emailVerified:true,uid:'demo'};return {user:a.currentUser}
            }})""")
        return dashboard(r)
    p.route('**/*',mfa)
    p.goto('https://test.invalid/app/#student')
    p.click('#account-google')
    p.click('#account-factor button[value=cancel]')
    p.click('#account-google')
    p.fill('#account-otp','123456')
    p.click('#account-factor button[value=verify]')
    expect(p.get_by_text('Founder dashboard',exact=True)).to_be_visible()
    print('PASS mock authenticator')
    b.close()

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
    p=b.new_page(service_workers='block')
    p.set_default_timeout(4500)
    def locked(r):
        if r.request.url.endswith("/reader/pulse"):return r.fulfill(status=204)
        if 'gstatic.com/' in r.request.url:
            return r.fulfill(content_type='text/javascript',headers={'Access-Control-Allow-Origin':'*'},body="""
            let attempts=0;
            export const initializeApp=()=>({}),getAuth=()=>({currentUser:{emailVerified:true,uid:'demo',providerData:[{providerId:'google.com'}]}}),
            GoogleAuthProvider=class {},reauthenticateWithPopup=async()=>{
              if(location.search!=='?retry'||++attempts===1)throw {code:'auth/popup-closed-by-user'};
            },getIdTokenResult=async()=>({claims:{auth_time:location.search==='?retry'&&attempts<2?1:Math.floor(Date.now()/1000)}}),
            onAuthStateChanged=(a,f)=>f(a.currentUser),getIdToken=async()=>'demo',
            multiFactor=()=>({enrolledFactors:[],getSession:async()=>({}),enroll:async()=>{}}),
            TotpMultiFactorGenerator={assertionForEnrollment:()=>({}),generateSecret:async()=>{
              await new Promise(resolve=>setTimeout(resolve,400));
              if(location.search==='?blocked')throw {code:'auth/operation-not-allowed'};
              return {secretKey:'test-only'}
            }}""")
        if r.request.url.endswith('/reader/open'):return r.fulfill(json=pack['catalog'],headers={'X-Study':'founder-locked'})
        return route(r)
    p.route('**/*',locked)
    p.goto('https://test.invalid/app/#student')
    p.get_by_text('Set up authenticator').click()
    expect(p.locator('.setupDialog')).to_be_visible()
    expect(p.get_by_text('test-only')).to_be_visible()
    p.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
    p.get_by_text('Enable authenticator').click()
    expect(p.get_by_text('Enter all six digits.')).to_be_visible()
    p.get_by_placeholder('Six-digit authenticator code').fill('123456')
    p.get_by_text('Enable authenticator').click()
    expect(p.get_by_text('Enabled. Sign out',exact=False)).to_be_visible()
    expect(p.locator('.founder')).to_have_count(0)
    p.goto('https://test.invalid/app/?blocked#student')
    p.get_by_text('Set up authenticator').click()
    expect(p.locator('.setupSteps')).to_contain_text('auth/operation-not-allowed')
    p.locator('.setupDialog').get_by_text('Close',exact=True).click()
    expect(p.locator('.setupDialog')).to_be_hidden()
    p.goto('https://test.invalid/app/?retry#student')
    p.get_by_text('Set up authenticator').click()
    expect(p.get_by_text('test-only')).to_have_count(0)
    p.get_by_text('Retry Google verification').click()
    expect(p.get_by_text('test-only')).to_be_visible()
    p.locator('.setupDialog').get_by_text('Close',exact=True).click()
    expect(p.get_by_text('test-only')).to_have_count(0)
    expect(p.locator('.founder')).to_have_count(0)
    print('PASS locked founder enrollment, provider rejection and Google cancellation retry')
    b.close()
