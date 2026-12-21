// Run after building. Local fixture server never exposes the checkout or sandbox.
const {chromium,webkit}=require('playwright');
const {createServer}=require('node:http');
const {readFileSync}=require('node:fs');
const {resolve,extname,sep}=require('node:path');
const assert=require('node:assert/strict');
const root=resolve(__dirname,'.preview-dist');
const types={'.ttf':'font/ttf','.js':'text/javascript','.html':'text/html','.css':'text/css',
  '.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.json':'application/json'};
const server=createServer((req,res)=>{
  const path=resolve(root,'.'+(req.url==='/app/'?'/app/index.html':req.url));
  const type=types[extname(path)];
  if(!type||!path.startsWith(root+sep))return res.writeHead(404).end();
  try{const bytes=readFileSync(path);res.writeHead(200,{'Content-Type':type}).end(bytes)}
  catch{res.writeHead(404).end()}
});
async function check(engine,base){
  const browser=await engine.launch(engine===chromium&&process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
  try{
    for(const width of [320,390,820,1280]){
      const page=await browser.newPage({viewport:{width,height:800},hasTouch:width<900});
      page.setDefaultTimeout(7000);
      const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      const errors=[];
      page.on('pageerror',err=>errors.push(err.message));
      page.on('console',m=>{if(m.text().startsWith('Reader '))console.log(engine.name(),width,m.text())});
      await page.goto(base);
      await page.locator('input[type=search]').waitFor();
      await fit();
      await page.fill('input','ENT');
      await page.getByText('Otorhinolaryngology').waitFor();
      await page.fill('input','');
      await page.getByText('General Surgery',{exact:true}).click();
      await page.getByText('Paper I',{exact:true}).click();
      await page.getByRole('button',{name:'Download'}).click();
      await page.getByText('Available offline').waitFor();
      await page.getByText('Shock and haemorrhage').click();
      await fit();
      await page.locator('a[href$="/LAQ"]').click();
      await page.getByText('Septic shock',{exact:true}).first().waitFor();
      assert.equal(await page.locator('.question').count(),2);
      assert.equal(await page.locator('iframe,details').count(),0);
      await page.evaluate(()=>document.fonts.ready);
      assert.ok(await page.evaluate(()=>document.fonts.check('700 24px Notes')));
      await fit();
      await page.click('#pen');
      await page.locator('.question article li').first().click();
      await page.click('#yellow');
      await page.fill('#margin','Browser test note');
      await page.click('#handwriting');
      await fit();
      const pad=await page.locator('#ink').boundingBox();
      await page.mouse.move(pad.x+10,pad.y+10);
      await page.mouse.down();await page.mouse.move(pad.x+45,pad.y+32,{steps:6});await page.mouse.up();
      await page.click('#saveMark');
      await page.click('#stopMarking');
      await page.reload();
      await page.locator('.yellow[data-margin]').click();
      assert.equal(await page.inputValue('#margin'),'Browser test note');
      assert.ok(await page.locator('#undoStroke').isEnabled());
      await page.click('#cancelMark');
      await page.click('#theme');
      await page.click('#type');
      await page.click('#larger');
      await page.click('#plainFont');
      await page.click('#fontDone');
      await fit();
      await page.selectOption('#jump',{index:2});
      const selected=page.locator('.question').nth(1);
      await page.evaluate(()=>scrollBy(0,210));
      const before=(await selected.boundingBox()).y;
      await page.click('#back');
      await page.locator('a[href$="/SAQ"]').click();
      await page.locator('.question').first().waitFor();
      assert.equal(await page.locator('.question').count(),7);
      await fit();
      await page.goBack();
      await page.locator('a[href$="/LAQ"]').click();
      await page.locator('.question').nth(1).waitFor();
      await page.selectOption('#jump',{index:2});
      await page.evaluate(()=>scrollBy(0,210));
      await page.click('#back');
      await page.goto(base);
      await page.locator('.resume').click();
      await selected.waitFor();
      assert.ok(Math.abs((await selected.boundingBox()).y-before)<5);
      await page.evaluate(()=>navigator.serviceWorker.ready);
      await page.context().setOffline(true);
      await page.reload();
      await selected.waitFor();
      await fit();
      assert.deepEqual(errors,[]);
      await page.close();
    }
  }finally{await browser.close()}
}
server.listen(0,'127.0.0.1',async()=>{
  try{
    for(const engine of [chromium,webkit]){
      try{await check(engine,'http://127.0.0.1:'+server.address().port+'/app/')}
      catch(error){console.error(error.message);process.exitCode=1}
    }
  }finally{server.close()}
});
