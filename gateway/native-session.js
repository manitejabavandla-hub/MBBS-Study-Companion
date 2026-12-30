// Dedicated online origin; never register a service worker or persist answers.
(() => {
  const root=document.documentElement;
  const scope=document.querySelector('meta[name="reader-scope"]')?.content;
  const revision=document.querySelector('meta[name="membership-revision"]')?.content;
  const validRevision=value=>/^[a-f0-9]{64}$/.test(value||"");
  const channel=typeof BroadcastChannel==="function"?new BroadcastChannel("mbbs-lease"):null;
  globalThis.readerScope=scope;
  let checking=false,ended=false,stopping=false,until=0;
  const hide=()=>root.removeAttribute("data-reading");
  function discard(){
    if(ended)return false;
    ended=true;root.dataset.ended="";hide();document.body.replaceChildren();
    return true;
  }
  function lock(){
    if(discard())location.replace("/?next=%2Fapp%2F"+location.hash);
  }
  async function pulse(){
    if(checking||ended||stopping||document.hidden)return;
    if(!navigator.onLine||navigator.serviceWorker?.controller||!validRevision(scope)||!validRevision(revision))return lock();
    checking=true;
    try{
      const r=await fetch("/session/pulse",{method:"POST",cache:"no-store",headers:{"X-MBBS-Reader-Scope":scope},signal:AbortSignal.timeout(8000)});
      const current=r.headers.get("X-MBBS-Membership-Revision");
      if(r.status!==204||!validRevision(current))return lock();
      if(current!==revision){
        // Keep the lease and personal storage; discard answers, dialogs and
        // stale authorization hints before loading the same hash from the server.
        if(discard())location.reload();
        return;
      }
      until=Date.now()+40000;
      if(!ended&&!stopping&&!document.hidden){root.setAttribute("data-reading","");dispatchEvent(new Event("mbbs-reader-ready"))}
    }catch{lock()}finally{checking=false}
  }
  document.getElementById("readerAccount").onclick=()=>document.getElementById("profileSheet").showModal();
  document.getElementById("profileClose").onclick=()=>document.getElementById("profileSheet").close();
  const end=document.getElementById("readerEnd"),leave=document.getElementById("leaveLocal");
  const warning=document.getElementById("handoffWarning"),sheet=document.getElementById("profileSheet");
  let finishing=false;
  async function finish(localOnly){
    if(finishing||ended||stopping||localOnly&&warning.hidden)return;
    finishing=true;
    // Keep heartbeats running during a slow save. The lease still expires
    // normally on a failed check, revocation, offline or a backgrounded tab.
    // Sync may change which conflict actions are available while we wait.
    // Block interaction separately so we never overwrite that decision.
    const controls=sheet.querySelectorAll("button:not(#readerEnd),a");
    controls.forEach(b=>b.inert=true);
    end.disabled=true;
    end.textContent=localOnly?"Ending reading…":"Checking final save…";
    let complete=localOnly;
    try{
      if(!localOnly)complete=await globalThis.finishProfileSync?.()===true;
    }catch{complete=false}
    if(ended||Object.hasOwn(root.dataset,"ended"))return;
    if(!complete){
      finishing=false;
      controls.forEach(b=>b.inert=false);
      end.disabled=false;
      end.textContent="Retry save and end reading";
      warning.hidden=false;
      if(!sheet.open&&!document.hidden)sheet.showModal();
      leave.scrollIntoView({block:"nearest"});
      return;
    }
    stopping=true;
    hide();
    try{await fetch("/session/stop",{method:"POST",cache:"no-store",headers:{"X-MBBS-Reader-Scope":scope},signal:AbortSignal.timeout(5000)})}catch{}
    channel?.postMessage("lock");lock();
  }
  end.onclick=()=>finish(false);
  leave.onclick=()=>finish(true);
  sheet.oncancel=e=>{if(finishing)e.preventDefault()};
  sheet.onclose=()=>{if(!finishing){warning.hidden=true;end.textContent="End reading and open account"}};
  if(channel)channel.onmessage=e=>{if(e.data==="lock")lock()};
  addEventListener("offline",lock);addEventListener("pagehide",hide);
  addEventListener("pageshow",()=>{hide();pulse()});
  document.addEventListener("visibilitychange",()=>document.hidden?hide():pulse());
  setInterval(()=>{if(until&&Date.now()>=until)lock();else if(!document.hidden&&Date.now()>=until-15000)pulse()},1000);
  pulse();
})();
