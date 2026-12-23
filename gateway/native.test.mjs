import test from "node:test";
import assert from "node:assert/strict";
import {buildServer} from "./http.mjs";
import {sessions} from "./sessions.mjs";
import {readerScope,membershipRevision,validateCatalog,onlineController,scopedAnnotations,onlineIndex,loadNative} from "./native.mjs";
import {readFileSync,readdirSync} from "node:fs";
import {createHash} from "node:crypto";
import {join} from "node:path";
import {notes} from "./pages.mjs";

test("native gate: no anonymous pages, cross-profile scope or legacy routes",async t=>{
  const now=Math.floor(Date.now()/1000),db=sessions(":memory:",()=>now);
  const origin="https://reader.example.invalid";
  const native={has:p=>["/app/","/app/pages/test.json"].includes(p),response:(p,uid)=>({type:"text/plain",body:"fixture "+uid})};
  const server=buildServer({origin,db,native,verify:async token=>({uid:token,email_verified:true,auth_time:now,firebase:{sign_in_provider:"password"}}),stillValid:async()=>true});
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  t.after(()=>{server.close();db.close()});
  const req=(path,cookie="",options={})=>fetch("http://127.0.0.1:"+server.address().port+path,{redirect:"manual",...options,headers:{cookie,...options.headers}});
  const post=(path,cookie,headers={})=>req(path,cookie,{method:"POST",headers:{origin,...headers}});
  const open=async(uid,cookie="")=>{const r=await post("/session/open",cookie,{authorization:"Bearer "+uid});return {status:r.status,cookie:(r.headers.get("set-cookie")||"").split(";")[0]}};
  assert.equal(notes.size,0,"Native gateway must not load legacy answers");
  assert.equal((await req("/app/")).status,303);
  assert.equal((await req("/app/pages/test.json")).status,401);
  assert.equal((await req("/app/sw.js")).status,404);
  assert.match(await (await req("/")).text(),/data-reader="\/app\/"/);
  const a=await open("first"),b=await open("first"),c=await open("first");
  assert.deepEqual([a.status,b.status,c.status],[204,409,403]);
  assert.equal((await req("/app/",b.cookie)).status,303);
  assert.equal((await req("/theory.html",a.cookie)).status,404);
  assert.equal((await req("/app/pages/test.json",a.cookie)).status,403);
  const headers={"X-MBBS-Reader-Scope":readerScope("first")};
  const note=await req("/app/pages/test.json",a.cookie,{headers});
  assert.equal(note.status,200);assert.match(note.headers.get("cache-control"),/no-store/);
  assert.equal((await post("/session/pulse",a.cookie,headers)).status,204);
  assert.equal((await req("/session/profile")).status,401);
  const data={format:"mbbs-profile-v1",settings:{theme:"dark",readingFont:null,textSize:null,reading:null},annotations:{format:"mbbs-annotations-v1",entries:[]}};
  const update=expected=>req("/session/profile",a.cookie,{method:"POST",headers:{origin,...headers,"Content-Type":"application/json"},body:JSON.stringify({expected,payload:data})});
  assert.equal((await update(0)).status,200);
  assert.equal((await update(0)).status,409);
  assert.deepEqual(await (await req("/session/profile",a.cookie,{headers})).json(),{version:1,payload:data});
  const other=await open("other",a.cookie);
  assert.equal(other.status,204);
  assert.equal((await post("/session/pulse",other.cookie,headers)).status,403);
  assert.equal((await req("/session/profile",other.cookie,{headers})).status,403);
  assert.deepEqual(await (await req("/session/profile",other.cookie,{headers:{"X-MBBS-Reader-Scope":readerScope("other")}})).json(),{version:0,payload:null});
  assert.equal((await req("/app/pages/test.json",other.cookie,{headers})).status,403);
  assert.equal((await post("/session/stop",other.cookie,headers)).status,403);
  assert.equal((await post("/session/pulse",other.cookie,{"X-MBBS-Reader-Scope":readerScope("other")})).status,204);
});
test("native source transform preserves code and rejects changed template",()=>{
  assert.throws(()=>onlineController(""));
  assert.throws(()=>scopedAnnotations(""));
  assert.throws(()=>onlineIndex("","offline.js"));
  assert.notEqual(readerScope("first"),readerScope("second"));
  if(!process.env.NATIVE_READER_ROOT)return;
  const native=loadNative(process.env.NATIVE_READER_ROOT);
  const html=native.response("/app/","first").body;
  // Check the review inventory against independent full SHA-256 digests of
  // the exact category response bytes of the pinned build.
  const root=process.env.NATIVE_READER_ROOT;
  const catalogName=readdirSync(root).find(name=>/^catalog-[a-f0-9]{16}\.js$/.test(name));
  const catalog=JSON.parse(readFileSync(join(root,catalogName),"utf8").slice("globalThis.notesCatalog=".length,-1));
  const hash=value=>createHash("sha256").update(value).digest("hex");
  assert.deepEqual(native.releaseInventory,{sourceRef:catalog.ref,chapters:catalog.chapters.map(c=>({
    key:"surgery/"+c.paper+"/"+c.id,
    fingerprint:hash(JSON.stringify([c.title,c.number,c.groups.map(g=>[
      g.type,hash(native.response("/app/"+g.asset,"first").body)])]))
  }))});
  assert.ok(Object.isFrozen(native.releaseInventory)&&Object.isFrozen(native.releaseInventory.chapters));
  assert.ok(html.includes(readerScope("first")));
  assert.ok(html.includes('name="membership-revision" content="'+membershipRevision(null)+'"'));
  assert.ok(!html.includes('rel="manifest"')&&!html.includes("offline-"));
  assert.equal(native.has("/app/sw.js"),false);
  assert.match(native.response("/app/font-license.txt","first").body.toString(),/SIL OPEN FONT LICENSE/);
  assert.match(native.response("/app/software-license.txt","first").body.toString(),/MIT License/);
  assert.equal(native.has("/app/../theory.html"),false);
});

