import test from "node:test";
import assert from "node:assert/strict";
import {chmodSync,linkSync,mkdirSync,mkdtempSync,rmSync,symlinkSync,writeFileSync} from "node:fs";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {productionConfig,ensureReviewedRelease} from "./production-config.mjs";

function setup(t){
  const root=mkdtempSync(join(tmpdir(),"mbbs-launch-"));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  const source=join(root,"code"),build=join(root,"build"),data=join(root,"data");
  for(const dir of [source,build,data])mkdirSync(dir,{mode:0o700});
  const env={PUBLIC_ORIGIN:"https://reader.example.invalid",NATIVE_READER_ROOT:build,
    SESSION_DB:join(data,"sessions.sqlite"),RELEASE_REVIEW_FILE:join(data,"review.json")};
  writeFileSync(env.RELEASE_REVIEW_FILE,"{}",{mode:0o600});
  return {source,build,data,env};
}
test("live launch requires native reader, dedicated TLS origin, private absolute paths and no emulator",t=>{
  const {source,build,env}=setup(t);
  assert.deepEqual(productionConfig(env,source),{
    origin:env.PUBLIC_ORIGIN,nativeRoot:build,dbPath:env.SESSION_DB,reviewPath:env.RELEASE_REVIEW_FILE});
  for(const patch of [
    {PUBLIC_ORIGIN:"http://reader.example.invalid"},{PUBLIC_ORIGIN:"https://reader.example.invalid/"},
    {PUBLIC_ORIGIN:"https://user:pass@reader.example.invalid"},{PUBLIC_ORIGIN:"https://reader.example.invalid/path"},
    {FIREBASE_AUTH_EMULATOR_HOST:"127.0.0.1:9099"},{NATIVE_READER_ROOT:""},{SESSION_DB:":memory:"},
    {RELEASE_REVIEW_FILE:"review.json"},{RELEASE_REVIEW_FILE:join(source,"missing.json")},
    {SESSION_DB:join(source,"sessions.sqlite")},{SESSION_DB:join(build,"sessions.sqlite")},
    {SESSION_DB:env.SESSION_DB+"-wal"},{SESSION_DB:env.SESSION_DB+"-shm"},{SESSION_DB:env.SESSION_DB+"-journal"},
    {NATIVE_READER_ROOT:source},{NATIVE_READER_ROOT:join(source,"build")},
    {SESSION_DB:env.RELEASE_REVIEW_FILE}
  ])assert.throws(()=>productionConfig({...env,...patch},source));
});
test("live launch refuses shared directories, readable files, symbolic links, hard links and unsafe SQLite sidecars",t=>{
  const {source,build,data,env}=setup(t);
  chmodSync(build,0o755);assert.throws(()=>productionConfig(env,source));chmodSync(build,0o700);
  chmodSync(data,0o750);assert.throws(()=>productionConfig(env,source));chmodSync(data,0o700);
  chmodSync(env.RELEASE_REVIEW_FILE,0o644);assert.throws(()=>productionConfig(env,source));chmodSync(env.RELEASE_REVIEW_FILE,0o600);
  writeFileSync(env.SESSION_DB,"",{mode:0o644});assert.throws(()=>productionConfig(env,source));chmodSync(env.SESSION_DB,0o600);
  const sidecar=env.SESSION_DB+"-wal";
  writeFileSync(sidecar,"",{mode:0o644});assert.throws(()=>productionConfig(env,source));rmSync(sidecar);
  symlinkSync(env.RELEASE_REVIEW_FILE,sidecar);assert.throws(()=>productionConfig(env,source));rmSync(sidecar);
  const alias=join(data,"alias");linkSync(env.SESSION_DB,alias);assert.throws(()=>productionConfig(env,source));rmSync(alias);
  rmSync(env.SESSION_DB);symlinkSync(env.RELEASE_REVIEW_FILE,env.SESSION_DB);assert.throws(()=>productionConfig(env,source));rmSync(env.SESSION_DB);
  assert.doesNotThrow(()=>productionConfig(env,source));
});
test("startup review checks the exact loaded inventory and never discloses private evidence",t=>{
  const {env}=setup(t);
  const c={key:"surgery/1/ch1",fingerprint:"b".repeat(64)};
  const inventory={sourceRef:"a".repeat(40),chapters:[c]};
  const native={releaseInventory:inventory};
  const approved={status:"approved",evidence:"SYNTHETIC-UNIT-TEST",reviewer:"SYNTHETIC-UNIT-TEST"};
  const record={sourceRef:inventory.sourceRef,chapters:[{...c,checks:Object.fromEntries(
    ["answers","illustrations","questionBank","otherAssets","clinicalReview"].map(k=>[k,approved]))}]};
  assert.throws(()=>ensureReviewedRelease(native,env.RELEASE_REVIEW_FILE),/incomplete or stale/);
  writeFileSync(env.RELEASE_REVIEW_FILE,JSON.stringify(record));
  assert.doesNotThrow(()=>ensureReviewedRelease(native,env.RELEASE_REVIEW_FILE));
  for(const releaseInventory of [
    {...inventory,sourceRef:"c".repeat(40)},
    {...inventory,chapters:[{...c,fingerprint:"d".repeat(64)}]},
    {...inventory,chapters:[c,{key:"surgery/1/ch2",fingerprint:"e".repeat(64)}]}
  ])assert.throws(()=>ensureReviewedRelease({releaseInventory},env.RELEASE_REVIEW_FILE),e=>
    /incomplete or stale/.test(e.message)&&!e.message.includes(approved.evidence));
  writeFileSync(env.RELEASE_REVIEW_FILE,"malformed SYNTHETIC-UNIT-TEST");
  assert.throws(()=>ensureReviewedRelease(native,env.RELEASE_REVIEW_FILE),e=>
    /review is invalid/.test(e.message)&&!e.message.includes(approved.evidence));
});
