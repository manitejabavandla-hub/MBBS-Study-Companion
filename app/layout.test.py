"""Optional offline DOM/layout smoke test; requires Python Playwright + Chromium."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).parent
html=(root/'index.html').read_text().replace('<script defer src="sync.js"></script>','').replace('<script defer src="review.js"></script>','').replace('<script defer src="questions-data.js"></script>','').replace('<script defer src="study.js"></script>','').replace('<script defer src="app.js"></script>','').replace('<link rel="stylesheet" href="app.css">','').replace('<link rel="manifest" href="manifest.webmanifest">','').replace('<link rel="apple-touch-icon" href="180.png">','').replace('<link rel="icon" href="icon.svg">','').replace('src="icon.svg"','')
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'))
    for w in [320,390,820,1280]:
        page=browser.new_page(viewport={'width':w,'height':800})
        errors=[]
        page.on('pageerror',lambda error: errors.append(str(error)))
        page.set_content(html)
        page.add_style_tag(content=(root/'app.css').read_text())
        page.evaluate('''() => {const data=new Map();Object.defineProperty(window,'localStorage',{value:{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}});Object.defineProperty(navigator,'onLine',{value:false})}''')
        page.add_script_tag(content=(root/'app.js').read_text())
        page.add_script_tag(content=(root/'study.js').read_text())
        assert page.locator('article').count()==21
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        page.select_option('#paper','2')
        assert page.locator('article').count()==8
        page.fill('#search','appendix')
        assert page.locator('article').count()==1
        page.locator('article a').click()
        page.wait_for_selector('#reader')
        assert page.locator('#page').inner_text().startswith('Chapter unavailable')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert page.evaluate('''[...document.querySelectorAll('.controls button')].every(b=>{const r=b.getBoundingClientRect();return r.width>=44&&r.height>=44&&r.x>=0&&r.right<=innerWidth})''')
        page.click('#bookmark')
        assert page.locator('#bookmark').get_attribute('aria-pressed')=='true'
        page.click('#finish')
        page.locator('#reader header a').first.click()
        page.wait_for_selector('#home')
        assert page.locator('article').count()==1
        page.click('#clear')
        assert page.locator('article').count()==21
        page.click('nav button:nth-child(2)')
        assert page.locator('article').count()==1
        assert not errors, errors
        print(f'Chromium {w}px: filter, reader fallback, bookmarking, completion and layout passed',flush=True)
        page.close()
    browser.close()