test("owner administration is server-authorized, aggregate only and account-scoped",async t=>{
  const now=Math.floor(Date.now()/1000),db=sessions(":memory:",()=>now);
  const origin="https://reader.example.invalid",native={has:()=>false,response:()=>null};
  const server=buildServer({origin,db,native,adminUid:"owner",
    verify:async token=>({uid:["old","noRole","noMFA","tenant"].includes(token)?"owner":token,
      mbbsAdmin:token!=="noRole",email_verified:token!=="unverified",auth_time:token==="old"?now-400:now,
      firebase:{sign_in_provider:"password",sign_in_second_factor:token==="noMFA"?undefined:"totp",tenant:token==="tenant"?"other":undefined}}),stillValid:async()=>true});
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  t.after(()=>{server.close();db.close()});
  const base="http://127.0.0.1:"+server.address().port;
  const post=(path,token,target,from=origin)=>fetch(base+path,{method:"POST",headers:{origin:from,...(token?{authorization:"Bearer "+token}:{}),...(target?{"X-MBBS-Target-UID":target}:{})}});
  const a=db.open("",{uid:"a",auth_time:now}),b=db.open("",{uid:"b",auth_time:now});
  db.saveProfile("a",0,{private:"not returned"});
  for(const denied of ["noRole","noMFA","tenant"]){
    assert.equal((await post("/admin/summary",denied)).status,403);
    assert.equal((await post("/admin/reset",denied,"a")).status,403);
    assert.ok(db.active(a.token));
  }
  assert.equal((await post("/admin/summary","old")).status,401);
  assert.equal((await post("/admin/summary","")).status,401);
  assert.equal((await post("/admin/summary","a")).status,403);
  assert.equal((await post("/admin/beta/grant","owner","a")).status,404);
  assert.equal((await post("/admin/summary","unverified")).status,401);
  assert.equal((await post("/admin/summary","owner",null,"https://wrong.invalid")).status,403);
  assert.deepEqual(await (await post("/admin/summary","owner")).json(),{accounts:2,browsers:2,active:2,profiles:1});
  assert.equal((await post("/admin/reset","old","a")).status,401);
  assert.equal((await post("/admin/reset","a","b")).status,403);
  assert.equal((await post("/admin/reset","owner","a")).status,204);
  assert.equal(db.active(a.token),undefined);assert.ok(db.active(b.token));
  assert.deepEqual(db.profile("a"),{version:1,payload:{private:"not returned"}});
  const html=await (await fetch(base+"/")).text();
  assert.ok(html.includes('id="native-admin"')&&html.includes("/native-account.mjs")&&!html.includes("not returned"));
  assert.ok(!html.includes('id="native-admin-beta"'));
});

