// Recovery rehearsal with fictitious rows only. Never opens a live D1 database.
const {test}=require('node:test'),assert=require('node:assert/strict');
const {DatabaseSync,backup}=require('node:sqlite');
const fs=require('node:fs'),path=require('node:path');
test('synthetic backup restores completion dates, reading data and revocation records',async t=>{
  const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'reader-test-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const db=new DatabaseSync(':memory:');
  db.exec(fs.readFileSync(path.join(__dirname,'study.sql'),'utf8'));
  db.exec(`INSERT INTO progress VALUES ('demo',2,'{"complete-v1-q":"1","day-q":"20812"}',1,123);
    INSERT INTO journals VALUES ('demo',3,'{"ink-v1-q":"[]"}');
    INSERT INTO reader_resets VALUES ('revoked',12345);`);
  const file=path.join(dir,'copy.sqlite');
  await backup(db,file);
  const restored=new DatabaseSync(file,{readOnly:true});
  assert.equal(restored.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
  for(const name of ['progress','journals','reader_resets']){
    const sql='SELECT * FROM '+name;
    assert.deepEqual(restored.prepare(sql).all(),db.prepare(sql).all());
  }
  restored.close();db.close();
});
