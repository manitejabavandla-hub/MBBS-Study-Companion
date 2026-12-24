"""Browser regression: direct ink on the compiled reader; no remote accounts."""
from auth_fixture import install,register,enter,PACK
import functools
import http.server
import os
from pathlib import Path
import threading
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parent / '.preview-dist'

class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

def check(engine, base):
    launch = {'executable_path': os.environ['CHROMIUM_PATH']} if engine.name == 'chromium' and os.environ.get('CHROMIUM_PATH') else {}
    browser = engine.launch(**launch)
    try:
        ctx = browser.new_context(service_workers='block' if engine.name=='webkit' else 'allow',viewport={'width': 820, 'height': 1024}, has_touch=True)
        install(ctx,base)
        page = ctx.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(base + '#surgery/1/ch1/LAQ')
        register(page)
        enter(page)
        q = page.locator('.question').first
        expect(q).to_be_visible()
        original = q.text_content()
        page.locator('#draw').click()
        expect(page.locator('#drawBar')).to_be_visible()
        layer = q.locator('.pageInk')
        expect(layer).to_be_visible()
        page.wait_for_timeout(150)
        box = layer.bounding_box()
        x, y = box['x']+50, box['y']+70
        def line(x, y, dx=100, dy=15):
            page.mouse.move(x,y)
            page.mouse.down()
            page.mouse.move(x+dx,y+dy,steps=12)
            page.mouse.up()
        def count(n):
            expect(layer.locator('path')).to_have_count(n)
        def saved():
            return page.evaluate("JSON.parse(localStorage.getItem(readerPrefix+'page-ink-v1-'+document.querySelector('.question').dataset.uid)||'[]')")
        page.locator('#drawPen').click()
        expect(page.locator('#drawSettings')).to_be_visible()
        page.locator('[data-ink-color="red"]').click()
        page.locator('#straightInk').check()
        page.locator('#inkOpacity').fill('76')
        expect(page.locator('#opacityValue')).to_have_text('76%')
        page.locator('#drawWidth').fill('2')
        expect(page.locator('#drawSizeValue')).to_have_text('2 px')
        expect(page.locator('#drawSample')).to_have_attribute('stroke-width','2')
        page.locator('#drawWidth').press('End')
        expect(page.locator('#drawSample')).to_have_attribute('stroke-width','12')
        page.locator('#drawWidth').fill('2')
        page.locator('#drawSettingsDone').click()
        line(x,y)
        count(1)
        assert len(saved()[0]['strokes'][0]['points'])==4
        assert saved()[0]['strokes'][0]['opacity']==76
        expect(layer.locator('path').first).to_have_attribute('opacity','0.76')
        assert saved()[0]['strokes'][0]['tool']=='pen'
        assert saved()[0]['strokes'][0]['color']=='red'
        assert saved()[0]['strokes'][0]['width']==2
        assert q.text_content()==original
        page.locator('#drawHighlight').click()
        expect(page.locator('#drawSettings')).to_be_visible()
        page.locator('#straightInk').uncheck()
        expect(page.locator('#drawWidth')).to_have_attribute('max','40')
        expect(page.locator('#drawSample')).to_have_attribute('stroke-width','24')
        page.locator('#drawSettingsDone').click()
        line(x,y+55)
        count(2)
        assert saved()[0]['strokes'][1]['tool']=='highlight'
        assert saved()[0]['strokes'][1]['color']=='gold'
        assert saved()[0]['strokes'][1]['width']==24
        assert layer.locator('path').nth(1).get_attribute('opacity')=='0.32'
        page.locator('#drawErase').click()
        expect(page.locator('#drawWidth')).to_have_attribute('max','52')
        page.locator('#drawWidth').fill('4')
        expect(page.locator('#drawPoint')).to_have_attribute('r','2')
        page.locator('#drawSettingsDone').click()
        line(x+35,y+20,10,0)
        count(2)  # small eraser misses at this distance
        page.locator('#drawErase').click()
        page.locator('#drawWidth').fill('42')
        expect(page.locator('#drawPoint')).to_have_attribute('r','21')
        page.locator('#drawSettingsDone').click()
        line(x+35,y+20,10,0)
        count(1)
        page.locator('#drawUndo').click()
        count(2)
        page.locator('#drawRedo').click()
        count(1)
        page.locator('#drawUndo').click()
        count(2)
        # Real browser touch input (a tap creates a dot). Pen input is simulated
        # by Chromium's DevTools when supported; not a physical Apple Pencil.
        page.locator('#drawPen').click()
        page.locator('#drawSettingsDone').click()
        page.touchscreen.tap(x+140,y+95)
        count(3)
        page.locator('#drawInput').select_option('pen')
        expect(page.locator('#drawStatus')).to_contain_text('touch and palm ignored')
        page.touchscreen.tap(x+155,y+95)
        line(x+160,y+95,20,3)
        count(3)
        if engine.name=='chromium':
            cdp=ctx.new_cdp_session(page)
            for typ, px, py, buttons in [('mousePressed',x+170,y+110,1),('mouseMoved',x+210,y+120,1),('mouseReleased',x+210,y+120,0)]:
                cdp.send('Input.dispatchMouseEvent',{'type':typ,'x':px,'y':py,'button':'left' if typ!='mouseMoved' else 'none','buttons':buttons,'pointerType':'pen','clickCount':1})
            count(4)
            page.locator('#drawUndo').click()
            count(3)
        page.locator('#drawInput').select_option('touch')
        page.touchscreen.tap(x+155,y+95)
        count(4)
        page.locator('#drawUndo').click()
        count(3)
        page.locator('#drawInput').select_option('all')
        # Scroll mode leaves drawings visible and does not add ink.
        page.locator('#drawScroll').click()
        assert layer.evaluate("(e)=>getComputedStyle(e).pointerEvents")=='none'
        before=saved()
        page.mouse.wheel(0,200)
        page.wait_for_timeout(200)
        assert saved()==before
        page.locator('#drawDone').click()
        expect(page.locator('#drawBar')).to_be_hidden()
        # Reload, rotate / resize, then return to the original geometry.
        page.reload()
        enter(page)
        expect(q.locator('.pageInk path')).to_have_count(3)
        page.set_viewport_size({'width':390,'height':844})
        expect(q.locator('.pageInk path')).to_have_count(0)
        expect(page.locator('#draw')).to_have_attribute('data-hidden-ink','true')
        page.set_viewport_size({'width':820,'height':1024})
        expect(q.locator('.pageInk path')).to_have_count(3)
        assert saved()==before
        # Full backup is portable, merges without deleting existing marks.
        backup=page.evaluate("backupData()")
        assert len(backup['freehand'])==1 and backup['freehand'][0]['records']==before
        assert page.evaluate("(data)=>restorePlan(data).added", backup)==0
        page.evaluate("localStorage.removeItem(readerPrefix+'page-ink-v1-'+document.querySelector('.question').dataset.uid)")
        assert page.evaluate("(data)=>applyRestore(restorePlan(data))", backup)==3
        page.reload()
        enter(page)
        expect(q.locator('.pageInk path')).to_have_count(3)
        assert q.text_content()==original
        # Interrupted strokes do not become permanent; quota failure never
        # destroys previous drawings or claims the new stroke was saved.
        page.locator('#draw').click()
        page.evaluate("scrollTo(0,0)")
        page.wait_for_timeout(200)
        box=layer.bounding_box()
        x,y=box['x']+50,box['y']+70
        page.evaluate("window.addEventListener('pointerdown',e=>window.lastInkPointer=e.pointerId,{once:true,capture:true})")
        page.mouse.move(x,y)
        page.mouse.down()
        page.mouse.move(x+25,y+25,steps=4)
        page.evaluate("document.querySelector('.pageInk').dispatchEvent(new PointerEvent('pointercancel',{bubbles:true,pointerId:window.lastInkPointer}))")
        page.mouse.up()
        count(3)
        assert saved()==before
        page.evaluate("()=>{window.realSetItem=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(typeof k==='string'&&k.startsWith(readerPrefix+'page-ink-v1-'))throw new DOMException('test','QuotaExceededError');return window.realSetItem.call(this,k,v)}}")
        line(x,y+105)
        count(3)
        expect(page.locator('#drawStatus')).to_contain_text('Ink not saved')
        assert saved()==before
        page.evaluate("()=>{Storage.prototype.setItem=window.realSetItem}")
        page.locator('#drawDone').click()
        # Reading / text annotation still works with page ink above the answer.
        page.locator('#pen').click()
        p=q.locator('p,li').first
        p.scroll_into_view_if_needed()
        p.click()
        expect(page.locator('#noteSheet')).to_be_visible()
        page.locator('#cancelMark').click()
        page.locator('#stopMarking').click()
        # A 320px phone still fits the toolbar; navigation resets drawing mode.
        page.set_viewport_size({'width':320,'height':740})
        page.locator('#draw').click()
        page.locator('#drawErase').click()
        expect(page.locator('#drawSettings')).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert page.locator('#drawDone').bounding_box()['x']>=0
        assert abs(page.locator('#drawDone').bounding_box()['y']-page.locator('#drawPen').bounding_box()['y'])<2
        page.locator('#back').click()
        expect(page.locator('#drawBar')).to_be_hidden()
        expect(page.locator('#draw')).to_be_hidden()
        assert not errors, errors
        print(f'{engine.name}: direct pen, highlighter, eraser, undo, stylus-only filter, size preview, touch, reload, reflow guard, backup, cancellation, quota, text marking, navigation and 320px tools PASS', flush=True)
    finally:
        browser.close()

if __name__ == '__main__':
    with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(ROOT))) as server:
        thread=threading.Thread(target=server.serve_forever,daemon=True)
        thread.start()
        try:
            with sync_playwright() as p:
                for engine in (p.chromium,p.webkit):
                    check(engine,f'http://127.0.0.1:{server.server_port}/app/')
        finally:
            server.shutdown()
