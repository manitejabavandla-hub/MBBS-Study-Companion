const test=require('node:test'),assert=require('node:assert/strict');
const config=require('./prepare-production.cjs');
const env={READER_DATABASE_ID:crypto.randomUUID(),REVIEWED_READER_REF:require('./notes-release.json').ref};
test('real reader requires a pinned release and independent database',()=>{
  for(const override of [{READER_DATABASE_ID:''},{REVIEWED_READER_REF:''},{REVIEWED_READER_REF:'other'},
    {NOTES_ROOT:'local'},{STAGING_DATABASE_ID:'other'},{BETA_DATABASE_ID:'other'}])
    assert.throws(()=>config({...env,...override}));
  const c=config(env);
  assert.equal(c.main,'production.mjs');
  assert.equal(c.assets.run_worker_first,true);
  assert.equal(c.d1_databases[0].binding,'READER_DB');
  assert.doesNotMatch(JSON.stringify(c),/beta|staging|UIDS|EMAILS/i);
});
test('private payloads and unknown files never qualify as production static assets',async()=>{
  const {publicAsset}=await import('./public-assets.mjs');
  for(const p of ['/','/app/','/app/index.html','/app/sw.js','/app/notes-0123456789abcdef.ttf',
      '/app/app-0123456789abcdef.css','/app/workspace-0123456789abcdef.js','/app/font-license.txt'])
    assert.equal(publicAsset(p),true,p);
  for(const p of ['/.private/reader.json','/app/pages/sample.json','/theory.html','/app/reader.json',
      '/app/demo.js','/app/notes-0123456789abcdef.js.map','/app/study.sql','/app/.env'])
    assert.equal(publicAsset(p),false,p);
});
test('full release Worker refuses missing controls, static spills and anonymous access',async t=>{
  const fs=require('node:fs'),path=require('node:path');
  const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'production-check-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  for(const name of ['production','public-assets','reader-service','study-service','friends','identity','journal'])
    fs.copyFileSync(path.join(__dirname,name+'.mjs'),path.join(dir,name+'.mjs'));
  fs.mkdirSync(path.join(dir,'.private'));
  fs.writeFileSync(path.join(dir,'.private/reader.json'),JSON.stringify({
    catalog:{ref:env.REVIEWED_READER_REF},pages:{'pages/sample.json':'synthetic'}
  }));
  const handler=(await import(require('node:url').pathToFileURL(path.join(dir,'production.mjs')))).default;
  const origin='https://mbbs-reader.manitejabavandla.workers.dev';
  let hits=0;
  const bindings={READER_ORIGIN:origin,REVIEWED_READER_REF:env.REVIEWED_READER_REF,
    ASSETS:{fetch:async()=>{hits++;return new Response('shell')}},READER_DB:{},LOOKUP_LIMIT:{},STUDENT_LIMIT:{}};
  const get=(p,e=bindings)=>handler.fetch(new Request(origin+p),e);
  assert.equal((await get('/app/',{...bindings,PLANNER_ONLY:'1'})).status,503);
  for(const k of Object.keys(bindings))assert.equal((await get('/app/',{...bindings,[k]:undefined})).status,503);
  for(const k of ['TEST_ONLY','PRIVATE_BETA','STAGING_UID','BETA_DB'])
    assert.equal((await get('/app/',{...bindings,[k]:true})).status,503);
  assert.equal((await get('/app/pages/sample.json')).status,404);
  for(const key of ['open','pages/sample.json','journal','progress']){
    const r=await handler.fetch(new Request(origin+'/reader/'+key,{method:'POST',headers:{origin}}),bindings);
    assert.equal(r.status,401);
    assert.equal(await r.text(),'');
  }
  assert.equal(hits,0);
  assert.equal((await get('/app/')).status,200);
  assert.equal(hits,1);
});
test('planner does not authorize any medical release',()=>{
 const c=config({PLANNER_ONLY:'1',READER_DATABASE_ID:crypto.randomUUID()});
 assert.equal(c.vars.PLANNER_ONLY,'1');
 assert.ok(!('REVIEWED_READER_REF' in c.vars));
});
test('personal review never declares medical content cleared for distribution',()=>{
 const e={PERSONAL_READER:'1',READER_DATABASE_ID:crypto.randomUUID()};
 assert.equal(config(e).vars.PERSONAL_READER,'1');
 assert.ok(!config(e).vars.REVIEWED_READER_REF);
 assert.throws(()=>config({...e,PLANNER_ONLY:'1'}));
 assert.throws(()=>config({...e,REVIEWED_READER_REF:env.REVIEWED_READER_REF}));
});
test('student edition pins both papers without claiming faculty review',()=>{
 const e={STUDENT_EDITION:env.REVIEWED_READER_REF,READER_DATABASE_ID:crypto.randomUUID()};
 assert.equal(config(e).vars.STUDENT_EDITION,e.STUDENT_EDITION);
 assert.ok(!config(e).vars.REVIEWED_READER_REF);
 assert.throws(()=>config({...e,STUDENT_EDITION:'wrong'}));
 assert.throws(()=>config({...e,PLANNER_ONLY:'1'}));
});
