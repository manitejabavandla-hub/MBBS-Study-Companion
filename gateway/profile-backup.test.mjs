import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {chmodSync,linkSync,lstatSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,rmSync,symlinkSync,writeFileSync} from "node:fs";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {fileURLToPath} from "node:url";
import {sessions} from "./sessions.mjs";
import {backupProfiles} from "./profile-backup.mjs";
function fixture(t){
  const dir=mkdtempSync(join(tmpdir(),"mbbs-backup-"));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const source=join(dir,"sessions.sqlite"),target=join(dir,"snapshot.sqlite");
  const db=sessions(source,()=>1800000000);
  chmodSync(source,0o600);
  t.after(()=>db.close());
  return {source,target,dir,db};
}
test("profile backup preserves saved versions and deletion tombstones but never active devices",async t=>{
  const {source,target,db}=fixture(t);
  const a=db.open("",{uid:"synthetic-a",auth_time:1800000000});
  const b=db.open("",{uid:"synthetic-b",auth_time:1800000000});
  const payload={format:"synthetic-test",drawing:[1,2,3]};
  assert.equal(db.saveProfile("synthetic-a",0,payload),1);
  assert.equal(db.saveProfile("synthetic-a",1,{...payload,more:true}),2);
  assert.equal(db.saveProfile("synthetic-b",0,payload),1);
  assert.equal(db.saveProfile("synthetic-b",1,null),2);
  // Source remains open to exercise SQLite's consistent backup mechanism.
  await backupProfiles(source,target);
  assert.equal(lstatSync(target).mode&0o777,0o600);
  assert.equal(lstatSync(target).nlink,1);
  assert.equal(db.active(a.token).uid,"synthetic-a");
  assert.equal(db.active(b.token).uid,"synthetic-b");
  const restored=sessions(target,()=>1800000001);
  try{
    assert.deepEqual(restored.profile("synthetic-a"),{version:2,payload:{...payload,more:true}});
    assert.deepEqual(restored.profile("synthetic-b"),{version:2,payload:null});
    assert.equal(restored.active(a.token),undefined);
    assert.equal(restored.active(b.token),undefined);
    assert.equal(restored.summary().browsers,0);
    assert.equal(restored.saveProfile("synthetic-a",1,payload),null);
    assert.equal(restored.open("",{uid:"synthetic-a",auth_time:1800000001}).status,204);
  }finally{restored.close();}
});
test("backup refuses existing destination, insecure files/directories and symlink targets",async t=>{
  const {source,target,dir}=fixture(t);
  writeFileSync(target,"existing snapshot",{mode:0o600});
  await assert.rejects(backupProfiles(source,target),/already exists/);
  assert.equal(readFileSync(target,"utf8"),"existing snapshot");
  rmSync(target);symlinkSync(source,target);
  await assert.rejects(backupProfiles(source,target),/already exists/);
  rmSync(target);chmodSync(source,0o644);
  await assert.rejects(backupProfiles(source,target),/private|Private/);
  chmodSync(source,0o600);
  const bad=join(dir,"shared");mkdirSync(bad,{mode:0o755});
  await assert.rejects(backupProfiles(source,join(bad,"copy.sqlite")),/Private/);
  const alias=join(dir,"alias.sqlite");linkSync(source,alias);
  await assert.rejects(backupProfiles(source,target),/Private/);rmSync(alias);
  await assert.rejects(backupProfiles(source,source),/already exists/);
  for(const suffix of ["-wal","-shm","-journal"]){
    await assert.rejects(backupProfiles(source,source+suffix),/sidecar/);
    assert.throws(()=>lstatSync(source+suffix),{code:"ENOENT"});
    writeFileSync(target+suffix,"orphan",{mode:0o600});
    await assert.rejects(backupProfiles(source,target),/already exists/);
    assert.equal(readFileSync(target+suffix,"utf8"),"orphan");
    rmSync(target+suffix);
  }
  await assert.rejects(backupProfiles(source,fileURLToPath(new URL("./never-create-backup.sqlite",import.meta.url))));
  assert.ok(!readdirSync(dir).some(x=>x.startsWith(".mbbs-profile-backup-")));
});
test("unknown database schema fails without publishing a partial snapshot",async t=>{
  const {source,target,dir}=fixture(t);
  const unexpected=new DatabaseSync(source);
  unexpected.exec("CREATE TABLE unexpected(value TEXT)");
  unexpected.close();
  await assert.rejects(backupProfiles(source,target),/Unexpected profile database schema/);
  assert.throws(()=>lstatSync(target),{code:"ENOENT"});
  assert.ok(!readdirSync(dir).some(x=>x.startsWith(".mbbs-profile-backup-")));
});

import {encryptedSnapshot} from './encrypted-backup.mjs';
import {randomBytes} from 'node:crypto';
test('encrypted archive restores an isolated profile, rejects wrong secret and never overwrites',async t=>{
  const {source,target,db,dir}=fixture(t);
  const archive=join(dir,'profiles.enc'),secret=Buffer.from(randomBytes(32).toString('hex'));
  const value={note:'synthetic private phrase'};
  db.saveProfile('demo',0,value);
  const device=db.open('',{uid:'demo',auth_time:1800000000});
  await encryptedSnapshot('backup',source,archive,secret);
  assert.ok(!readFileSync(archive).includes(value.note));
  assert.equal(lstatSync(archive).mode&0o077,0);
  await assert.rejects(encryptedSnapshot('restore',archive,target,Buffer.alloc(32,55)));
  const damaged=readFileSync(archive);
  damaged[48]^=1;
  const altered=join(dir,'changed.enc');
  writeFileSync(altered,damaged,{mode:0o600});
  await assert.rejects(encryptedSnapshot('restore',altered,target,secret));
  assert.ok(!readdirSync(dir).includes('snapshot.sqlite'));
  await encryptedSnapshot('restore',archive,target,secret);
  await assert.rejects(encryptedSnapshot('restore',archive,target,secret));
  const restored=sessions(target,()=>1800000001);
  try{
    assert.deepEqual(restored.profile('demo').payload,value);
    assert.equal(restored.active(device.token),undefined);
  }finally{restored.close()}
});
