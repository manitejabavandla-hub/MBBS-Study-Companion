import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {runInNewContext} from "node:vm";
import {spawnSync} from "node:child_process";
import {accountStore,lifetime} from "./store.mjs";
import {serve} from "./service.mjs";
import {firebaseIdentity} from "./identity.mjs";
import {makePilot,pilotRelease} from "./build.mjs";

const origin="https://pilot.invalid";
const now=()=>Math.floor(Date.now()/1000);
const jwt=claims=>"test."+Buffer.from(JSON.stringify(claims)).toString("base64url")+".fixture";
const claims=(uid="a")=>({sub:uid,aud:"mbbs-study-companion",iss:"https://securetoken.google.com/mbbs-study-companion",
  iat:now()-2,auth_time:now()-30,exp:now()+3000,email_verified:true,firebase:{sign_in_provider:"google.com"}});
const transport=(user={})=>async (url,options)=>{
  assert.equal(url,"https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=fixture");
  assert.equal(options.redirect,"error");
  const {idToken}=JSON.parse(options.body);
  const {sub}=JSON.parse(Buffer.from(idToken.split(".")[1],"base64url"));
  return Response.json({users:[{localId:sub,emailVerified:true,validSince:"1",...user}]});
};
function sqlite(t,clock=now){
  const db=new DatabaseSync(":memory:");
  t.after(()=>db.close());
  const storage={
    sql:{exec(statement,...args){const rows=db.prepare(statement).all(...args);return {toArray:()=>rows};}},
    transactionSync(fn){
      db.exec("BEGIN IMMEDIATE");
      try{const value=fn();db.exec("COMMIT");return value;}
      catch(e){db.exec("ROLLBACK");throw e;}
    }
  };
  return {db,perform:accountStore(storage,clock)};
}
function fixture(t){
  const stores=new Map(),tokens={a:jwt(claims()),b:jwt(claims("b")),c:jwt(claims("c"))};
  const env={PILOT_ORIGIN:origin,PILOT_UIDS:"a, b",
    IDENTITY_LIMIT:{limit:async()=>({success:true})},
    ACCOUNTS:{getByName(key){if(!stores.has(key))stores.set(key,sqlite(t));return stores.get(key);}}};
  const bundle={apiKey:"fixture",revision:"a".repeat(64),files:{
    "/":{type:"text/html",body:"Account"},"/app/":{type:"text/html",body:"__READER_SCOPE__"},
    "/app/pages/practice.json":{type:"application/json",body:"practice"}
  }};
  let upstream=transport();
  const call=(path,{method="POST",cookie="",uid="a",scope,body,headers={},...rest}={})=>{
    const request=new Request(origin+path,{method,headers:{
      Origin:origin,Cookie:cookie,Authorization:"Bearer "+tokens[uid],
      ...(scope?{"X-MBBS-Reader-Scope":scope}:{}),
      ...(body?{"Content-Type":"application/json","Content-Length":String(Buffer.byteLength(body))}:{}),...headers
    },body,...rest});
    return serve(request,env,bundle,upstream);
  };
  const open=async(uid="a",old="")=>{
    const r=await call("/session/open",{uid,cookie:old});
    const raw=r.headers.get("Set-Cookie")||"";
    if(raw)assert.match(raw,/^__Host-mbbs-pilot=[a-f0-9]{64}\.[a-f0-9]{64}; Secure; HttpOnly; SameSite=Strict; Path=\/; Max-Age=604800$/);
    const cookie=raw.split(";")[0],scope=cookie.split("=")[1]?.split(".")[0];
    return {uid,status:r.status,cookie,scope};
  };
  return {call,open,stores,env,tokens,upstream(fn){upstream=fn;}};
}
const profile={format:"mbbs-profile-v1",settings:{theme:"dark",readingFont:"standard",textSize:"100",reading:null},
 annotations:{format:"mbbs-annotations-v1",entries:[],freehand:[{uid:"pilot-practice-1",records:[{
  layout:"pages/practice-0123456789abcdef.json|390|400|24|standard|123",
  strokes:[{id:"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",tool:"pen",color:"blue",width:2,points:[1,2,3,4]}]}]}]}};
