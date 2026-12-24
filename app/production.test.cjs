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
