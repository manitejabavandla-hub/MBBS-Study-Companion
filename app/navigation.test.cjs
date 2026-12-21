const test=require('node:test'), assert=require('node:assert/strict');
const fs=require('node:fs'), vm=require('node:vm');
const read=name=>fs.readFileSync(__dirname+'/'+name,'utf8');
function node(){return {children:[],value:'',append(...items){this.children.push(...items)},
  replaceChildren(...items){this.children=items},setAttribute(k,v){this[k]=v},
  removeAttribute(k){delete this[k]},focus(){this.focused=true}}}
function setup(storage={}){
  const ids=Object.fromEntries([...read('index.html').matchAll(/id="(.*?)"/g)].map(m=>[m[1],node()]));
  ids.paper.value='all';
  const buttons=[node(),node(),node()];
  const ctx=vm.createContext({document:{createElement:node,getElementById:k=>ids[k],
    querySelectorAll:()=>buttons,body:{classList:{toggle(){}}}},navigator:{onLine:true},
    location:{hash:''},addEventListener(){},localStorage:{getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v}});
  vm.runInContext(read('app.js'),ctx);
  return {ids,buttons,ctx,storage,render:()=>vm.runInContext('render()',ctx)};
}
test('paper filter, search, saved and completed filters combine and clear',()=>{
  const {ids,buttons}=setup({'mbbs-saved':'["burns.html","paper2/appendix.html"]','mbbs-done':'["paper2/appendix.html"]'});
  const count=n=>assert.equal(ids.results.textContent,n+' of 21 sections shown');
  count(21); assert.equal(ids.clear.hidden,true);
  ids.paper.value='1';ids.paper.onchange();count(13);
  buttons[1].onclick();count(1);
  ids.paper.value='2';ids.paper.onchange();count(1);
  buttons[2].onclick();count(1);
  ids.search.value='thyroid';ids.search.oninput();count(0);
  assert.equal(ids.clear.hidden,false);
  ids.clear.onclick();count(21);
  assert.equal(ids.paper.value,'all');assert.equal(ids.search.value,'');
  assert.equal(buttons[0]['aria-pressed'],true);assert.equal(ids.search.focused,true);
  assert.equal(ids.meter.value,1);
});
test('reader bookmarks update the library and persist without changing completion',()=>{
  const storage={};const {ids,ctx,render,buttons}=setup(storage);
  ctx.location.hash='#read/paper2/appendix.html';render();
  assert.equal(ids.bookmark['aria-pressed'],false);
  ids.bookmark.onclick();assert.equal(ids.bookmark['aria-pressed'],true);
  assert.deepEqual(JSON.parse(storage['mbbs-saved']),['paper2/appendix.html']);
  assert.equal(storage['mbbs-done'],undefined);
  ctx.location.hash='#home';render();buttons[1].onclick();
  assert.equal(ids.results.textContent,'1 of 21 sections shown');
  const fresh=setup(storage);fresh.ctx.location.hash='#read/paper2/appendix.html';fresh.render();
  assert.equal(fresh.ids.bookmark['aria-pressed'],true);
  fresh.ids.bookmark.onclick();assert.deepEqual(JSON.parse(storage['mbbs-saved']),[]);
  fresh.ctx.location.hash='#home';fresh.render();fresh.buttons[1].onclick();
  assert.equal(fresh.ids.results.textContent,'0 of 21 sections shown');
});
test('paper selection survives reader navigation in the current session',()=>{
  const {ids,ctx,render}=setup();ids.paper.value='2';ids.paper.onchange();
  ctx.location.hash='#read/paper2/thyroid.html';render();
  assert.equal(ids.prev.href,'#read/surgery.html');
  ctx.location.hash='#home';render();assert.equal(ids.results.textContent,'8 of 21 sections shown');
});
