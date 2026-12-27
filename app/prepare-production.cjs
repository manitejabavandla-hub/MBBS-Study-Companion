// Dedicated full reader build. No beta or staging settings.
const fs=require('node:fs'),path=require('node:path');
const {release}=require('./notes-release.cjs');
function config(env){
  const id=env.READER_DATABASE_ID;
  if(!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(id||'')||
     env.BETA_DATABASE_ID||env.STAGING_DATABASE_ID||env.NOTES_ROOT||env.NOTES_REF||env.CF_PAGES_BRANCH)
    throw Error('Dedicated reader D1 and pinned sources required');
  const draft=env.STUDENT_EDITION===release.ref;
  if(draft&&(env.PLANNER_ONLY||env.REVIEWED_READER_REF||env.PERSONAL_READER))throw Error('Conflicting edition');
  const personal=env.PERSONAL_READER==='1';
  if(personal&&(env.PLANNER_ONLY||env.REVIEWED_READER_REF))throw Error('Choose one release mode');
  if(!draft&&!personal&&env.PLANNER_ONLY!=='1'&&env.REVIEWED_READER_REF!==release.ref)throw Error('Review of this release is pending');
  const name='mbbs-reader';
  return {name,main:'production.mjs',compatibility_date:'2026-01-15',workers_dev:true,preview_urls:false,
    observability:{enabled:false},assets:{directory:'./.preview-dist',binding:'ASSETS',run_worker_first:true},
    vars:{READER_ORIGIN:'https://mbbs-reader.manitejabavandla.workers.dev',...(draft?{STUDENT_EDITION:release.ref}:personal?{PERSONAL_READER:'1'}:env.PLANNER_ONLY==='1'?{PLANNER_ONLY:'1'}:{REVIEWED_READER_REF:release.ref})},
    d1_databases:[{binding:'READER_DB',database_name:name,database_id:id}],
    ratelimits:[{name:'LOOKUP_LIMIT',namespace_id:'9126730',simple:{limit:360,period:60}},
      {name:'STUDENT_LIMIT',namespace_id:'9126731',simple:{limit:60,period:60}}]};
}
async function prepare(){
  const file=path.join(__dirname,'.production.private.json');
  fs.rmSync(file,{force:true});
  const cfg=config(process.env);
  const {sources}=require('./content.cjs');
  if(process.env.PLANNER_ONLY==='1'){
    const result=require('./build-preview.cjs').planner();
    if(result.pages.length||result.catalog.chapters.length||result.catalog.ref!=='planner-only-v1')throw Error('Expected empty library');
    const {publicAsset}=await import('./public-assets.mjs');
    for(const name of result.assets.keys())if(!publicAsset('/app/'+name))throw Error('Unexpected public asset');
    fs.writeFileSync(file,JSON.stringify(cfg),{mode:0o600,flag:'wx'});
    return;
  }
  const result=require('./build-preview.cjs')(await sources(undefined,release.ref));
  if(cfg.vars.STUDENT_EDITION&&!result.catalog.pyqs)throw Error('PYQ source key missing');
  if(result.catalog.ref!==release.ref||!result.pages.length||result.pages.some(k=>result.assets.has(k)))
    throw Error('Reader content isolation failed');
  const {publicAsset}=await import("./public-assets.mjs");
  for(const name of result.assets.keys())if(!publicAsset("/app/"+name))throw Error("Unexpected public asset");
  fs.writeFileSync(file,JSON.stringify(cfg),{mode:0o600,flag:'wx'});
}
module.exports=config;
if(require.main===module)prepare().catch(e=>{console.error(e.message);process.exitCode=1});
