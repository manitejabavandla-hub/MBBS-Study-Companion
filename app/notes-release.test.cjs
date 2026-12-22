const test=require('node:test'),assert=require('node:assert/strict');
const {sources,compile}=require('./content.cjs');
const {release,selectSource,verifyRelease}=require('./notes-release.cjs');
test('hosted reader builds only the tested published revision; local fixtures stay available',()=>{
  assert.deepEqual(selectSource({WORKERS_CI_BRANCH:'web-app'}),{local:undefined,ref:release.ref});
  assert.throws(()=>selectSource({WORKERS_CI_BRANCH:'web-app',NOTES_ROOT:'/tmp/untested'}),/local sources/);
  assert.throws(()=>selectSource({CF_PAGES_BRANCH:'web-app',NOTES_REF:'a'.repeat(40)}),/override differs/);
  assert.deepEqual(selectSource({NOTES_ROOT:'/tmp/fixture'}),{local:'/tmp/fixture',ref:undefined});
  assert.equal(selectSource({NOTES_REF:'a'.repeat(40)}).ref,'a'.repeat(40));
});
test('release gate rejects missing index links, unresolved targets, and wrong source/counts',()=>{
  const spec={ref:'a'.repeat(40),papers:{1:{chapters:1,entries:1},2:{chapters:1,entries:1,indexLinks:2,distinctTargets:1}}};
  const input={ref:spec.ref,directory:'<a href="one.html">Chapter</a><a href="one.html#S1">One</a><a href="one.html#S1">Shared</a>'};
  const catalog={ref:spec.ref,chapters:[{paper:1,file:'theory.html',groups:[{count:1,anchors:['A']}]},{paper:2,file:'paper2/one.html',groups:[{count:1,anchors:['S1']}]}]};
  assert.doesNotThrow(()=>verifyRelease(input,catalog,spec));
  assert.throws(()=>verifyRelease({...input,ref:'b'.repeat(40)},catalog,spec),/wrong source/);
  assert.throws(()=>verifyRelease({...input,directory:input.directory.replaceAll('#S1','#S2')},catalog,spec),/unresolved/);
  assert.throws(()=>verifyRelease({...input,directory:input.directory.replace('<a href="one.html#S1">One</a>','')},catalog,spec),/index links/);
  const missing=structuredClone(catalog);missing.chapters.pop();assert.throws(()=>verifyRelease(input,missing,spec),/chapter inventory/);
});
test('exact release includes every Paper II published link and all AETCOM entries',async()=>{
  if(process.env.NOTES_REF!==release.ref)return; // Other historical test snapshots remain usable.
  const input=await sources(process.env.NOTES_ROOT,release.ref),{catalog}=compile(input);
  verifyRelease(input,catalog);
  const aetcom=catalog.chapters.find(c=>c.paper===2&&c.id==='aetcom');
  assert.deepEqual(aetcom.groups.map(g=>[g.type,g.count]),[['SAQ',4],['VSAQ',4]]);
  assert.deepEqual(aetcom.groups.flatMap(g=>g.anchors),['S1','S2','S3','S4','V1','V2','V3','V4']);
});
