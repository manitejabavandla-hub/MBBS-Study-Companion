"""Offline demo identities, synthetic data and a simulated browser-slot recovery."""
import functools, http.server, os, threading
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from auth_fixture import install, register, enter

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args):
        pass

root=Path(__file__).resolve().parent/'.synthetic/public'
with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root))) as server:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    base=f'http://127.0.0.1:{server.server_port}/app/'
    with sync_playwright() as pw:
        for engine in (pw.chromium,pw.webkit):
            browser=engine.launch(**({'executable_path':os.environ['CHROMIUM_PATH']} if engine.name=='chromium' else {}))
            ctx=browser.new_context(service_workers='block')
            profiles={'blocked':True}
            install(ctx,base,profiles,synthetic=True)
            page=ctx.new_page()
            page.set_default_timeout(10000)
            page.goto(base+'#surgery/1/demo1/LAQ')
            email,password=register(page)
            expect(page.locator('#account-delete')).to_be_hidden()
            page.click('#account-open')
            expect(page.get_by_text('[reader-slots]',exact=False)).to_be_visible()
            page.once('dialog',lambda dialog:dialog.accept())
            page.click('#account-recover')
            expect(page.locator('#account-email')).to_be_visible()
            assert not profiles['blocked']
            page.fill('#account-email',email)
            page.fill('#account-password',password)
            page.click('#account-submit')
            enter(page)
            expect(page.locator('.question')).to_have_count(2)
            assert page.evaluate("""()=>{const v=document.querySelector('#view'),s=getComputedStyle(v,'::after');return /^MBBS · [0-9A-F]{10}$/.test(v.dataset.stamp)&&s.content.includes(v.dataset.stamp)&&s.pointerEvents==='none'&&document.querySelector('#viewer').dataset.stamp===v.dataset.stamp}""")
            page.emulate_media(media='print')
            assert not page.locator('body').is_visible()
            page.emulate_media(media='screen')
            expect(page.locator('.question').first).to_contain_text('synthetic page')
            page.click('#back')
            page.click('#studentNav a[href="#student"]')
            expect(page.locator(".developerCredit a")).to_have_attribute("href","https://www.instagram.com/manitejaa.b/")
            expect(page.locator('.studyPanel')).to_be_visible()
            page.evaluate("""async()=>{
              const panel=document.querySelector('.studyPanel'),bank=[{id:'demo1-LAQ1',title:'fixture'}];
              const key='ink-v1-demo1-LAQ1';
              write('journal-opt','1');
              const mark={...makeMark('sample',0,6),version:crypto.randomUUID(),body:'local'};
              write(key,JSON.stringify([mark]));
              const cloud=JSON.stringify([{...mark,body:'remote'}]);
              const api={call:async()=>({version:1,data:{[key]:cloud}})};
              await syncJournal(panel,bank,api);
              if(JSON.parse(read(key))[0].body!=='local')throw Error('silent conflict overwrite');
            }""")
            page.get_by_text('Keep cloud copy').click()
            expect(page.get_by_text('Notebook synced',exact=False)).to_be_visible()
            assert page.evaluate("JSON.parse(read('ink-v1-demo1-LAQ1'))[0].body")=='remote'
            page.evaluate("""async()=>{
              const panel=document.querySelector('.studyPanel'),key='ink-v1-demo1-LAQ1';
              const bank=[{id:'demo1-LAQ1',title:'fixture'}],before=read(key);
              const mark=JSON.parse(before)[0];
              const api={call:async()=>({version:2,data:{[key]:JSON.stringify([{...mark,body:'newer'}])}})};
              const put=Storage.prototype.setItem;
              try{
                Storage.prototype.setItem=function(k,v){
                  if(k===readerPrefix+key)throw new DOMException('full','QuotaExceededError');
                  return put.call(this,k,v);
                };
                await syncJournal(panel,bank,api);
              }finally{Storage.prototype.setItem=put}
              if(read(key)!==before)throw Error('quota overwrote original');
              await syncJournal(panel,bank,api);
              if(JSON.parse(read(key))[0].body!=='newer')throw Error('retry failed');
            }""")
            expect(page.get_by_text('Notebook sync incomplete',exact=False)).to_be_visible()
            browser.close()
            print(engine.name,'synthetic staging and reset passed')
    server.shutdown()
