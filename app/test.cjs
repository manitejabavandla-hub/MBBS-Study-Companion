const test=require('node:test'), assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const file=name=>fs.readFileSync(__dirname+'/'+name,'utf8');
const ids=Object.fromEntries([...file('index.html').matchAll(/id="(.*?)"/g)].map(m=>[m[1],node()]));
function node(){
 return {children:[],value:'',append(...items){this.children.push(...items)},
 replaceChildren(...items){this.children=items},setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]}};
}
const buttons=[node(),node(),node()];
const storage={'mbbs-saved':'["burns.html","burns.html","invalid"]','mbbs-done':'bad'};
const ctx=vm.createContext({document:{createElement:node,getElementById:k=>ids[k],
 querySelectorAll:()=>buttons,body:{classList:{toggle(){}}}},
 navigator:{onLine:true},location:{hash:''},addEventListener(){},
 localStorage:{getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v}});
const run=s=>vm.runInContext(s,ctx);
run(file('app.js'));
test('all chapter targets exist and navigate in both directions',()=>{
 const list=run('entries');
 assert.equal(new Set(list.map(x=>x[0])).size,21);
 list.forEach(([path,title],i)=>{
  assert.match(file('../'+path),/<h1/);
  ctx.location.hash='#read/'+path;
  run('render()');
  assert.equal(ids.title.textContent,title);
  assert.equal(ids.page.children[0].src.split('#')[0],'../'+path);
  for(const [key,j] of [['prev',i-1],['next',i+1]])
   assert.equal(ids[key].href,list[j]?'#read/'+list[j][0]:undefined);
 });
 ctx.location.hash='#read/../../bad';
 run('render()');
 assert.equal(ids.reader.hidden,true);
 assert.equal(ids.page.children.length,0);
});
test('storage recovery, search, saved filter, completion and offline retry',()=>{
 assert.equal(run('saved.size'),1);
 assert.equal(run('done.size'),0);
 buttons[1].onclick();
 assert.equal(ids.library.children[1].children.length,1);
 buttons[0].onclick();
 ids.search.value='appendix';
 ids.search.oninput();
 const card=ids.library.children[1].children[0];
 card.children[2].onclick();
 assert.ok(JSON.parse(storage['mbbs-saved']).includes('paper2/appendix.html'));
 ctx.location.hash=card.children[1].href;
 ctx.navigator.onLine=false;
 run('render()');
 ctx.navigator.onLine=true;
 ids.page.children[1].onclick();
 assert.equal(ids.page.children[0].src,'../paper2/appendix.html');
 ids.finish.onclick();
 assert.deepEqual(JSON.parse(storage['mbbs-done']),['paper2/appendix.html']);
});
test('manifest dimensions and offline shell allowlist',async()=>{
 for(const size of [180,192,512]){
  const png=fs.readFileSync(__dirname+'/'+size+'.png');
  for(const offset of [16,20]) assert.equal(png.readUInt32BE(offset),size);
  if(size!==180) assert.ok(JSON.parse(file('manifest.webmanifest')).icons.some(i=>i.src===size+'.png'));
 }
 const handlers={},scope='https://example.org/repo/app/';
 const cache={addAll:items=>items.forEach(p=>p==='./questions-data.js'?assert.ok(file('build-preview.cjs').includes('questions-data.js')):file(p==='./'?'index.html':p)),match:req=>req.url};
 vm.runInNewContext(file('sw.js'),{self:{registration:{scope},addEventListener:(k,v)=>handlers[k]=v},
 URL,fetch:()=>Promise.reject(),caches:{open:async()=>cache}});
 let wait;
 handlers.install({waitUntil:p=>wait=p});
 await wait;
 for(const url of [scope,scope+'app.js',scope+'api/private',scope+'?token=x',scope+'../theory.html']){
  let result;
  handlers.fetch({request:{method:'GET',url},respondWith:p=>result=p});
  assert.equal(await result,[scope,scope+'app.js'].includes(url)?url:undefined);
 }
});
