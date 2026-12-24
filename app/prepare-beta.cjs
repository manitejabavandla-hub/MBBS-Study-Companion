// Separate closed beta only. Keep IDs and review approval outside Git.
const fs=require('node:fs'),path=require('node:path');
const {release}=require('./notes-release.cjs');
function config(env){
  const id=env.BETA_DATABASE_ID;
  if(!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(id||'')||
     env.STAGING_DATABASE_ID||env.NOTES_ROOT||env.NOTES_REF||env.CF_PAGES_BRANCH)
    throw Error('Dedicated beta D1 and pinned sources required');
  if(env.REVIEWED_BETA_REF!==release.ref)throw Error('Review of this release is pending');
  const name='mbbs-reader-beta';
  return {name,main:'beta.mjs',compatibility_date:'2026-01-15',workers_dev:true,preview_urls:false,
    observability:{enabled:false},assets:{directory:'./.preview-dist',binding:'ASSETS',run_worker_first:true},
    vars:{READER_ORIGIN:'https://mbbs-reader-beta.manitejabavandla.workers.dev',REVIEWED_BETA_REF:release.ref},
    d1_databases:[{binding:'BETA_DB',database_name:name,database_id:id}],
    ratelimits:[{name:'LOOKUP_LIMIT',namespace_id:'9126720',simple:{limit:360,period:60}},
      {name:'STUDENT_LIMIT',namespace_id:'9126721',simple:{limit:60,period:60}}]};
}
async function prepare(){
  const file=path.join(__dirname,'.beta.private.json');
  fs.rmSync(file,{force:true});
  const cfg=config(process.env);
  const {sources}=require('./content.cjs');
  const result=require('./build-preview.cjs')(await sources(undefined,release.ref));
  if(result.catalog.ref!==release.ref||!result.pages.length||result.pages.some(k=>result.assets.has(k)))
    throw Error('Beta content isolation failed');
  fs.writeFileSync(file,JSON.stringify(cfg),{mode:0o600,flag:'wx'});
}
module.exports=config;
if(require.main===module)prepare().catch(e=>{console.error(e.message);process.exitCode=1});
