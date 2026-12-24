const test=require('node:test'),assert=require('node:assert/strict');
const {DatabaseSync}=require('node:sqlite');
test('private single-use invitations require consent and hide student identifiers',async t=>{
  const {friends}=await import('./friends.mjs');
  const db=new DatabaseSync(':memory:');t.after(()=>db.close());
  db.exec(require('node:fs').readFileSync(__dirname+'/study.sql','utf8'));
  const d1={batch:qs=>qs.map(q=>q.run()),prepare:q=>({bind:(...args)=>({
    run:()=>({meta:db.prepare(q).run(...args)}),all:()=>({results:db.prepare(q).all(...args).map(row=>({...row}))})
  })})};
  const call=(owner,action,id,alias)=>friends({json:async()=>({action,id,alias})},d1,owner,(s,v)=>v?JSON.parse(v):s);
  const a='test-owner',b='test-peer',c='outsider';
  assert.equal(await call(a,'invite',null,'<tag>'),400);
  const {code}=await call(a,'invite',null,'A');
  assert.equal(await call(a,'join',code,'A'),409);
  assert.ok((await call(b,'join',code,'B')).ok);
  assert.equal(await call(c,'join',code,'C'),409);
  assert.equal(await call(b,'accept',code),409);
  assert.deepEqual((await call(c,'list')).items,[]);
  assert.deepEqual((await call(a,'list')).items,[{id:code,alias:'B',state:'incoming'}]);
  assert.ok((await call(a,'accept',code)).ok);
  assert.deepEqual((await call(b,'list')).items,[{id:code,alias:'A',state:'friend'}]);
  assert.equal(await call(c,'remove',code),409);
  assert.ok((await call(b,'remove',code)).ok);
  const expired=await call(a,'invite',null,'A');
  db.exec('UPDATE friendships SET expires=0');
  assert.equal(await call(b,'join',expired.code,'B'),409);
});