test("local membership fixture authorizes each category using server grants",async t=>{
  const now=Math.floor(Date.now()/1000),db=sessions(":memory:",()=>now);
  const origin="http://127.0.0.1:8814";
  const keys=["surgery/1/ch1","surgery/1/ch2","surgery/1/ch3","surgery/1/ch4","surgery/1/ch5","surgery/1/ch6","surgery/2/thyroid"];
  const mapping=new Map([
    ["/app/pages/preview.json","surgery/1/ch1"],
    ["/app/pages/premium-laq.json","surgery/1/ch6"],
    ["/app/pages/premium-saq.json","surgery/1/ch6"],
    ["/app/pages/premium-paper2.json","surgery/2/thyroid"]
  ]);
  const native={chapterKeys:keys,chapterForAsset:p=>mapping.get(p),has:p=>mapping.has(p)||p==="/app/pages/unmapped.json"||p==="/app/",
    response:(p,uid,snapshot)=>({type:"application/json",body:JSON.stringify(p==="/app/"?snapshot:{answer:"synthetic answer"})})};
  const grants=new Map();let unavailable=false;
  const options={origin,db,native,verify:async token=>({uid:token,email_verified:true,auth_time:now,firebase:{sign_in_provider:"password"}}),
    stillValid:async()=>true,testMembership:{lookup:async uid=>{if(unavailable)throw Error("Unavailable");return grants.get(uid)}}};
  assert.throws(()=>buildServer(options),/local native fixture/);
  assert.throws(()=>buildServer({...options,local:true,origin:"https://example.invalid"}),/local native fixture/);
  const server=buildServer({...options,local:true});
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  t.after(()=>{server.close();db.close()});
  const base="http://127.0.0.1:"+server.address().port;
  const open=async uid=>{
    const r=await fetch(base+"/session/open",{method:"POST",headers:{origin,authorization:"Bearer "+uid}});
    assert.equal(r.status,204);return {cookie:r.headers.get("set-cookie").split(";")[0],"X-MBBS-Reader-Scope":readerScope(uid)};
  };
  const get=(name,headers={})=>fetch(base+"/app/pages/"+name+".json",{headers});
  assert.equal((await get("preview")).status,401);
  const free=await open("free"),paid=await open("paid");
  assert.equal((await get("preview",free)).status,200);
  for(const name of ["premium-laq","premium-saq","premium-paper2"]){
    const denied=await get(name,{...free,"X-Premium":"true"});
    assert.equal(denied.status,402);assert.doesNotMatch(await denied.text(),/synthetic answer/);
  }
  const pulse=headers=>fetch(base+"/session/pulse",{method:"POST",headers:{...headers,origin}});
  const shell=headers=>fetch(base+"/app/",{headers}).then(r=>r.json());
  const freeSnapshot=await shell(free);
  const freeVersion=membershipRevision(freeSnapshot);
  const firstPulse=await pulse(free);
  assert.equal(firstPulse.status,204);
  assert.equal(firstPulse.headers.get("X-MBBS-Membership-Revision"),freeVersion);
  const valid={uid:"paid",status:"active",scope:"all",validUntil:Date.now()+60000};
  grants.set("paid",valid);
  for(const name of ["premium-laq","premium-saq","premium-paper2"])assert.equal((await get(name,paid)).status,200);
  const paidSnapshot=await shell(paid);
  const paidVersion=membershipRevision(paidSnapshot);
  assert.notEqual(paidVersion,freeVersion);
  assert.equal((await pulse(paid)).headers.get("X-MBBS-Membership-Revision"),paidVersion);
  assert.equal((await get("unmapped",paid)).status,404);
  assert.equal((await get("premium-laq",free)).status,402);
  for(const patch of [{status:"refunded"},{status:"revoked"},{validUntil:Date.now()-1},{uid:"free"},{scope:"ent"}]){
    grants.set("paid",{...valid,...patch});assert.equal((await get("premium-laq",paid)).status,402);
    const r=await pulse({...paid,"X-MBBS-Membership-Revision":paidVersion});
    assert.equal(r.status,204);assert.equal(r.headers.get("X-MBBS-Membership-Revision"),freeVersion);
    assert.deepEqual(await shell(paid),freeSnapshot);
  }
  grants.set("paid",valid);
  assert.equal((await pulse(paid)).headers.get("X-MBBS-Membership-Revision"),paidVersion);
  unavailable=true;
  assert.equal((await pulse(paid)).status,503);
  assert.equal((await get("premium-laq",paid)).status,503);
  unavailable=false;
  assert.equal((await get("premium-laq",{...paid,"X-MBBS-Reader-Scope":readerScope("free")})).status,403);
  await fetch(base+"/session/stop",{method:"POST",headers:{...paid,origin}});
  assert.equal((await get("premium-laq",paid)).status,401);
  assert.equal((await get("preview",free)).status,200);
});

