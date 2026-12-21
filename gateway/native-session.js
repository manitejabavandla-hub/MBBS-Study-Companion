// Dedicated online origin; never register a service worker or persist answers.
(() => {
  const root=document.documentElement;
  const scope=document.querySelector('meta[name="reader-scope"]')?.content;
  const channel=typeof BroadcastChannel==="function"?new BroadcastChannel("mbbs-native-lease"):null;
  globalThis.readerScope=scope;
  let checking=false,ended=false,stopping=false,until=0;
  const hide=()=>root.removeAttribute("data-reading");
  function lock(){
    if(ended)return;
    ended=true;root.dataset.ended="";hide();document.body.replaceChildren();
    location.replace("/?next=%2Fapp%2F"+location.hash);
  }
  async function pulse(){
    if(checking||ended||stopping||document.hidden)return;
    if(!navigator.onLine||navigator.serviceWorker?.controller||!scope||!(/^[a-f0-9]{64}$/.test(scope)))return lock();
    checking=true;
    try{
      const r=await fetch("/session/pulse",{method:"POST",cache:"no-store",headers:{"X-MBBS-Reader-Scope":scope},signal:AbortSignal.timeout(8000)});
      if(r.status!==204)return lock();
      until=Date.now()+40000;
      if(!ended&&!stopping&&!document.hidden){root.setAttribute("data-reading","");dispatchEvent(new Event("mbbs-reader-ready"))}
    }catch{lock()}finally{checking=false}
  }
  document.getElementById("readerAccount").onclick=()=>document.getElementById("profileSheet").showModal();
  document.getElementById("profileClose").onclick=()=>document.getElementById("profileSheet").close();
  document.getElementById("readerEnd").onclick=async()=>{
    if(stopping||ended)return;
    stopping=true;
    document.getElementById("readerEnd").disabled=true;
    try{await globalThis.finishProfileSync?.()}catch{}
    hide();
    try{await fetch("/session/stop",{method:"POST",cache:"no-store",headers:{"X-MBBS-Reader-Scope":scope},signal:AbortSignal.timeout(5000)})}catch{}
    channel?.postMessage("lock");lock();
  };
  if(channel)channel.onmessage=e=>{if(e.data==="lock")lock()};
  addEventListener("offline",lock);addEventListener("pagehide",hide);
  addEventListener("pageshow",()=>{hide();pulse()});
  document.addEventListener("visibilitychange",()=>document.hidden?hide():pulse());
  setInterval(()=>{if(until&&Date.now()>=until)lock();else if(!document.hidden&&Date.now()>=until-15000)pulse()},1000);
  pulse();
})();
