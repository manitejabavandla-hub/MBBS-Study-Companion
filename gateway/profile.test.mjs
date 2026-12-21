import test from "node:test";
import assert from "node:assert/strict";
import {sessions} from "./sessions.mjs";
import {normalizeProfile} from "./profile-codec.mjs";
import {chooseSync,canonical} from "./profile-plan.mjs";
const clean={format:"mbbs-profile-v1",settings:{theme:"dark",readingFont:"hand",textSize:"100",reading:null},annotations:{format:"mbbs-annotations-v1",entries:[]}};
test("profile validation strips unknown fields and rejects malformed settings",()=>{
  const copy=structuredClone(clean);copy.email="private";copy.settings.foo="private";
  assert.deepEqual(normalizeProfile(copy),clean);
  for(const patch of [{theme:"bad"},{readingFont:"bad"},{textSize:"1000"},{reading:{key:"bad"}}])assert.throws(()=>normalizeProfile({...clean,settings:{...clean.settings,...patch}}));
});
test("profile compare-and-set preserves owner isolation, stale conflicts and tombstones",()=>{
  const db=sessions(":memory:");
  try{
    assert.deepEqual(db.profile("a"),{version:0,payload:null});
    assert.equal(db.saveProfile("a",0,clean),1);
    assert.equal(db.saveProfile("a",0,null),null);
    assert.deepEqual(db.profile("b"),{version:0,payload:null});
    assert.equal(db.saveProfile("a",1,null),2);
    assert.equal(db.saveProfile("a",1,clean),null);
    assert.deepEqual(db.profile("a"),{version:2,payload:null});
  }finally{db.close()}
});
test("sync decisions protect both edited copies and do not resurrect deleted cloud data",()=>{
  const remote={version:2,payload:clean};
  assert.equal(chooseSync(null,"local",true,remote,"remote"),"pull");
  assert.equal(chooseSync(null,"local",false,remote,"remote"),"conflict");
  assert.equal(chooseSync({version:1,hash:"base"},"base",false,remote,"remote"),"pull");
  assert.equal(chooseSync({version:1,hash:"base"},"edited",false,remote,"remote"),"conflict");
  assert.equal(chooseSync({version:2,hash:"base"},"edited",false,remote,"base"),"push");
  assert.equal(chooseSync(null,"same",false,remote,"same"),"record");
  assert.equal(chooseSync({version:1,hash:"base"},"base",false,{version:2,payload:null},null),"conflict");
  assert.equal(canonical({b:1,a:2}),canonical({a:2,b:1}));
});
