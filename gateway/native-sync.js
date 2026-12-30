import {canonical,chooseSync,normalizeStudy,mergeStudy} from "./profile-plan.mjs";
import {normalizeFreehand} from "./freehand-codec.mjs";
const scope=globalThis.readerScope,prefix="mbbs-account-"+scope+"-",metaKey=prefix+"cloud-sync";
const $=id=>document.getElementById(id),keys=["theme","readingFont","textSize","reading"],root=document.documentElement;
let busy=null,remote=null,lastPoll=0,blocked=false,initialized=false,retryAt=0;
const validScope=typeof scope==="string"&&/^[a-f0-9]{64}$/.test(scope);
const available=()=>validScope&&!Object.hasOwn(root.dataset,"ended")&&root.hasAttribute("data-reading")&&navigator.onLine;
const hasStudy=!!document.querySelector('meta[name="study-titles"]'),studyKey=prefix+"study-v1";
function studyState(){
  const raw=localStorage.getItem(studyKey);
  if(raw===null)return null;
  const {saved,recent,reviewed,goal,name,setup}=JSON.parse(raw);
  if(typeof name!=="string"||typeof setup!=="boolean")throw Error("Invalid study state");
  return {study:normalizeStudy({saved,recent,reviewed,goal}),name,setup};
}
function studyJSON(study,local){
  return JSON.stringify({...normalizeStudy(study),name:local?.name??"",setup:local?.setup??true});
}
function readMeta(){
  const raw=localStorage.getItem(metaKey);
  if(raw===null)return {enabled:false};
  const m=JSON.parse(raw);
  if(typeof m?.enabled!=="boolean")throw Error("Unreadable sync preferences");
  // Previously enabled sync had narrower consent. Keep the base version for
  // conflict detection, but pause automatic requests until explicit opt-in.
  if(hasStudy&&m.enabled&&m.studySync!==true)return {...m,enabled:false,renew:true};
  return m;
}
function meta(){try{return readMeta()}catch{return {enabled:false}}}
function setMeta(value){
  if(hasStudy&&value.enabled)value={...value,renew:false,studySync:true};
  localStorage.setItem(metaKey,JSON.stringify(value));
}
const managesDrawings=value=>Object.hasOwn(value?.annotations||{},"freehand");
function snapshot(includeDrawings=meta().freehand===true){
  const settings=Object.fromEntries(keys.map(k=>[k,localStorage.getItem(prefix+k)]));
  settings.reading=settings.reading===null?null:JSON.parse(settings.reading);
  const entries=[],drawings=[];
  for(let i=0;i<localStorage.length;i++){
    const key=localStorage.key(i);
    if(key?.startsWith(prefix+"page-ink-v1-")){
      drawings.push({uid:key.slice((prefix+"page-ink-v1-").length),records:JSON.parse(localStorage.getItem(key))});
      continue;
    }
    if(!key?.startsWith(prefix+"ink-v1-"))continue;
    const marks=JSON.parse(localStorage.getItem(key));
    if(!Array.isArray(marks))throw Error("Unreadable local annotations");
    if(marks.length)entries.push({uid:key.slice((prefix+"ink-v1-").length),marks});
  }
  entries.sort((a,b)=>a.uid.localeCompare(b.uid));
  const freehand=normalizeFreehand(drawings);
  const annotations={format:"mbbs-annotations-v1",entries};
  if(includeDrawings||freehand.length)annotations.freehand=freehand;
  const study=hasStudy?studyState()?.study:null;
  return {format:"mbbs-profile-v1",settings,annotations,...(study?{study}:{})};
}
const empty=s=>!s.study&&Object.values(s.settings).every(v=>v===null)&&s.annotations.entries.length===0&&!(s.annotations.freehand?.length);
async function hash(s){return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(canonical(s)))),v=>v.toString(16).padStart(2,"0")).join("")}
function status(message,conflict=false,confirmed=false){
  if(Object.hasOwn(root.dataset,"ended"))return;
  const enabled=meta().enabled===true;
  $("profileStatus").textContent=message;
  if(confirmed||!enabled){
    $("handoffWarning").hidden=true;
    $("readerEnd").textContent="End reading and open account";
  }
  $("profileEnable").hidden=enabled;
  $("profileSync").hidden=$("profileOff").hidden=!enabled;
  $("profileConflict").hidden=!conflict;
  if(hasStudy)$("studyCloud").disabled=!remote?.payload?.study;
  $("profilePull").disabled=$("profileExportCloud").disabled=!remote?.payload;
}
async function request(payload){
  const options={cache:"no-store",headers:{"X-MBBS-Reader-Scope":scope},signal:AbortSignal.timeout(8000)};
  if(payload!==undefined){options.method="POST";options.headers["Content-Type"]="application/json";options.body=JSON.stringify(payload);if(new TextEncoder().encode(options.body).length>219000)throw Error("large-profile");}
  const r=await fetch("/session/profile",options);
  if(r.status===429){retryAt=Date.now()+Math.max(1,Math.min(60,Number(r.headers.get("Retry-After"))||60))*1000;throw Error("throttled")}
  if(r.status===409)throw Error("conflict");
  if(!r.ok)throw Error("unavailable");
  const data=await r.json();
  if(!Number.isSafeInteger(data?.version)||data.version<0||
     (payload===undefined?!Object.hasOwn(data,"payload"):data.version!==payload.expected+1))throw Error("invalid-confirmation");
  return data;
}
function apply(value){
  if(value?.format!=="mbbs-profile-v1"||value.annotations?.format!=="mbbs-annotations-v1")throw Error("Invalid cloud copy");
  const desired=new Map();
  for(const k of keys){const v=value.settings[k];if(v!==null)desired.set(prefix+k,k==="reading"?JSON.stringify(v):v)}
  for(const entry of value.annotations.entries){
    if(!/^[-\w]{1,240}$/.test(entry.uid)||!Array.isArray(entry.marks))throw Error("Invalid cloud copy");
    desired.set(prefix+"ink-v1-"+entry.uid,JSON.stringify(entry.marks));
  }
  // Legacy profile snapshots do not manage page ink; leave it intact until
  // a newer profile explicitly supplies a validated drawing array.
  const manage=managesDrawings(value);
  if(manage)for(const entry of normalizeFreehand(value.annotations.freehand))desired.set(prefix+"page-ink-v1-"+entry.uid,JSON.stringify(entry.records));
  const before=new Map();
  for(const k of keys){const key=prefix+k;before.set(key,localStorage.getItem(key))}
  for(let i=0;i<localStorage.length;i++){
    const key=localStorage.key(i);
    if(key?.startsWith(prefix+"ink-v1-")||(manage&&key?.startsWith(prefix+"page-ink-v1-")))before.set(key,localStorage.getItem(key));
  }
  if(hasStudy&&value.study){
    before.set(studyKey,localStorage.getItem(studyKey));
    desired.set(studyKey,studyJSON(value.study,studyState()));
  }
  for(const key of desired.keys())if(!before.has(key))before.set(key,null);
  try{
    for(const [key,value] of desired)localStorage.setItem(key,value);
    for(const key of before.keys())if(!desired.has(key))localStorage.removeItem(key);
  }catch(e){
    // Never touch guest or other account keys. Best-effort rollback on quota errors.
    for(const [key,value] of before)try{if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,value)}catch{}
    throw e;
  }
}
function download(value){saveFile(value.annotations,"MBBS-annotations.json")}
function saveFile(data,filename){
  const url=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:"application/json"}));
  const a=document.createElement("a");a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
}
if(hasStudy){
  const result=text=>{$("studyResult").textContent=text;$("studyBackup").open=true};
  function exportProgress(get){
    try{
      if(!available())return;
      const data=get();
      if(!data)return result("No study progress to save yet.");
      saveFile({format:"mbbs-study-v1",scope,study:normalizeStudy(data)},"MBBS-study.json");
      result("Progress file prepared. Keep it private.");
    }catch{result("Could not export progress. Check browser storage.")}
  }
  $("studyExport").onclick=()=>exportProgress(()=>studyState()?.study);
  $("studyCloud").onclick=()=>exportProgress(()=>remote?.payload?.study);
  $("studyImport").onclick=()=>$("studyFile").click();
  $("studyFile").onchange=async event=>{
    const file=event.target.files[0];event.target.value="";
    if(!file)return;
    try{
      if(file.size>12000000)throw Error();
      const input=JSON.parse(await file.text());
      if(input?.format!=="mbbs-study-v1"||input.scope!==scope||Object.keys(input).length!==3)throw Error();
      if(!available()||busy||blocked||!home()||$("readerEnd").disabled)
        return result("Return to Subjects and finish any pending sync or conflict before restoring.");
      const local=studyState(),combined=mergeStudy(local?.study,input.study);
      const known=new Set(globalThis.notesCatalog.chapters.flatMap(c=>c.groups.flatMap(g=>g.ids)));
      if([...combined.saved,...combined.recent,...Object.keys(combined.reviewed)].some(id=>!known.has(id)))throw Error();
      if(!confirm("Merge this progress file? You’ll have "+combined.saved.length+" bookmarks and "+
        Object.keys(combined.reviewed).length+" reviewed questions. Existing review dates and goal take priority. "+
        "Only 20 recent questions are kept. Enabled sync will include the result."))return;
      if(!available()||canonical(studyState())!==canonical(local))throw Error();
      localStorage.setItem(studyKey,studyJSON(combined,local));
      location.reload();
    }catch{result("Restore failed. Use an intact progress file for this account and edition. Existing progress is unchanged.")}
  };
}
function confirmSnapshot(version,hashValue,localString,local){
  setMeta({enabled:true,version,hash:hashValue,freehand:managesDrawings(local)});
  blocked=false;
  if(canonical(snapshot())!==localString){
    status("New edits are waiting to sync. Save again before switching devices.");
    return "changed";
  }
  status("Synced.",false,true);
  return "confirmed";
}
function home(){return !location.hash||location.hash==="#subjects"}
async function run(force="",ending=false,reviewedVersion=null){
  if(!available())return;
  const m=meta();
  if(!m.enabled&&force!=="erase")return;
  if(!blocked)status("Checking for updates…");
  let local=snapshot(),localString=canonical(local),localHash=await hash(local);
  remote=await request();lastPoll=Date.now();
  if(!available()||(force!=="erase"&&!meta().enabled))return;
  const remoteHash=remote.payload===null?null:await hash(remote.payload);
  if(!available())return;
  if(force==="erase"){
    const result=await request({expected:remote.version,payload:null});
    setMeta({enabled:false,version:result.version});blocked=false;
    status("Cloud copy deleted. This device's notes remain.");return;
  }
  if(reviewedVersion!==null&&reviewedVersion!==remote.version){
    blocked=true;status("The cloud copy changed. Export and review it before choosing again.",true);return;
  }
  let action=force||chooseSync(m,localHash,empty(local),remote,remoteHash);
  // On upgrade, an old device with no drawing extension must never treat
  // absence as deletion of a newer cloud drawing collection. If unchanged,
  // download it; otherwise ask for the existing explicit conflict choice.
  if(!force&&managesDrawings(remote.payload)&&!managesDrawings(local)){
    const textOnly={...remote.payload,annotations:{...remote.payload.annotations}};delete textOnly.annotations.freehand;
    action=empty(local)||m.hash===localHash||canonical(textOnly)===localString?"pull":"conflict";
  }
  if(hasStudy&&!force&&remote.payload?.study&&!local.study){
    action=empty(local)||m.hash===localHash?"pull":"conflict";
  }
  if(action==="conflict"){
    blocked=true;status(remote.payload?"Both copies may contain changes. Choose explicitly.":"Cloud copy was removed or is missing. Choose explicitly before uploading.",true);return;
  }
  if(action==="record"){
    if(localHash!==remoteHash){blocked=true;status("Cloud and device copies differ. Review them before switching.",true);return}
    return confirmSnapshot(remote.version,localHash,localString,local);
  }
  if(action==="push"){
    if(force==="push"&&canonical(snapshot())!==localString){
      blocked=true;status("Local data changed. Review both copies before replacing the cloud copy.",true);return;
    }
    if(managesDrawings(remote.payload)&&!managesDrawings(local)){
      if(force!=="push"){blocked=true;status("Review the cloud drawings before replacing them.",true);return}
      // Only the confirmed "Use this device's copy" action may intentionally
      // replace a cloud drawing collection with an empty one.
      local.annotations.freehand=[];localString=canonical(local);localHash=await hash(local);
    }
    if(hasStudy&&remote.payload?.study&&!local.study){
      if(force!=="push"){blocked=true;status("Review cloud progress before replacing it.",true);return}
      local.study={saved:[],recent:[],reviewed:{},goal:5};
      localStorage.setItem(studyKey,studyJSON(local.study,null));
      localString=canonical(local);localHash=await hash(local);
    }
    const result=await request({expected:remote.version,payload:local});
    if(!available()||!meta().enabled)return;
    return confirmSnapshot(result.version,localHash,localString,local);
  }
  if(action==="pull"){
    if(!remote.payload)throw Error("No cloud copy");
    if(ending||!home()){status("Cloud updates are available. Return to Subjects to sync.");return}
    if(canonical(snapshot())!==localString){blocked=true;status("Local changes occurred during sync. Choose explicitly.",true);return}
    if(!meta().enabled)return;
    apply(remote.payload);
    // For a legacy cloud copy, local drawings are retained; record the cloud
    // hash, so the retained local extension is uploaded on the next sync.
    setMeta({enabled:true,version:remote.version,hash:remoteHash,freehand:managesDrawings(remote.payload)||m.freehand===true});blocked=false;
    // Re-read local settings and Resume on a clean home screen.
    root.dataset.ended="true";location.reload();
  }
}
function sync(force="",ending=false,reviewedVersion=null){
  if(busy)return busy;
  if(Date.now()<retryAt){status("Sync temporarily limited. Local notes are safe. Try again shortly.",blocked&&!!remote);return Promise.resolve()}
  busy=run(force,ending,reviewedVersion).catch(e=>{
    if(e.message==="large-profile"){status("Sync copy exceeds the 220 KB limit. Local notes are safe; export a backup.")}
    else if(e.message==="throttled"){status("Sync temporarily limited. Local notes are safe. Try again shortly.",blocked&&!!remote)}
    else if(e.message==="conflict"){blocked=true;status("Another browser updated the cloud copy. Tap Sync now to review.")}
    else status("Sync not completed. Local notes remain on this browser. Check connection or storage, or export a backup.");
  }).finally(()=>{busy=null});
  return busy;
}
$("profileEnable").onclick=()=>{
  const extra=hasStudy?", bookmarks, recent questions, review dates and daily goal":"";
  if(!confirm("Enable private account sync of annotations, drawings, reading settings"+extra+"? Do not upload patient information."))return;
  try{setMeta({...meta(),enabled:true});blocked=false;status("Cloud sync enabled.");sync()}catch{status("Storage is unavailable.")}
};
$("profileSync").onclick=async()=>{
  const result=await sync();
  if(result==="changed"&&available()&&!blocked)await sync();
};
$("profileOff").onclick=()=>{
  if(busy){status("A sync is in progress. Try again after it finishes.");return}
  try{setMeta({...meta(),enabled:false});blocked=false;status("Cloud sync paused on this browser. Cloud copy remains.")}catch{status("Storage is unavailable.")}
};
$("profileErase").onclick=()=>{
  if(busy)return;
  if(confirm("Delete your cloud copy? Local data on each browser is retained. Other browsers will require a new choice before uploading."))sync("erase");
};
$("profileExportLocal").onclick=()=>{try{download(snapshot())}catch{status("Could not export local notes.",true)}};
$("profileExportCloud").onclick=()=>{if(remote?.payload)download(remote.payload)};
$("profilePull").onclick=()=>{if(remote&&confirm("Replace this device's annotations, drawings, reading settings"+(hasStudy?" and any synced progress":"")+" with the cloud copy? Export first if unsure."))sync("pull",false,remote.version)};
$("profilePush").onclick=()=>{if(remote&&confirm("Replace the cloud copy with this device's annotations, drawings, reading settings"+(hasStudy?" and study progress":"")+"? Export the cloud copy first if unsure."))sync("push",false,remote.version)};
// An in-flight request may describe an earlier edit. Only a matching
// server acknowledgement is safe to use as the final device handoff.
globalThis.finishProfileSync=async()=>{
  if(!available())return false;
  if(!readMeta().enabled&&!busy)return true;
  if(blocked)return false;
  const prior=busy;
  let outcome=await (prior||sync("",true));
  if(!available())return false;
  if(!readMeta().enabled)return true;
  if(blocked)return false;
  if(outcome==="changed"||prior&&outcome==="confirmed"&&await hash(snapshot())!==meta().hash)
    outcome=await sync("",true);
  return outcome==="confirmed"&&available()&&!blocked;
};
async function auto(){
  if(!available()||document.hidden||!meta().enabled||busy||blocked||Date.now()<retryAt)return;
  try{const m=meta(),h=await hash(snapshot());if(h!==m.hash||Date.now()-lastPoll>90000)await sync()}catch{status("Local data could not be read. Export a backup.")}
}
$("readerAccount").addEventListener("click",()=>{if(meta().enabled&&!blocked)sync()});
addEventListener("hashchange",()=>{if(home())auto()});
addEventListener("mbbs-reader-ready",()=>{if(!initialized){initialized=true;auto()}});
setInterval(auto,45000);
status(meta().enabled?"Cloud sync enabled.":meta().renew?"Sync paused. Enable it again to include your study progress.":"Cloud sync is off.");
if(available()){initialized=true;auto()}
