const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const scope='https://example.org/app/',handlers={},calls=[];
const release={version:'0123456789abcdef',shell:['index.html','app-123.js'],pages:['pages/current.json']};
const cache={addAll:async requests=>calls.push(...requests.map(r=>r.url)),match:async key=>key,
  keys:async()=>['old','current'].map(k=>new Request(scope+'pages/'+k+'.json')),delete:async req=>calls.push(req.url)};
const ctx={release,URL,Request,self:{registration:{scope},addEventListener:(name,handler)=>handlers[name]=handler,
  clients:{claim:async()=>calls.push('claim')}},caches:{
    keys:async()=>['other-app','mbbs-shell-v9','mbbs-shell-'+release.version,'mbbs-reading-pages-v1'],
    open:async()=>cache,delete:async key=>calls.push(key)
  },fetch:()=>{throw Error('offline')}};
vm.runInNewContext(fs.readFileSync(__dirname+'/sw.js','utf8'),ctx);
test('install caches the canonical root, activation preserves unrelated data and unchanged offline pages',async()=>{
  let p;
  handlers.install({waitUntil:x=>p=x});await p;
  assert.deepEqual(calls,[scope,scope+'app-123.js']);
  handlers.activate({waitUntil:x=>p=x});await p;
  assert.deepEqual(calls.slice(2),['mbbs-shell-v9',scope+'pages/old.json','claim']);
});
test('offline app shell only serves exact local public GET URLs',async()=>{
  function dispatch(path,method='GET'){
    let result;
    handlers.fetch({request:new Request(scope+path,{method}),respondWith:p=>result=p});
    return result;
  }
  assert.equal(await dispatch(''),scope);assert.equal(await dispatch('index.html'),scope);
  assert.equal(await dispatch('app-123.js'),scope+'app-123.js');
  for(const url of ['?secret=x','app-123.js?x','sandbox/','pages/missing.json'])assert.equal(dispatch(url),undefined);
  assert.equal(dispatch('','POST'),undefined);
});
test('offline readiness checks current edition, shell, shared font and not just registration',async()=>{
  const check=async asset=>{
    let result,p;
    handlers.message({data:{checkPaper:[asset]},ports:[{postMessage:value=>result=value}],waitUntil:promise=>p=promise});
    await p;return result;
  };
  assert.equal(await check('pages/old.json'),false);
  assert.equal(await check('pages/current.json'),true);
  const old=cache.match;
  cache.match=async key=>key.endsWith('.js')?undefined:key;
  try{assert.equal(await check('pages/current.json'),false)}finally{cache.match=old}
});