test("Google lookup must accept the token and match project, user, provider, verification, time and revocation",async()=>{
  const good=claims();
  const verify=(data,upstream=transport())=>firebaseIdentity("Bearer "+jwt(data),"fixture",upstream);
  assert.deepEqual(await verify(good),{uid:"a",authTime:good.auth_time});
  for(const changes of [{aud:"foreign"},{iss:"other"},{email_verified:false},{exp:now()-1},{iat:now()+300},
    {auth_time:now()+300},{firebase:{sign_in_provider:"custom"}},{firebase:{sign_in_provider:"password",tenant:"different"}}])
    assert.equal(await verify({...good,...changes}),null);
  for(const user of [{localId:"b"},{validSince:String(now())},{validSince:null},{disabled:true},{emailVerified:false}])
    assert.equal(await verify(good,transport(user)),null);
  assert.equal(await verify(good,async()=>new Response(null,{status:400})),null);
  await assert.rejects(verify(good,async()=>new Response(null,{status:503})),/unavailable/);
});
test("closed configuration, invite limits, same-origin writes and restricted APIs",async t=>{
  const f=fixture(t);
  assert.equal((await f.open("c")).status,403);
  assert.equal((await f.call("/session/open",{headers:{Origin:"https://other.invalid"}})).status,403);
  for(const path of ["/app/sw.js","/theory.html","/admin/summary","/app/manifest.webmanifest","/app/pages/untested.json","/study.html"])
    assert.equal((await f.call(path,{method:"GET"})).status,404);
  assert.equal((await f.call("/app/",{method:"GET"})).status,303);
  assert.equal((await f.call("/app/pages/practice.json",{method:"GET"})).status,401);
  assert.equal((await f.call("/session/profile",{method:"GET"})).status,401);
  assert.equal(f.stores.size,0);
  const a=await f.open();
  f.env.PILOT_UIDS="b";
  assert.equal((await f.call("/app/",{...a,method:"GET"})).status,401);
  assert.equal((await f.call("/session/pulse",a)).status,403);
  for(const list of ["", "a,*",Array(11).fill("a").join(",")]){
    f.env.PILOT_UIDS=list;
    assert.equal((await f.open()).status,503);
  }
  f.env.PILOT_UIDS="a";f.env.PILOT_ORIGIN="https://wrong.invalid";
  assert.equal((await f.open()).status,503);
  f.env.PILOT_ORIGIN=origin;f.env.IDENTITY_LIMIT.limit=async()=>({success:false});
  assert.equal((await f.open()).status,429);
});
test("two slots, single reader, atomic handoff, scoped sync, legacy guard and tombstone",async t=>{
  const f=fixture(t);
  const all=await Promise.all([f.open(),f.open(),f.open()]);
  assert.deepEqual(all.map(a=>a.status).sort(),[204,403,409]);
  const a=all.find(a=>a.status===204),waiting=all.find(x=>x.status===409);
  assert.equal((await f.call("/session/pulse",waiting)).status,401);
  const write=(who,expected,payload)=>f.call("/session/profile",{...who,body:JSON.stringify({expected,payload})});
  const read=who=>f.call("/session/profile",{...who,method:"GET"});
  assert.equal((await read(waiting)).status,401);
  assert.equal((await f.call("/session/pulse",a)).status,204);
  const page=await f.call("/app/pages/practice.json",{...a,method:"GET"});
  assert.equal(page.status,200);assert.match(page.headers.get("Cache-Control"),/no-store/);
  assert.equal((await read({...a,uid:"b"})).status,403);
  assert.equal((await read({...a,scope:"wrong"})).status,403);
  assert.equal((await write(a,0,{...profile,study:{saved:[],recent:[],reviewed:{},goal:5}})).status,400);
  assert.equal((await write(a,0,profile)).status,200);
  assert.equal((await write(a,0,null)).status,409);
  assert.equal((await f.call("/session/stop",a)).status,204);
  assert.equal((await read(a)).status,401);
  const b=await f.open("a",waiting.cookie);
  assert.equal(b.status,204);assert.notEqual(b.cookie,waiting.cookie);
  assert.deepEqual(await (await read(b)).json(),{version:1,payload:profile});
  const legacy=structuredClone(profile);delete legacy.annotations.freehand;
  assert.equal((await write(b,1,legacy)).status,409);
  assert.equal((await write(b,1,null)).status,200);
  assert.deepEqual(await (await read(b)).json(),{version:2,payload:null});
  const other=await f.open("b");
  assert.deepEqual(await (await read(other)).json(),{version:0,payload:null});
  assert.equal((await f.call("/session/clear",b)).status,204);
  assert.equal((await read(b)).status,401);
  assert.equal((await read(other)).status,200);
  assert.equal((await f.call("/session/logout",other)).status,204);
  assert.equal((await read(other)).status,401);
});
test("upstream errors, invalid writes, quota and failed sync leave previous data intact",async t=>{
  const f=fixture(t),a=await f.open();
  const sync=(body,headers)=>f.call("/session/profile",{...a,body,headers});
  const good=JSON.stringify({expected:0,payload:profile});
  assert.equal((await sync(good)).status,200);
  assert.equal((await sync(good,{"Content-Length":"220001"})).status,413);
  assert.equal((await sync(good,{"Content-Type":"text/plain"})).status,415);
  assert.equal((await sync('{"expected":1,"payload":{"bad":true}}')).status,400);
  assert.equal((await sync('{"expected":1,"payload":null,"uid":"other"}')).status,400);
  f.upstream(transport({disabled:true}));assert.equal((await sync(good)).status,401);
  f.upstream(async()=>{throw Error("never return sensitive upstream details");});
  const error=await sync(good);assert.equal(error.status,503);assert.doesNotMatch(await error.text(),/sensitive/);
  f.upstream(transport());
  for(let i=0;i<11;i++)assert.equal((await sync(good)).status,409);
  assert.equal((await sync(good)).status,429);
  const r=await f.call("/session/profile",{...a,method:"GET"});
  assert.deepEqual(await r.json(),{version:1,payload:profile});
});
test("SQLite lease expiry, old login rejection and browser cleanup",t=>{
  let time=1000000;
  const {perform}=sqlite(t,()=>time);
  const a="a".repeat(64),b="b".repeat(64);
  assert.equal(perform("open",{fresh:a,authTime:time}).status,204);
  assert.equal(perform("pulse",{device:a,authTime:time-1}).status,401);
  assert.equal(perform("clear",{authTime:time-301}).status,401);
  time+=60;
  assert.equal(perform("asset",{device:a}).status,401);
  assert.equal(perform("open",{fresh:b,authTime:time}).status,204);
  time+=lifetime;
  assert.equal(perform("asset",{device:b}).status,401);
});
const buildSHA="abcd1234".repeat(5);
const buildEnv={WORKERS_CI:"1",WORKERS_CI_BRANCH:"dev/firebase-auth",WORKERS_CI_COMMIT_SHA:buildSHA,PILOT_RELEASE_SHA:buildSHA};
test("hosted pilot builds require the exact approved commit on the development branch",()=>{
  assert.equal(pilotRelease({}),null);
  assert.equal(pilotRelease(buildEnv),buildSHA);
  for(const changed of [
    {WORKERS_CI:undefined},{WORKERS_CI_BRANCH:"main"},{WORKERS_CI_BRANCH:"web-app"},
    {PILOT_RELEASE_SHA:undefined},{WORKERS_CI_COMMIT_SHA:undefined},{PILOT_RELEASE_SHA:"a".repeat(40)},
    {PILOT_RELEASE_SHA:"",WORKERS_CI_COMMIT_SHA:""},{PILOT_RELEASE_SHA:"abcd123",WORKERS_CI_COMMIT_SHA:"abcd123"},
    {PILOT_RELEASE_SHA:"x".repeat(40),WORKERS_CI_COMMIT_SHA:"x".repeat(40)}
  ])assert.throws(()=>pilotRelease({...buildEnv,...changed}),/release pin/);
});

