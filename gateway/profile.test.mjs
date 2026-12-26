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

const drawing={uid:"question123",records:[{layout:"pages/example-1234567890abcdef.json|390|1000|24|hand|1",
  strokes:[{id:"d631a213-35fb-4ac1-8cc6-2d23a650b3a0",tool:"pen",color:"red",width:9,points:[1,2,3,4]}]}]};
test("optional direct ink is validated and old profiles remain compatible",()=>{
  const profile=structuredClone(clean);
  profile.annotations.freehand=[drawing];
  assert.deepEqual(normalizeProfile(profile),profile);
  const bad=structuredClone(profile);bad.annotations.freehand[0].records[0].strokes[0].color="<script>";
  assert.throws(()=>normalizeProfile(bad));
  bad.annotations.freehand[0].records[0].strokes[0].color="red";
  bad.annotations.freehand[0].records[0].strokes[0].width=999;
  assert.throws(()=>normalizeProfile(bad));
  assert.equal(Object.hasOwn(normalizeProfile(clean).annotations,"freehand"),false);
  const tooLarge=structuredClone(profile);
  tooLarge.annotations.freehand[0].records[0].strokes=Array.from({length:500},(_,i)=>({...drawing.records[0].strokes[0],id:i.toString(16).padStart(8,"0")+"-35fb-4ac1-8cc6-2d23a650b3a0",points:Array(160).fill(12345)}));
  assert.throws(()=>normalizeProfile(tooLarge));
});
test("old client cannot silently erase new drawings; explicit deletion and stale version remain safe",()=>{
  const db=sessions(":memory:");
  try{
    const profile=structuredClone(clean);profile.annotations.freehand=[drawing];
    assert.equal(db.saveProfile("a",0,profile),1);
    assert.equal(db.saveProfile("a",1,clean),null);
    assert.deepEqual(db.profile("a"),{version:1,payload:profile});
    assert.deepEqual(db.profile("b"),{version:0,payload:null});
    const removed=structuredClone(profile);removed.annotations.freehand=[];
    assert.equal(db.saveProfile("a",0,removed),null);
    assert.equal(db.saveProfile("a",1,removed),2);
    assert.equal(db.saveProfile("a",2,null),3);
    assert.deepEqual(db.profile("a"),{version:3,payload:null});
  }finally{db.close()}
});

test("study progress accepts only bounded IDs, real calendar days and goals",async()=>{
  const {mergeStudy}=await import("./profile-plan.mjs");
  const study={saved:["a"],recent:["a"],reviewed:{a:"2024-2-29"},goal:7};
  assert.deepEqual(normalizeProfile({...clean,study}).study,study);
  for(const patch of [{saved:["a","a"]},{saved:["<b>"]},{goal:0},{goal:101},{name:"local"},
    {reviewed:{a:"2023-2-29"}},{reviewed:{a:"2026-13-1"}},{recent:["constructor"]},
    {recent:Array.from({length:21},(_,i)=>String(i))},{reviewed:JSON.parse('{"__proto__":"2024-1-1"}')}]){
    assert.throws(()=>normalizeProfile({...clean,study:{...study,...patch}}));
  }
  const other={saved:["a","b"],recent:["b"],reviewed:{a:"2024-1-1",b:"2024-2-1"},goal:5};
  assert.deepEqual(mergeStudy(study,other),{saved:["a","b"],recent:["a","b"],reviewed:{a:"2024-2-29",b:"2024-2-1"},goal:7});
  assert.deepEqual(mergeStudy(null,other),other);
  const db=sessions(":memory:");
  try{
    assert.equal(db.saveProfile("a",0,{...clean,study}),1);
    assert.equal(db.saveProfile("a",1,clean),null);
    assert.deepEqual(db.profile("a").payload.study,study);
    assert.equal(db.saveProfile("a",1,null),2);
  }finally{db.close()}
});
test("reading route must match its registered subject and paper",()=>{
  const reading={subject:"Otorhinolaryngology",key:"ent/1/ch1/LAQ",paper:1,chapter:"ch1",category:"LAQ",
    id:"L1",uid:"ent-L1",offset:0,ratio:0,height:10};
  const profile=r=>normalizeProfile({...clean,settings:{...clean.settings,reading:r}});
  assert.deepEqual(profile(reading).settings.reading,reading);
  for(const patch of [{key:"surgery/1/ch1/LAQ"},{subject:"Unknown"},{paper:2},{key:"constructor/1/ch1/LAQ"}])
    assert.throws(()=>profile({...reading,...patch}));
});