test("sync read budget does not consume write budget; throttling retains snapshot",async t=>{
  const now=Math.floor(Date.now()/1000),db=sessions(":memory:",()=>now);
  const origin="https://reader.example.invalid",native={has:()=>false,response:()=>null};
  const server=buildServer({origin,db,native,verify:async()=>null,stillValid:async()=>true});
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  t.after(()=>{server.close();db.close()});
  const a=db.open("",{uid:"first",auth_time:now});
  const url="http://127.0.0.1:"+server.address().port+"/session/profile";
  const headers={cookie:"__Host-mbbs="+a.token,"X-MBBS-Reader-Scope":readerScope("first")};
  const data={format:"mbbs-profile-v1",settings:{theme:null,readingFont:null,textSize:null,reading:null},annotations:{format:"mbbs-annotations-v1",entries:[]}};
  for(let i=0;i<20;i++){const r=await fetch(url,{headers});assert.equal(r.status,200);await r.json();}
  const write=expected=>fetch(url,{method:"POST",headers:{...headers,origin,"Content-Type":"application/json"},body:JSON.stringify({expected,payload:data})});
  for(let i=0;i<12;i++){const r=await write(i);assert.equal(r.status,200);await r.json();}
  const r=await write(12);
  // At a minute boundary the budget resets; the snapshot must still be valid.
  assert.ok([200,429].includes(r.status));
  if(r.status===429)assert.ok(Number(r.headers.get("Retry-After"))>=1);
  await r.text();
  const last=await fetch(url,{headers});assert.equal(last.status,200);
  assert.deepEqual((await last.json()).payload,data);
});


