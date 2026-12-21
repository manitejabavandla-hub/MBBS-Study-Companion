// Run with Playwright and its Chromium and WebKit binaries installed.
const {chromium,webkit}=require('playwright');
const {createServer}=require('node:http');
const {readFileSync}=require('node:fs');
const {resolve,extname,sep}=require('node:path');
const assert=require('node:assert/strict');
const root=resolve(__dirname,'.preview-dist');
const types={'.webp':'image/webp','.js':'text/javascript','.html':'text/html','.css':'text/css','.png':'image/png',
 '.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
const server=createServer((req,res)=>{
  const path=resolve(root,'.'+(req.url==='/app/'?'/app/index.html':req.url));
  const type=types[extname(path)];
  if(!type||!path.startsWith(root+sep)) return res.writeHead(404).end();
  try{
    const bytes=readFileSync(path);
    res.writeHead(200,{'Content-Type':type}).end(bytes);
  }catch{res.writeHead(404).end()}
});
async function check(engine,base){
  const browser=await engine.launch(engine===chromium&&process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
  try{
    for(const width of [320,390,820,1280]){
      const page=await browser.newPage({viewport:{width,height:800}});
      page.setDefaultTimeout(8000);
      const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      const errors=[];
      page.on('pageerror',err=>errors.push(err.message));
      await page.goto(base);
      await page.waitForSelector('#today');
      await page.locator('.feature img').evaluate(img=>img.decode());
      await fit();
      await page.click('#editGoal');
      await page.fill('#goalInput','5');
      await page.click('#settings button[type=submit]');
      await page.getByText('0 of 5 reviews').waitFor();
      await fit();
      await page.click('#dock [href="#subjects"]');
      await page.fill('#subjectSearch','obg');
      await fit();
      await page.click('.subjects a');
      await page.click('#addCard');
      await page.fill('#front','Question');
      await page.fill('#reverse','Example');
      await page.click('#editor .primary');
      await page.click('#session .primary');
      await fit();
      await page.click('.grades button:nth-child(3)');
      await page.click('#dock [href="#haqs"]');
      await page.fill('#findQ','thyroid storm');
      await page.click('#mark3');
      await page.click('#moreFilters');
      await page.selectOption('#qPaper','2');
      await page.selectOption('.mastery','Weak');
      await page.getByText('1 of 203 HAQs').waitFor();
      await fit();
      await page.click('#questionList a');
      await page.frameLocator('#page iframe').locator('details.entry[open] summary').filter({hasText:'Thyroid storm'}).waitFor();
      await page.click('#back');
      await page.click('#dock [href="#tools"]');
      await page.fill('#ask','thyroid storm');
      await page.click('#askForm button');
      await page.waitForSelector('#matches details');
      await fit();
      await page.click('#dock [href="#today"]');
      await page.getByText('1 of 5 reviews').waitFor();
      await page.click('#featuredSubjects a[href="#home"]');
      await page.fill('#search','appendix');
      await page.click('article button:first-of-type');
      await page.click('article a');
      await page.frameLocator('#page iframe').locator('h1').waitFor();
      await fit();
      await page.click('#finish');
      await page.click('#prev');
      await page.waitForSelector('iframe[src*=obstruction]');
      await page.frameLocator('#page iframe').locator('h1').waitFor();
      assert.match(page.url(),/obstruction.html$/);
      await page.click('#reader header a:first-child');
      await page.reload();
      await page.click('nav button:nth-child(2)');
      assert.equal(await page.locator('article').count(),1);
      assert.match(await page.locator('#status').innerText(),/^1 of /);
      await page.waitForFunction(()=>navigator.serviceWorker.controller!==null);
      await page.context().setOffline(true);
      await page.reload();
      await page.waitForSelector('article');
      await page.click('#dock [href="#today"]');
      await page.getByText('1 of 5 reviews').waitFor();
      await fit();
      await page.click('#dock [href="#review"]');
      await page.getByText(/1 scheduled/).waitFor();
      await page.click('#dock [href="#haqs"]');
      await page.waitForSelector('#questionList h3');
      assert.deepEqual(errors,[]);
      await page.close();
      console.log(engine.name(),width,'passed');
    }
  }finally{await browser.close()}
}
server.listen(0,'127.0.0.1',async()=>{
  try{
    for(const engine of [chromium,webkit]){
      try{await check(engine,'http://127.0.0.1:'+server.address().port+'/app/')}
      catch(error){console.error(error.message.split('\n')[0]);process.exitCode=1}
    }
  }finally{server.close()}
});
