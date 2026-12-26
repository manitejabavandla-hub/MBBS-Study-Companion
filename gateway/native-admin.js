// Authorization is on the server; client visibility is not a security boundary.
const el=id=>document.getElementById("native-admin"+(id?"-"+id:""));
let generation=0,timer;
function clearBeta(){
  if(!el("beta"))return;
  el("beta-target").value="";el("beta-state").textContent="";el("beta-result").textContent="";
  el("beta-scope").value="surgery";el("beta-days").value="7";
  el("beta-grant").disabled=true;el("beta-revoke").disabled=true;
  el("beta-read").disabled=false;
}
function clear(){
  generation++;clearTimeout(timer);clearBeta();
  el("").hidden=true;el("target").value="";el("result").textContent="";
  for(const field of ["accounts","browsers","active","profiles"])el(field).textContent="";
}
export function renderAdmin(user,auth,A){
  clear();
  if(!user?.emailVerified||!auth||!A||document.hidden||!navigator.onLine)return;
  const version=generation,valid=()=>generation===version&&auth.currentUser===user&&user.emailVerified&&!document.hidden&&navigator.onLine;
  async function call(path,target,extra={}){
    const token=await A.getIdToken(user,true);
    if(!valid())return null;
    const headers={Authorization:"Bearer "+token,...extra};
    if(target)headers["X-MBBS-Target-UID"]=target;
    return fetch("/admin/"+path,{method:"POST",cache:"no-store",headers,signal:AbortSignal.timeout(10000)});
  }
  async function refresh(){
    if(!valid())return;
    try{
      const r=await call("summary");
      if(!valid()||!r)return;
      if(!r.ok){clear();return}
      const data=await r.json();if(!valid())return;
      for(const field of ["accounts","browsers","active","profiles"]){
        if(!Number.isSafeInteger(data[field])||data[field]<0)throw Error("Invalid count");
        el(field).textContent=String(data[field]);
      }
      el("").hidden=false;el("result").textContent="Counts refreshed.";
      clearTimeout(timer);timer=setTimeout(()=>{if(valid())clear()},60000);
    }catch{if(valid())clear()}
  }
  el("refresh").onclick=refresh;
  el("reset").onclick=async()=>{
    if(!valid())return;
    const target=el("target").value.trim();
    if(!/^[A-Za-z0-9_-]{1,128}$/.test(target)){el("result").textContent="Enter the exact Firebase user UID.";return}
    if(!confirm("Remove both registered browsers for this UID? The student can sign in and register again."))return;
    el("reset").disabled=true;
    try{
      const r=await call("reset",target);
      if(!valid()||!r)return;
      if(r.status===401){el("result").textContent="Sign out and sign in again before resetting.";return}
      if(!r.ok){clear();return}
      el("target").value="";
      await refresh();
      if(valid())el("result").textContent="Reader registrations removed.";
    }catch{if(valid())el("result").textContent="Request not completed. Try again."}
    finally{el("reset").disabled=false}
  };
  if(el("beta")){
    let reviewed=null,sequence=0,busy=false;
    const target=()=>el("beta-target").value.trim();
    const disable=()=>{el("beta-grant").disabled=true;el("beta-revoke").disabled=true};
    const clearReview=()=>{reviewed=null;disable();el("beta-state").textContent=""};
    const current=(seq,uid)=>valid()&&sequence===seq&&target()===uid;
    function show(data,uid){
      if(data.uid!==uid||!Number.isSafeInteger(data.revision)||data.revision<0||
        !["none","active","revoked"].includes(data.status)||!Number.isSafeInteger(data.validUntil)||
        (data.status!=="none"&&!["surgery","all"].includes(data.scope)))throw Error("Invalid beta response");
      reviewed=data;
      const effective=data.status==="active"&&data.validUntil<=Date.now()?"expired":data.status;
      el("beta-state").textContent=data.revision?`${effective} · ${data.scope==="surgery"?"General Surgery":"All subjects"}${effective==="revoked"?"":" · through "+new Date(data.validUntil).toLocaleString()} · revision ${data.revision}`:"No beta access granted.";
      if(data.scope)el("beta-scope").value=data.scope;
      el("beta-grant").disabled=false;
      el("beta-revoke").disabled=data.status!=="active";
    }
    function message(r){
      if(r.status===401)return "Sign out and sign in again before managing beta access.";
      if(r.status===409)return "Access changed. Review the current state before trying again.";
      if(r.status===404)return "No matching verified student or existing grant.";
      return "Request not completed. Review the current access before trying again.";
    }
    el("beta-target").oninput=()=>{sequence++;clearReview();el("beta-result").textContent="";busy=false;el("beta-read").disabled=false};
    async function request(action){
      if(busy||!valid())return;
      const uid=target();
      if(!/^[A-Za-z0-9_-]{1,128}$/.test(uid)){el("beta-result").textContent="Enter the exact student UID.";return}
      const extra={};
      if(action!=="read"){
        if(reviewed?.uid!==uid)return;
        extra["X-MBBS-Beta-Revision"]=String(reviewed.revision);
        if(action==="grant"){
          const days=Number(el("beta-days").value),scope=el("beta-scope").value;
          if(!Number.isInteger(days)||days<1||days>90||!["surgery","all"].includes(scope)){el("beta-result").textContent="Choose a scope and 1–90 whole days.";return}
          extra["X-MBBS-Beta-Days"]=String(days);extra["X-MBBS-Beta-Scope"]=scope;
        }
        if(!confirm(action==="grant"?`Grant or renew test access for UID ${uid} (${extra["X-MBBS-Beta-Scope"]}, ${extra["X-MBBS-Beta-Days"]} days)?`:`Revoke beta access for UID ${uid}? Personal study data remains.`))return;
      }
      const seq=++sequence;busy=true;clearReview();el("beta-read").disabled=true;el("beta-result").textContent="Checking…";
      try{
        const r=await call("beta/"+action,uid,extra);
        if(!current(seq,uid)||!r)return;
        if(r.status===403){clear();return}
        if(!r.ok){el("beta-result").textContent=message(r);return}
        const data=await r.json();if(!current(seq,uid))return;
        show(data,uid);el("beta-result").textContent=action==="read"?"Access reviewed.":action==="grant"?"Beta access granted.":"Beta access revoked.";
      }catch{if(current(seq,uid))el("beta-result").textContent="Request not completed. Review the current access before trying again."}
      finally{if(current(seq,uid)){busy=false;el("beta-read").disabled=false}}
    }
    el("beta-read").onclick=()=>request("read");el("beta-grant").onclick=()=>request("grant");el("beta-revoke").onclick=()=>request("revoke");
  }
  refresh();
}
export function observeAdmin(auth,A){
  const update=()=>renderAdmin(auth.currentUser,auth,A);
  document.addEventListener("visibilitychange",update);
  addEventListener("offline",clear);addEventListener("online",update);
  addEventListener("pagehide",clear);addEventListener("pageshow",update);
}