test("shared catalog contains only reviewed navigation metadata, never answer fields",()=>{
  const group={type:"LAQ",asset:"pages/1-ch1-LAQ-0123456789abcdef.json",count:1,marks:"15",anchors:["L1"],ids:["p1-ch1-L1"],legacy:["0123456789abcdef"]};
  const catalog={subject:"General Surgery",ref:"local",font:"notes-0123456789abcdef.ttf",chapters:[{id:"ch1",paper:1,file:"theory.html",number:"01",title:"Chapter",groups:[group]}]};
  assert.doesNotThrow(()=>validateCatalog(catalog,catalog.font));
  const reject=mutate=>{const input=structuredClone(catalog);mutate(input,input.chapters[0],input.chapters[0].groups[0]);assert.throws(()=>validateCatalog(input,catalog.font),/catalog metadata/)};
  reject(d=>d.answers=["secret"]);
  reject((d,c)=>c.references="secret");
  reject((d,c,g)=>g.questions=[{answer:"secret"}]);
  reject((d,c,g)=>g.answer="secret");
  reject((d,c)=>c.title="X".repeat(161));
  reject((d,c,g)=>g.ids=[{answer:"secret"}]);
  reject((d,c,g)=>g.anchors.push("L2"));
  reject((d,c,g)=>g.previousAnchors=["old"]);
  reject((d,c)=>c.groups.push({...group}));
  reject((d,c)=>d.chapters.push({...c}));
  reject((d,c,g)=>g.asset="pages/../secret.json");
  const migrated=structuredClone(catalog);Object.assign(migrated.chapters[0].groups[0],{previousAnchors:["old"],previousLegacy:[null]});
  assert.doesNotThrow(()=>validateCatalog(migrated,catalog.font));
});

