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
