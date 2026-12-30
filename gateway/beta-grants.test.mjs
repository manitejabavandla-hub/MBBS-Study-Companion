import test from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {betaGrants} from "./beta-grants.mjs";
import {createAccessPolicy} from "./chapter-access.mjs";

test("private-beta grants are scoped, versioned, bounded, durable and audited",t=>{
  const root=mkdtempSync(join(tmpdir(),"mbbs-beta-"));t.after(()=>rmSync(root,{recursive:true,force:true}));
  const path=join(root,"grants.sqlite");let now=1700000000000,db=betaGrants(path,["surgery","ent"],()=>now);
  const actor="owner",uid="student",scope="surgery",input={actor,uid,scope,days:2,expected:0};
  assert.equal(db.lookup(uid),null);assert.equal(db.read(uid).revision,0);
  for(const patch of [{days:0},{days:91},{days:1.5},{scope:"unknown"},{uid:"a/b"},{actor:""},{expected:-1}])assert.throws(()=>db.grant({...input,...patch}),/Invalid beta change/);
  assert.equal(db.revoke({uid,actor,expected:0}),null);
  const first=db.grant(input);assert.equal(first.revision,1);assert.equal(first.validUntil,now+2*86400000);
  assert.equal(db.grant(input),null);assert.equal(db.lookup("other"),null);
  const policy=createAccessPolicy(["surgery/1/ch1","surgery/1/ch2","surgery/1/ch3","surgery/1/ch4","surgery/1/ch5","surgery/1/ch6","ent/1/ch1"]);
  const decide=key=>policy.decide(key,{uid,verified:true,activeReader:true,entitlement:db.lookup(uid)},now);
  assert.equal(decide("surgery/1/ch6"),"premium");assert.equal(decide("ent/1/ch1"),"locked");
  db.close();db=betaGrants(path,["surgery","ent"],()=>now);t.after(()=>db.close());
  assert.deepEqual(db.read(uid),first);now=first.validUntil;assert.equal(decide("surgery/1/ch6"),"locked");
  const renewed=db.grant({...input,scope:"all",expected:1});assert.equal(renewed.revision,2);assert.equal(decide("ent/1/ch1"),"premium");
  assert.equal(db.revoke({uid,actor,expected:1}),null);
  const revoked=db.revoke({uid,actor,expected:2});assert.equal(revoked.revision,3);assert.equal(decide("surgery/1/ch6"),"locked");assert.equal(decide("surgery/1/ch1"),"free");
  assert.notEqual(db.grant({...input,uid:"other"}),null);assert.equal(db.read(uid).status,"revoked");
  assert.equal(db.revoke({uid,actor,expected:3}),null);
  assert.deepEqual(db.audit(uid).map(e=>[e.revision,e.action,e.actor]),[[1,"grant",actor],[2,"grant",actor],[3,"revoke",actor]]);
});

import {buildServer} from "./http.mjs";
import {sessions} from "./sessions.mjs";
import {readerScope,membershipRevision} from "./native.mjs";