test("study search exposes only question titles and star flags for permitted chapters",async()=>{
  const {questionTitles,studyMeta}=await import("./study.mjs");
  const group={count:1,ids:["uid-one"],anchors:["a"],type:"SAQ"};
  const question={uid:"uid-one",id:"a",title:"A & B",type:"SAQ",stars:[4],answer:"private answer",references:"private references"};
  const index=q=>questionTitles(JSON.stringify({key:"ent/1/ch1/SAQ",questions:[q]}),group,"ent/1/ch1");
  assert.throws(()=>questionTitles(JSON.stringify({key:"ent/1/ch1/SAQ",questions:[question]}),group,"surgery/1/ch1"),/mismatch/);
  const entries=index(question);
  assert.deepEqual(entries,[["uid-one","A & B",true]]);
  for(const change of [{uid:"other"},{id:"b"},{type:"LAQ"},{title:"<img>"},{title:null}]){
    assert.throws(()=>index({...question,...change}),/metadata/);
  }
  const map=new Map([["one",entries],["two",[["uid-two","Private title",false]]]]);
  const read=grants=>JSON.parse(decodeURIComponent(studyMeta(map,grants).match(/content="([^"]+)"/)[1]));
  assert.deepEqual(read({}),[]);
  assert.deepEqual(read({one:"free",two:"locked"}),entries);
  assert.deepEqual(read({one:"premium",two:"unknown"}),entries);
  assert.equal(read(null).length,2);
});

test("private beta entry and per-request authorization including direct links and withdrawn access",async t=>{
  const {betaAccess}=await import("./launch.mjs");
  const keys=["surgery/1/ch1","surgery/1/ch2","ent/1/ch1"];
  const paths=new Map(keys.map((key,i)=>["/app/pages/"+i+".json",key]));
  const native={chapterKeys:keys,releaseInventory:{},chapterForAsset:p=>paths.get(p),
    has:p=>paths.has(p)||p==="/app/",response:(p,uid,map)=>({type:"application/json",body:JSON.stringify(p==="/app/"?map:{answer:"fixture"})})};
  const now=Date.now(),origin="https://private.example.invalid",db=sessions(":memory:");
  let current=true;
  const releaseAccess=betaAccess(keys,{format:"mbbs-beta-v1",stage:"pilot",contact:"support@example.invalid",
    preview:{surgery:[keys[0]]},checks:Object.fromEntries(["privacy","privateHosting","restoreDrill","support"].map(k=>[k,{status:"approved",reviewer:"test",evidence:"test"}])),
    invites:["preview","ent","all"].map(scope=>({uid:"guest-"+scope,scope,validUntil:now+60000}))},()=>current);
  const config={origin,db,native,verify:async uid=>({uid,email_verified:true,auth_time:Math.floor(now/1000),firebase:{sign_in_provider:"password"}}),stillValid:async()=>true};
  assert.throws(()=>buildServer(config),/plan required/);
  assert.throws(()=>buildServer({...config,releaseAccess,local:true}));
  const server=buildServer({...config,releaseAccess});
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  t.after(()=>{server.close();db.close()});
  const request=(p,headers={},method="GET")=>fetch("http://127.0.0.1:"+server.address().port+p,{method,headers:{origin,...headers}});
  const open=uid=>request("/session/open",{authorization:"Bearer "+uid},"POST");
  const denied=await open("guest-stranger");
  assert.equal(denied.status,403);
  assert.equal(denied.headers.get("set-cookie"),null);
  assert.equal(denied.headers.get("x-mbbs-invitation"),"required");
  assert.equal(db.summary().browsers,0);
  assert.match(await (await request("/")).text(),/href="\/privacy"/);
  const privacy=await request("/privacy");
  assert.match(privacy.headers.get("cache-control"),/no-store/);
  const notice=await privacy.text();
  assert.match(notice,/support@example.invalid/);
  assert.doesNotMatch(notice,/guest-ent/);
  assert.match(await (await request("/account.mjs")).text(),/current beta invitation/);
  const users=[];
  for(const [scope,expected] of [["preview",[200,402,402]],["ent",[200,402,200]],["all",[200,200,200]]]){
    const uid="guest-"+scope,resp=await open(uid);
    assert.equal(resp.status,204);
    const headers={cookie:resp.headers.get("set-cookie").split(";")[0],"X-MBBS-Reader-Scope":readerScope(uid),"X-Premium":"true"};
    users.push(headers);
    const shell=await (await request("/app/",headers)).json();
    for(const [i,path] of [...paths.keys()].entries()){
      const r=await request(path,headers);
      assert.equal(r.status,expected[i]);
      assert.equal(shell[keys[i]],i===0?"free":expected[i]===200?"premium":"locked");
      if(r.status===402)assert.doesNotMatch(await r.text(),/fixture/);
    }
  }
  current=false;
  assert.equal((await request("/session/profile",users[0])).status,401);
  assert.equal((await request("/session/pulse",users[1],"POST")).status,401);
  assert.equal((await request("/app/pages/1.json",users[2])).status,401);
});

test("additional subjects share one edition and have independent chapter, UID and file namespaces",async()=>{
  const {appendSubjects,subjects}=await import("./subjects.mjs");
  assert.equal(Object.keys(subjects).length,21);
  const font="notes-0123456789abcdef.ttf";
  const group={type:"SAQ",asset:"pages/ent-0123456789abcdef.json",count:1,marks:"5",anchors:["S1"],ids:["ent-q1"],legacy:["0123456789abcdef"]};
  const chapter={id:"ch1",paper:1,number:"1",title:"Test",groups:[group],subjectId:"ent",file:"subjects/ent/demo.html"};
  const base={subject:"General Surgery",ref:"local",font,chapters:[{...chapter,subjectId:"surgery",file:"theory.html",groups:[{...group,ids:["p1-q1"]}]}]};
  const supplement={format:"mbbs-subjects-v1",ref:base.ref,chapters:[chapter]};
  const load=extra=>{
    const data=structuredClone(base);
    appendSubjects(data,extra);
    validateCatalog(data,font);
  };
  assert.doesNotThrow(()=>load(supplement));
  assert.throws(()=>load({...supplement,ref:"a".repeat(40)}));
  assert.throws(()=>load({...supplement,unreviewed:true}));
  for(const patch of [{subjectId:"surgery"},{subjectId:"constructor"},{subjectId:"future"},
    {file:"subjects/ophthalmology/demo.html"},{file:"subjects/ent/../demo.html"},{groups:[{...group,ids:["p1-q2"]}]}])
    assert.throws(()=>load({...supplement,chapters:[{...chapter,...patch}]}));
});
