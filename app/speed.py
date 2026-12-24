import json,time,statistics,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=__import__('os').environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-gpu'])
 for folder in (sys.argv[1:] or ['.synthetic']):
  root=Path(__file__).parent/folder;pack=json.loads((root/'fixture.json').read_text())
  ctx=b.new_context(service_workers='block',viewport={'width':390,'height':844})
  def route(r):
   u=r.request.url.split('?')[0]
   if 'gstatic.com/' in u:
    return r.fulfill(content_type='text/javascript',headers={'Access-Control-Allow-Origin':'*'},body="""export const initializeApp=()=>({}),getAuth=()=>({currentUser:{emailVerified:true,uid:'demo',displayName:'Demo User'}}),onAuthStateChanged=(a,f)=>f(a.currentUser),reload=()=>new Promise(r=>setTimeout(r,120)),getIdToken=async(u,force)=>{if(force)await reload();return 'demo'}""")
   if u.endswith('/reader/open'):
    time.sleep(.12);return r.fulfill(json=pack['catalog'])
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
  ctx.close()
 b.close()
