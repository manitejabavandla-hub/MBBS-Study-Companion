// Unit-level tests: fake DOM and Firebase SDK; no real authentication or networking.
export async function runTests(source,html,baseline){
 const results=[],assert=(v,m)=>{if(!v)throw Error(m)};
 const ids=[...html.matchAll(/\bid="(account-[^"]+)"/g)].map(m=>m[1]);
 assert(new Set(ids).size===ids.length,"duplicate IDs");
 assert([...source.matchAll(/\$\("([^"]+)"\)/g)].every(m=>ids.includes("account-"+m[1])),"missing DOM IDs");
 const old=baseline.match(/<script>[\s\S]*?<\/script>/)?.[0];assert(old&&html.includes(old),"flashcard script changed");results.push("DOM IDs and unchanged flashcard script");
 // Only for this harness: minimal URL stand-in for the tested HTTPS cases.
 class TestURL{constructor(value,base){if(value==="./"&&base)value=base.slice(0,base.lastIndexOf("/")+1);const m=/^(https?:)\/\/([^/]+)(\/.*)?$/.exec(value);if(!m)throw Error("invalid URL");this.protocol=m[1];this.hostname=m[2];this.href=value}}
 async function setup(o={}){
  let now=100000;const timers=[];class Clock extends Date{static now(){return now}};const tick=()=>{now+=31000;for(const t of timers.splice(0))t()};
  const nodes=new Map(ids.map(id=>[id,{id,value:"",hidden:true,disabled:false,checked:false,dataset:{},textContent:"",removeAttribute(k){delete this[k]},addEventListener(){},checkValidity(){return this.value.includes("@")},focus(){}}]));
  const events={};const el=id=>nodes.get("account-"+id),document={hidden:false,addEventListener(k,f){events[k]=f},getElementById:id=>nodes.get(id),querySelectorAll:()=>[...nodes.values()].filter(n=>n.id!=="account-analytics")};
  const store=new Map(o.consent?[["mbbs-analytics-consent","yes"]]:[]),localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
  const calls=[],auth={currentUser:o.user||null};let observer,fail;
  const emit=u=>{auth.currentUser=u;observer?.(u)},err=code=>Object.assign(Error(code),{code}),user=(email,verified=false)=>({uid:"mock",email,emailVerified:verified,displayName:"",photoURL:null});
  const sdk={getAuth:()=>auth,GoogleAuthProvider:class{},onAuthStateChanged:(a,cb,f)=>{observer=cb;fail=f;cb(auth.currentUser)},
   signInWithPopup:async()=>{if(o.blocked)throw err("auth/popup-blocked");let u=user("google@example.invalid",true);u.displayName="Google student";u.photoURL="https://lh3.googleusercontent.com/test";emit(u);return{user:u}},
   createUserWithEmailAndPassword:async(a,e)=>{calls.push("register");let u=user(e);emit(u);return{user:u}},
   signInWithEmailAndPassword:async(a,e)=>{if(o.invalid)throw err("auth/invalid-credential");let u=user(e,true);emit(u);return{user:u}},
   updateProfile:async(u,v)=>{calls.push("profile");if(o.race)emit(null);Object.assign(u,v)},
   sendEmailVerification:async()=>{calls.push("verify");if(o.verifyRace)emit(null);if(o.verifyError)throw Object.assign(Error("private-payload-sentinel"),{code:o.verifyError===true?"auth/network-request-failed":o.verifyError,customData:{email:"private-payload-sentinel"}})},
   sendPasswordResetEmail:async()=>{calls.push("reset");throw err("auth/user-not-found")},
   reload:async u=>{u.emailVerified=!o.stillUnverified},getIdToken:async()=>{calls.push("token");return "mock-token"},signOut:async()=>emit(null)};
  const loadSDK=async url=>{if(o.offline)throw Error("offline");if(url.endsWith("firebase-app.js"))return{initializeApp:()=>({})};if(url.endsWith("firebase-auth.js"))return sdk;calls.push("analytics-import");throw Error("unexpected analytics")};
  const code=source.replaceAll("import.meta.url",JSON.stringify("https://test.invalid/account.mjs")).replace(/\bimport\(/g,"loadSDK(").replace(/void start\(\);\s*$/,"return start();");
  assert(code.endsWith("return start();"),"transform failed");
  await new Function("document","localStorage","location","loadSDK","URL","setTimeout","Date",code)(document,localStorage,{search:"",hash:""},loadSDK,TestURL,fn=>{timers.push(fn);return 0},Clock);
  return{el,calls,emit,fail,store,tick,visibility:async()=>{events.visibilitychange();for(let j=0;j<20;j++)await Promise.resolve()},click:async id=>{await el(id).onclick()},submit:async()=>{el("form").onsubmit({preventDefault(){}});for(let j=0;j<20;j++)await Promise.resolve()},fill:()=>{el("email").value="student@example.invalid";el("password").value="fake-password";el("name").value="Student Name"}};
 }
 async function test(n,f){await f();results.push(n)}
 await test("Registration, resend and verification refresh",async()=>{let t=await setup();assert(!t.el("guest").hidden,"guest");await t.click("switch");t.fill();await t.submit();assert(t.calls.join(",")==="register,profile,verify","registration");assert(t.el("display").textContent==="Student Name"&&!t.el("verify-actions").hidden,"profile");assert(t.el("resend").disabled,"initial cooldown");await t.click("resend");assert(t.calls.filter(x=>x==="verify").length===1,"blocked repeat");t.tick();await t.click("resend");assert(t.calls.filter(x=>x==="verify").length===2&&t.el("resend").disabled,"resend");await t.click("refresh");assert(t.el("verify-actions").hidden&&t.calls.includes("token"),"verified")});
 await test("Verification delivery failure recovery",async()=>{let t=await setup({verifyError:true});await t.click("switch");t.fill();await t.submit();assert(t.el("status").textContent.includes("auth/network-request-failed")&&!t.el("user").hidden,"recovery")});
 await test("Email login and logout",async()=>{let t=await setup();t.fill();await t.submit();assert(!t.el("user").hidden&&!t.el("password").value,"login");await t.click("logout");assert(t.el("user").hidden&&!t.el("address").textContent,"logout")});
 await test("Incorrect password cleared",async()=>{let t=await setup({invalid:true});t.fill();await t.submit();assert(t.el("status").textContent.includes("incorrect")&&!t.el("password").value&&!t.el("submit").disabled,"invalid")});
 await test("Password reset response",async()=>{let t=await setup();t.fill();await t.click("reset");assert(t.el("status").textContent.startsWith("If an account exists"),"reset")});
 await test("Google profile and blocked popup fallback",async()=>{let t=await setup();await t.click("google");assert(t.el("display").textContent==="Google student"&&!t.el("photo").hidden,"google");let b=await setup({blocked:true});await b.click("google");assert(b.el("status").textContent.includes("Allow pop-ups")&&!b.el("submit").disabled,"popup")});
 await test("Restored identity and auth observer logout",async()=>{let t=await setup({user:{uid:"u",email:"saved@example.invalid",emailVerified:true,photoURL:"https://evil.invalid/x"}});assert(!t.el("user").hidden&&t.el("photo").hidden,"restore");t.emit(null);assert(t.el("user").hidden&&!t.el("address").textContent,"observer logout")});
 await test("Concurrent logout during registration",async()=>{let t=await setup({race:true});await t.click("switch");t.fill();await t.submit();assert(t.el("user").hidden&&!t.calls.includes("verify"),"stale profile")});
 await test("Observer error removes identity",async()=>{let t=await setup({user:{uid:"u",email:"saved@example.invalid",emailVerified:true}});t.fail(Error("observer"));assert(t.el("user").hidden&&t.el("guest").hidden&&!t.el("address").textContent,"observer")});
 await test("Offline SDK error",async()=>{let t=await setup({offline:true});assert(t.el("status").textContent.includes("could not load")&&t.el("guest").hidden,"offline")});
 await test("Analytics release gate",async()=>{let t=await setup({consent:true});assert(t.el("analytics").disabled&&!t.el("analytics").checked&&!t.store.has("mbbs-analytics-consent")&&!t.calls.includes("analytics-import"),"analytics")});
 await test("Accepted request is not delivery confirmation; returning from Mail retains the result",async()=>{let t=await setup({stillUnverified:true});await t.click("switch");t.fill();await t.submit();assert(t.el("status").textContent.includes("inbox delivery is not confirmed"),"accepted only");await t.visibility();assert(t.el("status").textContent.includes("inbox delivery is not confirmed"),"return from mail");assert(!t.el("verify-actions").hidden&&t.el("edit").hidden,"no verification bypass")});
 await test("Known mail errors are safe and survive refresh and resend; unknown codes are redacted",async()=>{for(const code of ["auth/quota-exceeded","auth/too-many-requests","auth/invalid-sender","auth/invalid-message-payload","auth/network-request-failed","auth/unauthorized-continue-uri","private-payload-sentinel","constructor"]){let t=await setup({verifyError:code,stillUnverified:true});await t.click("switch");t.fill();await t.submit();let expected=code.startsWith("auth/")?code:"unclassified";assert(t.el("status").textContent.includes(expected)&&!t.el("status").textContent.includes("private-payload-sentinel"),"safe error");await t.visibility();assert(t.el("status").textContent.includes(expected),"preserved diagnostic");t.tick();await t.click("resend");assert(t.el("status").textContent.includes(expected)&&t.el("resend").disabled,"resend safe diagnostic") }});
 await test("Logout during send cannot reveal stale verification state",async()=>{let t=await setup({verifyRace:true});await t.click("switch");t.fill();await t.submit();assert(t.el("user").hidden&&!t.el("status").textContent.includes("accepted"),"stale send")});
 return results;
}
