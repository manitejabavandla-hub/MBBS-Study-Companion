const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
test('mobile booklet fetches only requested parts and remembers a per-book page',async()=>{
  const requests=[],saved=new Map(),nodes=[];
  function el(tag,text){
    const obj={tag,text,dataset:{},style:{},append(){},before(){},after(){},setAttribute(){},remove(){},
      offsetHeight:0,getBoundingClientRect(){return {height:100,top:(Number(this.dataset.page)||0)*112-scroll}}};
    nodes.push(obj);
    return obj;
  }
  let scroll=0,paint;
  const doc={key:'book',keys:['a','b','c'],count:23,chunkSize:10};
  const ctx={el,view:el(),subjectNames:['','test'],catalog:{pyqs:[null,doc]},revision:1,
    Option:class{},document:{createElementNS:()=>el()},readingTop:()=>0,innerHeight:180,
    IntersectionObserver:class{observe(){}unobserve(){}disconnect(){}},
    read:k=>saved.get(k),write:(k,v)=>saved.set(k,v),addEventListener(){},removeEventListener(){},
    requestAnimationFrame:f=>{paint=f;return 1},cancelAnimationFrame(){},scrollBy:(_,dy)=>scroll+=dy,
    readCategory:async k=>{requests.push(k);return {json:async()=>Array(k==='c'?3:10).fill([[],[]])}}};
  const src=fs.readFileSync(__dirname+'/app.js','utf8');
  vm.runInNewContext(src.slice(src.indexOf('async function showPyqs'),src.indexOf('let closePyqs,pendingBooklet'))+';let closePyqs,pendingBooklet;',ctx);
  await ctx.showPyqs(1,1);
  await new Promise(setImmediate);paint();
  assert.deepEqual(requests,['a']);
  const pick=nodes.find(n=>n.tag==='select');
  pick.selectedIndex=22;pick.onchange();pick.onchange();
  await new Promise(setImmediate);paint();
  assert.deepEqual(requests,['a','c']);
  assert.equal(saved.get('booklet-page-book'),'22');
  await ctx.showPyqs(1,1);
  assert.ok(nodes.some(n=>n.text==='Resume page 23'));
});
test('all 14 booklet inventories round trip, including short final parts',()=>{
 const src=fs.readFileSync(__dirname+'/build-preview.cjs','utf8');
 const ids=Array.from({length:14},(_,i)=>'subject'+i),counts=[60,49,54,25,42,50,43,34,39,34,29,35,35,32];
 const docs=Object.fromEntries(ids.map((id,i)=>[id,Array.from({length:counts[i]},(_,n)=>[[],[[id+' '+n,10,10]]])]));
 const ctx={docs,ids,catalog:{},assets:new Map(),extra:{},Buffer,console};
 vm.runInNewContext(src.slice(src.indexOf('    let totalBytes='),src.indexOf('  const version=digest')).trim().slice(0,-1),ctx);
 ctx.catalog.pyqs.forEach((d,i)=>{
   assert.equal(d.count,counts[i]);
   assert.equal(d.keys.length,Math.ceil(d.count/10));
   assert.deepEqual(Array.from(d.keys).flatMap(k=>JSON.parse(ctx.extra[k])),docs[ids[i]]);
 });
});
