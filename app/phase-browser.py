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
    if u.endswith('/reader/open'):return r.fulfill(json=pack['catalog'],headers={'X-Study':'student','X-Insights':'optional'})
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
    for width in [320,820]:
        p=b.new_page(viewport={'width':width,'height':844},has_touch=True,service_workers='block')
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.route('**/*',route)
        p.set_default_timeout(4500)
        p.goto('https://test.invalid/app/')
        expect(p.locator('#studentNav a[href="#subjects"]')).to_have_attribute('aria-current','page')
        p.click('#studentNav a[href="#home"]')
        p.locator('a[href="#exam"]').first.click()
        p.get_by_label('Study window').select_option('30')
        expect(p.locator('.examPlan strong').first).to_contain_text('19 questions')
        p.get_by_label('All types').select_option('LAQ')
        p.get_by_label('Study window').select_option('1')
        expect(p.locator('.examPlan strong').first).to_contain_text('marks')
        p.get_by_text('Surgery · 12-year important questions').click()
        for i,total in enumerate([80,110,202,68]):
            p.get_by_label('Booklet priority').select_option(str(i+1))
            expect(p.get_by_text(f'{total} of {total} in this tier')).to_be_visible()
        p.get_by_label('Booklet priority').select_option('1')
        p.get_by_label('Search this tier').fill('hypovolaemic')
        p.locator('details.examPlan .row').first.click()
        p.locator('.pyqSlot[data-page="4"] svg').wait_for()
        expect(p.locator('.pyqSlot[data-page="4"]')).to_be_in_viewport()
        p.evaluate("location.hash='surgery/1/ch1/LAQ'")
        p.locator('.question').first.wait_for()
        p.evaluate("""() => {
          window.touchSim=(node,name,xy)=>{
            const touches=xy.map(([clientX,clientY],identifier)=>new Touch({identifier,target:node,clientX,clientY}));
            node.dispatchEvent(new TouchEvent(name,{bubbles:true,cancelable:true,touches:name==='touchend'?[]:touches,changedTouches:touches}));
          };
          const q=document.querySelector('.question h2');
          touchSim(q,'touchstart',[[210,250]]);
          touchSim(q,'touchend',[[90,250]]);
        }""")
        assert p.evaluate('scrollY>200')
        p.evaluate("scrollTo(0,0)")
        p.locator('#type').click()
        p.get_by_text('Find in these answers',exact=True).click()
        p.locator('#answerFind').fill('shock')
        assert p.locator('#answerHits button').count()==2
        p.locator('#answerHits button').last.click()
        assert p.evaluate('scrollY>200')
        if p.locator('.expand').count():
            p.locator('.expand').first.click()
            p.evaluate("""() => {
                const pan=document.querySelector('#pan');
                touchSim(pan,'touchstart',[[50,100],[100,100]]);
                touchSim(pan,'touchmove',[[50,100],[150,100]]);
            }""")
            expect(p.locator('#zoomValue')).to_have_text('200%')
            p.locator('#closeViewer').click()
            print('PASS pinch')
        p.evaluate("""() => {
            studyApi.call=async (k,v)=>{window.sent=[k,v];return {received:true}}
        }""")
        p.once("dialog",lambda d:d.accept())
        p.get_by_text('Report answer',exact=True).first.click()
        expect(p.get_by_text('Review requested',exact=True)).to_be_visible()
        assert p.evaluate("sent") == ['flag-answer',{'question':p.locator('.question').first.get_attribute('data-uid')}]
        p.evaluate("location.hash='student'")
        p.get_by_text('Your profile',exact=True).wait_for()
        assert not p.locator('.founder').count()
        p.evaluate("""() => {studyApi.founder=true;studyApi.call=async()=>({flags:[{question:sent[1].question,reports:6}],active:7,linked:25,profiles:20,weekly:10,reading:{daily:6,weekly:10,monthly:20,returning:5,chapters:[],screens:[],days:[['2026-12-28',null,null],['2026-12-29',6,41]]}});location.hash='home'}""")
        p.get_by_text('Your week',exact=True).wait_for()
        p.evaluate("location.hash='student'")
        p.get_by_role('button',name='Founder dashboard',exact=True).click()
        expect(p.locator('.founderTrend')).to_contain_text('—')
        expect(p.locator('.founder')).to_contain_text('6 reports')
        assert p.locator('.founder').inner_text().count('50%')==2
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        p.evaluate("""() => {
          window.writes=0;
          studyApi.call=async key=>{
            if(key==='journal')return new Promise(resolve=>window.finishJournal=resolve);
            if(key==='progress')return new Promise(resolve=>window.finishSync=resolve);
            if(key.startsWith('save-'))writes++;
            return {data:{},version:0}
          }
        }""")
        p.get_by_text('Enable automatic sync',exact=True).click()
        p.get_by_text('Pause automatic sync',exact=True).click()
        p.evaluate("finishSync({data:{},version:0});finishJournal({data:{},version:0})")
        expect(p.get_by_text('Sync stopped.',exact=True)).to_be_visible()
        assert p.evaluate('writes')==0
        p.evaluate("window.dispatchEvent(new Event('pagehide'))")
        expect(p.locator('.founder')).to_be_hidden()
        assert not p.locator('.founder').text_content()
        assert not errors,errors
        print('PASS exam, tiers, reader search, synthetic founder and privacy',width)
        p.close()
    # Two independent browser storage contexts, one synthetic account backend.
    cloud={'version':0,'data':{}}
    def sync_route(r):
        if r.request.url.endswith('/reader/progress'):
            return r.fulfill(json=cloud)
        if r.request.url.endswith('/reader/save-progress'):
            body=r.request.post_data_json
            assert body['version']==cloud['version']
            cloud.update(version=cloud['version']+1,data=body['data'])
            return r.fulfill(json={'version':cloud['version']})
        return route(r)
    for device in (1,2):
        p=b.new_page(service_workers='block')
        p.set_default_timeout(5000)
        p.route('**/*',sync_route)
        p.goto('https://test.invalid/app/#surgery/1/ch1/LAQ')
        mark=p.locator('.completion button').first
        expect(mark).to_have_text('Mark complete')
        if device==1:mark.click()
        p.evaluate("location.hash='student'")
        p.get_by_text('Sync progress now',exact=True).click()
        expect(p.get_by_text('Synced at',exact=False)).to_be_visible()
        p.evaluate("location.hash='surgery/1/ch1/LAQ'")
        expect(mark).to_have_text('✓ Completed')
        p.close()
    print('PASS two-context manual completion sync with mocked storage')