test("pinned device test package includes one practice page and no offline, medical or operator routes",
  {skip:!process.env.PILOT_SHELL_ROOT},async()=>{
    const {files,release}=await makePilot(process.env.PILOT_SHELL_ROOT,buildEnv);
    assert.equal(release,buildSHA);
    assert.ok(files["/app/app.js"].body.includes("Build "+buildSHA.slice(0,12)));
    assert.equal(Object.keys(files).length,15);
    assert.equal(Object.keys(files).filter(k=>k.startsWith("/app/pages/")).length,1);
    assert.match(files["/app/app.js"].body,/Device sync test/);
    assert.doesNotMatch(files["/app/app.js"].body,/serviceWorker\.register|caches\.open/);
    const session=files["/app/native-session.js"].body;
    assert.match(session,/pilotRequest/);
    // No early pulse while deferred scripts and the initial home are loading.
    // A pageshow grants one reader-ready event, then a restored tab rechecks.
    const events={},attrs=new Set(),element={dataset:{},removeAttribute:k=>attrs.delete(k),setAttribute:k=>attrs.add(k)};
    let pulses=0,ready=0,tick;
    runInNewContext(session,{
      document:{documentElement:element,querySelector:()=>({content:"a".repeat(64)}),getElementById:()=>({}),
        hidden:false,addEventListener:(name,fn)=>{events[name]=fn}},
      navigator:{onLine:true},AbortSignal,Event,
      addEventListener:(name,fn)=>{events[name]=fn},
      dispatchEvent:e=>{if(e.type==="mbbs-reader-ready")ready++},
      setInterval:fn=>{tick=fn},
      pilotRequest:async()=>{pulses++;return new Response(null,{status:204,headers:{"X-MBBS-Membership-Revision":"a".repeat(64)}})}
    });
    tick();events.visibilitychange();assert.equal(pulses,0);
    events.pageshow();await new Promise(resolve=>setImmediate(resolve));
    assert.equal(pulses,1);assert.equal(ready,1);assert.ok(attrs.has("data-reading"));
    events.pagehide();assert.ok(!attrs.has("data-reading"));
    events.pageshow();await new Promise(resolve=>setImmediate(resolve));
    assert.equal(pulses,2);assert.equal(ready,2);
    assert.match(files["/app/native-sync.js"].body,/pilotRequest/);
    assert.doesNotMatch(files["/"].body,/const seed|theory\.html/);
    for(const {type,body} of Object.values(files))if(type==="text/javascript")
      assert.equal(spawnSync(process.execPath,["--check","--input-type=module"],{input:body}).status,0);
  });
