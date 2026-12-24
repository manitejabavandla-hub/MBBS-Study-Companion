const test=require('node:test'),assert=require('node:assert/strict');
const config=require('./prepare-beta.cjs');
const env={BETA_DATABASE_ID:crypto.randomUUID(),REVIEWED_BETA_REF:require('./notes-release.json').ref};
test('closed beta requires matching review and dedicated input',()=>{
 for(const override of [{BETA_DATABASE_ID:''},{REVIEWED_BETA_REF:undefined},{REVIEWED_BETA_REF:'old'},
   {STAGING_DATABASE_ID:crypto.randomUUID()},{NOTES_ROOT:'.'},{NOTES_REF:'main'},{CF_PAGES_BRANCH:'web-app'}])
   assert.throws(()=>config({...env,...override}));
});
test('beta build never writes enrollment secrets or shares staging bindings',()=>{
 const c=config({...env,BETA_UIDS:'private-user'});
 assert.equal(c.name,'mbbs-reader-beta');
 assert.equal(c.d1_databases[0].binding,'BETA_DB');
 assert.equal(c.assets.directory,'./.preview-dist');
 assert.equal(c.assets.run_worker_first,true);
 assert.equal(c.preview_urls,false);
 assert.doesNotMatch(JSON.stringify(c),/private-user|staging/);
});