test("beta management is local-only, exact-owner recent-login authorized and revocation affects reader",async t=>{
  const now=Math.floor(Date.now()/1000),origin="http://127.0.0.1:8814",db=sessions(":memory:",()=>now),store=betaGrants(":memory:",["surgery"]);
  const keys=[1,2,3,4,5,6].map(i=>"surgery/1/ch"+i);
  const premium="/app/pages/premium.json",preview="/app/pages/preview.json";
  const native={chapterKeys:keys,chapterForAsset:p=>p===premium?keys[5]:keys[0],has:p=>[premium,preview,"/app/"].includes(p),
    response:(p,uid,snapshot)=>({type:"application/json",body:JSON.stringify(p==="/app/"?snapshot:{answer:"synthetic answer"})})};
  const verifiedTargets=new Set(["student","other"]);
  const testBeta={store,targetExists:async uid=>verifiedTargets.has(uid)};
  const verify=async token=>["owner","old","unverified","student","other"].includes(token)?{uid:["old","unverified"].includes(token)?"owner":token,email_verified:token!=="unverified",auth_time:token==="old"?now-301:now,firebase:{sign_in_provider:"password"}}:null;
  const opts={origin,db,native,adminUid:"owner",verify,stillValid:async()=>true,testBeta};
  assert.throws(()=>buildServer(opts),/local native fixture/);
  assert.throws(()=>buildServer({...opts,local:true,origin:"https://example.invalid"}),/local native fixture/);
  assert.throws(()=>buildServer({...opts,local:true,adminUid:""}),/Invalid beta fixture/);
  assert.throws(()=>buildServer({...opts,local:true,testMembership:{lookup:()=>null}}),/Invalid beta fixture/);
  const server=buildServer({...opts,local:true});await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));t.after(()=>{server.close();db.close();store.close()});
  const base="http://127.0.0.1:"+server.address().port;
  const shellHtml=await (await fetch(base+"/")).text();
  assert.match(shellHtml,/id="native-admin" hidden/);assert.match(shellHtml,/id="native-admin-beta"/);
  const post=(path,headers={})=>fetch(base+path,{method:"POST",headers:{origin,...headers}});
  const owner={authorization:"Bearer owner","X-MBBS-Target-UID":"student"},grantHeaders={"X-MBBS-Beta-Scope":"all","X-MBBS-Beta-Days":"3","X-MBBS-Beta-Revision":"0"};
  const admin=(action,headers={})=>post("/admin/beta/"+action,{...owner,...headers});
  for(const [token,status] of [["",401],["student",403],["old",401],["unverified",401]]){
    assert.equal((await admin("grant",{...grantHeaders,authorization:token?"Bearer "+token:""})).status,status);
  }
  assert.equal((await admin("grant",{...grantHeaders,origin:"https://wrong.invalid"})).status,403);
  assert.equal((await admin("grant",{...grantHeaders,"X-MBBS-Target-UID":"unknown"})).status,404);
  for(const header of [{"X-MBBS-Beta-Days":"91"},{"X-MBBS-Beta-Scope":"unknown"},{"X-MBBS-Beta-Revision":"01"}])assert.equal((await admin("grant",{...grantHeaders,...header})).status,400);
  assert.equal((await (await admin("read")).json()).revision,0);
  const open=async uid=>{const r=await post("/session/open",{authorization:"Bearer "+uid});assert.equal(r.status,204);return {cookie:r.headers.get("set-cookie").split(";")[0],"X-MBBS-Reader-Scope":readerScope(uid)}};
  const reader=await open("student"),other=await open("other");
  const get=(path,headers)=>fetch(base+path,{headers});
  assert.equal((await get(premium,reader)).status,402);
  const pulse=()=>post("/session/pulse",reader),locked=(await pulse()).headers.get("X-MBBS-Membership-Revision");
  const competing=await Promise.all([admin("grant",grantHeaders),admin("grant",grantHeaders)]);
  assert.deepEqual(competing.map(r=>r.status).sort(),[200,409]);
  const granted=(await (await admin("read")).json());assert.equal(granted.revision,1);
  const allowed=(await pulse()).headers.get("X-MBBS-Membership-Revision");assert.notEqual(allowed,locked);
  assert.equal((await get(premium,reader)).status,200);assert.equal((await get(premium,other)).status,402);
  const shell=await (await get("/app/",reader)).json();assert.equal(membershipRevision(shell),allowed);
  assert.equal((await admin("revoke",{"X-MBBS-Beta-Revision":"0"})).status,409);
  verifiedTargets.delete("student");
  assert.equal((await (await admin("read")).json()).revision,1);
  assert.equal((await admin("grant",{...grantHeaders,"X-MBBS-Beta-Revision":"1"})).status,404);
  assert.equal((await admin("revoke",{"X-MBBS-Beta-Revision":"1"})).status,200);
  assert.equal((await get(premium,reader)).status,402);assert.equal((await get(preview,reader)).status,200);
  assert.equal((await pulse()).headers.get("X-MBBS-Membership-Revision"),locked);
  assert.equal(store.audit("student").length,2);assert.equal(store.audit("other").length,0);
  assert.equal((await admin("audit")).status,404); // Never expose the private audit log over HTTP.
});
