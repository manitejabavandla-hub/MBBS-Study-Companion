"""Optional offline DOM/layout smoke test; requires Python Playwright + Chromium."""
import os, re
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).parent
html=re.sub(r'<script defer.*?</script>|<link [^>]+>', '', (root/'index.html').read_text()).replace('src="icon.svg"','')
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'))
    for w in [320,390,820,1280]:
        page=browser.new_page(viewport={'width':w,'height':800})
        errors=[]
        page.on('pageerror',lambda error: errors.append(str(error)))
        page.set_content(html)
        page.add_style_tag(content=(root/'app.css').read_text())
        page.evaluate('''() => {const data=new Map();Object.defineProperty(window,'localStorage',{value:{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}});Object.defineProperty(navigator,'onLine',{value:false})}''')
        for script in ['app.js','study.js','review.js','activity.js','exam.js','sync.js','assistant.js','today.js']:
            page.add_script_tag(content=(root/script).read_text())
        page.click('#continue')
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
