import json,time,statistics,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=__import__('os').environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-gpu'])
 for folder in (sys.argv[1:] or ['.synthetic']):
  root=Path(__file__).parent/folder;pack=json.loads((root/'fixture.json').read_text())
  ctx=b.new_context(service_workers='block',viewport={'width':390,'height':844})
  cloud={}
  def route(r):
   u=r.request.url.split('?')[0]
   if 'gstatic.com/' in u:
    return r.fulfill(content_type='text/javascript',headers={'Access-Control-Allow-Origin':'*'},body="""export const signOut=async()=>localStorage.setItem('demo-ended','yes'),initializeApp=()=>({}),getAuth=()=>({currentUser:{emailVerified:true,uid:'demo',displayName:'Demo User'}}),onAuthStateChanged=(a,f)=>f(a.currentUser),reload=()=>new Promise(r=>setTimeout(r,120)),getIdToken=async(u,force)=>{if(force)await reload();return 'demo'}""")
   if u.endswith('/reader/open'):
    time.sleep(.12);return r.fulfill(json=pack['catalog'],headers={'X-Study':'student','X-Friends':'enabled'})
   if '/reader/' in u:
    key=u.split('/')[-1]
    if key=='pulse':return r.fulfill(status=403,headers={'X-Reader-Status':'overlap-ended'})
    if key=='friends':
     return r.fulfill(json={'items':[]} if r.request.post_data_json['action']=='list' else {'code':'test-code'})
    if key.startswith('save-'):
     body=r.request.post_data_json
     cloud[key[5:]]={'version':body['version']+1,'data':body['data']}
     return r.fulfill(json={'version':body['version']+1})
    return r.fulfill(json=cloud.get(key,{'version':0,'data':{}}))
   if '/app/' in u:
    f=root/'public/app'/(u.split('/app/')[1] or 'index.html')
    if f.is_file():return r.fulfill(path=str(f))
   return r.fulfill(status=404)
  ctx.route('**/*',route)
  page=ctx.new_page();page.set_default_timeout(3500)
  page.on('pageerror',lambda e: print(str(e)[:90]))
  times=[]
  for i in range(4):
   page.goto('https://test.invalid/app/')
   page.locator('#account-open').wait_for()
   start=time.perf_counter();page.click('#account-open');page.locator('#studentNav').wait_for()
   times.append(round((time.perf_counter()-start)*1000))
  print(folder,times,statistics.median(times))
  page.click('#studentNav a[href="#student"]')
  page.locator('.studyPanel').wait_for()
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
  if folder=='.synthetic':
   assert page.locator('.studentFace').inner_text()=='D'
   import base64
   data=page.evaluate("document.createElement('canvas').toDataURL()")
   page.locator('.studentIdentity input').set_input_files({'name':'demo.png','mimeType':'image/png','buffer':base64.b64decode(data.split(',')[1])})
   page.locator('.studentFace img').wait_for()
   page.get_by_role('button',name='Remove',exact=True).click()
   assert page.locator('.studentFace').inner_text()=='D'
   print('PASS profile picture and removal')
   page.get_by_text('Friends',exact=True).click()
   page.get_by_label('Your nickname').fill('Demo')
   page.get_by_text('Create invite',exact=True).click()
   page.get_by_text('Share this code privately.',exact=False).wait_for()
   assert page.get_by_label('Invitation code').input_value()=='test-code'
   page.evaluate("""() => {
    write('bookmark-demo1-LAQ1','1');
    write('ink-v1-demo1-LAQ1',JSON.stringify([{...makeMark('sample',0,6),version:crypto.randomUUID(),body:'tablet'}]))
   }""")
   def synced(p):
    p.get_by_text('Notebook synced',exact=False).last.wait_for()
    p.get_by_text('Synced at',exact=False).last.wait_for()
   def enable(p):
    p.get_by_text('Enable automatic sync',exact=True).click()
    synced(p)
   enable(page)
   peer=b.new_context(service_workers='block',viewport={'width':820,'height':1180})
   peer.route('**/*',route)
   phone=peer.new_page();phone.set_default_timeout(4000)
   phone.goto('https://test.invalid/app/')
   phone.click('#account-open')
   phone.click('#studentNav a[href="#student"]')
   enable(phone)
   assert phone.evaluate("read('bookmark-demo1-LAQ1')==='1'&&JSON.parse(read('ink-v1-demo1-LAQ1'))[0].body==='tablet'")
   phone.evaluate("write('bookmark-demo2-LAQ1','1')")
   for p in (phone,page):
    p.reload();p.click('#account-open');synced(p)
   assert page.evaluate("read('bookmark-demo2-LAQ1')==='1'")
   print('PASS invitation UI and two isolated profiles with simulated cloud')
   page.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
   page.wait_for_function("localStorage.getItem('demo-ended')==='yes'")
   page.locator('#account-open').wait_for()
   assert phone.locator('#studentNav').is_visible()
   print('PASS older reader signed out, newer browser unchanged')
   peer.close()
  ctx.close()
 b.close()
