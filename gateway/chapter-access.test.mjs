import test from "node:test";
import assert from "node:assert/strict";
import {createAccessPolicy,previewChapters} from "./chapter-access.mjs";
export function runAccessChecks(assert,createAccessPolicy,previewChapters){
  const keys=[...previewChapters.surgery,"surgery/1/ch6","surgery/2/thyroid","ent/1/ch1","ent/1/ch6"];
  const preview={...previewChapters,ent:["ent/1/ch1"]};
  const p=createAccessPolicy(keys,preview),now=1800000000000;
  const student={uid:"student",verified:true,activeReader:true};
  const paid={uid:"student",status:"active",validUntil:now+1000,scope:"all"};
  const cases=[];
  const check=(name,fn)=>{fn();cases.push(name)};
  check("exact five Surgery preview chapters",()=>{
    for(const k of previewChapters.surgery)assert.equal(p.decide(k,student,now),"free");
    assert.equal(p.decide("surgery/1/ch6",student,now),"locked");
    assert.equal(p.decide("surgery/2/thyroid",student,now),"locked");
  });
  check("verified active session required even for free chapter",()=>{
    for(const ctx of [{},{...student,verified:false},{...student,activeReader:false},{...student,uid:null}]){
      assert.equal(p.decide("surgery/1/ch1",ctx,now),"sign-in-required");
      assert.equal(p.decide("surgery/1/ch6",ctx,now),"sign-in-required");
    }
  });
  check("active paid entitlement covers future subjects without changing free list",()=>{
    assert.equal(p.decide("surgery/1/ch6",{...student,entitlement:paid},now),"premium");
    assert.equal(p.decide("ent/1/ch6",{...student,entitlement:paid},now),"premium");
    assert.equal(p.decide("ent/1/ch1",student,now),"free");
  });
  check("scope limits paid access",()=>{
    const scoped={...student,entitlement:{...paid,scope:"surgery"}};
    assert.equal(p.decide("surgery/2/thyroid",scoped,now),"premium");
    assert.equal(p.decide("ent/1/ch6",scoped,now),"locked");
  });
  check("expired, cancelled, refunded, wrong-account or malformed grants denied",()=>{
    for(const patch of [{validUntil:now},{validUntil:now-1},{validUntil:"forever"},{status:"pending"},{status:"refunded"},{status:"revoked"},{uid:"other"},{scope:"unknown"}]){
      assert.equal(p.decide("surgery/1/ch6",{...student,entitlement:{...paid,...patch}},now),"locked");
    }
    assert.equal(p.decide("surgery/1/ch6",{...student,entitlement:paid},NaN),"locked");
  });
  check("unknown chapters and newly published unconfigured chapters fail closed",()=>{
    assert.equal(p.decide("surgery/1/unknown",{...student,entitlement:paid},now),"not-found");
    const added=createAccessPolicy([...keys,"ent/1/ch7"],preview);
    assert.equal(added.decide("ent/1/ch7",student,now),"locked");
  });
  check("reordering does not change the preview set",()=>{
    const reordered=createAccessPolicy([...keys].reverse(),preview);
    for(const k of keys)assert.equal(reordered.tier(k),p.tier(k));
  });
  check("invalid preview configuration rejected",()=>{
    assert.throws(()=>createAccessPolicy(keys,{surgery:[...previewChapters.surgery,"surgery/1/ch6"]}));
    assert.throws(()=>createAccessPolicy(keys,{surgery:["ent/1/ch1"]}));
    assert.throws(()=>createAccessPolicy(keys,{surgery:["surgery/1/missing"]}));
    assert.throws(()=>createAccessPolicy([...keys,keys[0]],preview));
    assert.throws(()=>createAccessPolicy(keys,{surgery:["surgery/1/ch1","surgery/1/ch1"]}));
  });
  return cases;
}
test("freemium chapter policy",()=>runAccessChecks(assert,createAccessPolicy,previewChapters));
