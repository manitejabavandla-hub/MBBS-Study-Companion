// Authorization is on the server; client visibility is not a security boundary.
const el=id=>document.getElementById("native-admin"+(id?"-"+id:""));
let generation=0,timer;
function clear(){
  generation++;clearTimeout(timer);
  el("").hidden=true;el("target").value="";el("result").textContent="";
  for(const field of ["accounts","browsers","active","profiles"])el(field).textContent="";
}
export function renderAdmin(user,auth,A){
  clear();
  if(!user?.emailVerified||!auth||!A||document.hidden||!navigator.onLine)return;
  const version=generation,valid=()=>generation===version&&auth.currentUser===user&&user.emailVerified&&!document.hidden&&navigator.onLine;
  async function call(path,target){
    const token=await A.getIdToken(user,true);
    if(!valid())return null;
    const headers={Authorization:"Bearer "+token};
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
  refresh();
}
export function observeAdmin(auth,A){
  const update=()=>renderAdmin(auth.currentUser,auth,A);
  document.addEventListener("visibilitychange",update);
  addEventListener("offline",clear);addEventListener("online",update);
  addEventListener("pagehide",clear);addEventListener("pageshow",update);
}
