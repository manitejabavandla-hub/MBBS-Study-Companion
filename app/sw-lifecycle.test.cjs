const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
test('retire offline answer caches without intercepting requests or touching other apps',async()=>{
  const handlers={},calls=[],ours=['mbbs-shell-v9','mbbs-shell-0123456789abcdef','mbbs-reading-pages-v1'];
  const ctx={self:{addEventListener:(name,handler)=>handlers[name]=handler,
    clients:{claim:async()=>calls.push('claim')}},caches:{
      keys:async()=>['other-app','mbbs-shell-other','mbbs-reading-pages-v10',...ours],
      delete:async key=>calls.push(key)
    }};
  vm.runInNewContext(fs.readFileSync(__dirname+'/sw.js','utf8'),ctx);
  assert.deepEqual(Object.keys(handlers),['activate']);
  let p;
  handlers.activate({waitUntil:x=>p=x});await p;
  assert.deepEqual(calls,[...ours,'claim']);
});
