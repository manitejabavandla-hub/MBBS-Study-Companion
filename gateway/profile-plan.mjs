// Pure conflict policy. A deleted cloud copy is never automatically resurrected.
export function chooseSync(meta,hash,empty,remote,remoteHash){
  const known=Number.isSafeInteger(meta?.version)&&meta.version>=0&&typeof meta.hash==="string";
  if(remote.payload!==null&&hash===remoteHash)return "record";
  if(remote.version>0&&remote.payload===null)return "conflict";
  if(!known){
    if(remote.version===0)return "push";
    return empty?"pull":"conflict";
  }
  if(remote.version===meta.version)return meta.hash===hash?"record":"push";
  if(remote.version===0)return "conflict";
  return meta.hash===hash?"pull":"conflict";
}
export function canonical(value){
  if(Array.isArray(value))return "["+value.map(canonical).join(",")+"]";
  if(value&&typeof value==="object")return "{"+Object.keys(value).sort().map(k=>JSON.stringify(k)+":"+canonical(value[k])).join(",")+"}";
  return JSON.stringify(value);
}

// Only stable IDs, review days and the daily goal leave this browser.
// No free text, names, HTML, preferences for sync or credentials.
export function normalizeStudy(value){
  const check=ok=>{if(!ok)throw Error("Invalid study progress")};
  const id=k=>typeof k==="string"&&/^[-\w]{1,240}$/.test(k)&&!Object.hasOwn(Object.prototype,k);
  const ids=(a,max)=>Array.isArray(a)&&a.length<=max&&new Set(a).size===a.length&&a.every(id);
  check(value&&Object.keys(value).length===4&&["goal","recent","reviewed","saved"].every(k=>Object.hasOwn(value,k)));
  const {saved,recent,reviewed,goal}=value;
  check(ids(saved,10000)&&ids(recent,20)&&Number.isInteger(goal)&&goal>=1&&goal<=100);
  check(reviewed&&typeof reviewed==="object"&&!Array.isArray(reviewed)&&Object.keys(reviewed).length<=10000);
  for(const [uid,date] of Object.entries(reviewed)){
    check(id(uid)&&typeof date==="string"&&/^\d{4}-[1-9]\d?-[1-9]\d?$/.test(date));
    const [y,m,d]=date.split("-").map(Number),t=new Date(Date.UTC(y,m-1,d));
    check(t.getUTCFullYear()===y&&t.getUTCMonth()===m-1&&t.getUTCDate()===d);
  }
  return {saved:[...saved],recent:[...recent],reviewed:{...reviewed},goal};
}
export function mergeStudy(local,backup){
  const b=normalizeStudy(backup);
  if(!local)return b;
  const a=normalizeStudy(local);
  return normalizeStudy({
    saved:[...new Set([...a.saved,...b.saved])],
    recent:[...new Set([...a.recent,...b.recent])].slice(0,20),
    reviewed:{...b.reviewed,...a.reviewed},goal:a.goal
  });
}
