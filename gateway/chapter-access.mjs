// The private beta requires explicit preview keys. These defaults are for local fixtures.
// Explicit stable chapter keys avoid changing the preview set when authors reorder chapters.
// First five per subject is a provisional product interpretation, not a live offer.
export const previewChapters = Object.freeze({
  surgery: Object.freeze(["surgery/1/ch1","surgery/1/ch2","surgery/1/ch3","surgery/1/ch4","surgery/1/ch5"])
});
const keyPattern=/^[a-z][a-z0-9-]{0,63}\/[1-9][0-9]*\/[a-zA-Z0-9-]{1,240}$/;
export function createAccessPolicy(chapterKeys, preview = previewChapters) {
  if(!Array.isArray(chapterKeys)||!chapterKeys.length||
     chapterKeys.some(k=>typeof k!=="string"||!keyPattern.test(k))||
     new Set(chapterKeys).size!==chapterKeys.length)throw Error("Invalid chapter inventory");
  const all=new Set(chapterKeys),free=new Set();
  for(const [subject,keys] of Object.entries(preview)){
    if(!Array.isArray(keys)||keys.length>5||new Set(keys).size!==keys.length)throw Error("Invalid preview list");
    for(const key of keys){
      if(typeof key!=="string"||!key.startsWith(subject+"/")||!all.has(key)||free.has(key))throw Error("Invalid preview chapter");
      free.add(key);
    }
  }
  return Object.freeze({
    // The caller MUST derive identity, active session, and entitlement from trusted
    // server state. Never pass client supplied roles, receipt flags or expiry times.
    decide(key,{verified=false,activeReader=false,uid=null,entitlement=null}={},now=Date.now()){
      if(!all.has(key))return "not-found";
      if(verified!==true||activeReader!==true||typeof uid!=="string"||!uid)return "sign-in-required";
      if(free.has(key))return "free";
      if(!Number.isSafeInteger(now)||now<0||entitlement?.uid!==uid||
         entitlement?.status!=="active"||!Number.isSafeInteger(entitlement.validUntil)||
         entitlement.validUntil<=now)return "locked";
      // Allow an all-subject membership or a deliberately scoped subject grant.
      const subject=key.split("/")[0];
      return entitlement.scope==="all"||entitlement.scope===subject?"premium":"locked";
    },
    tier(key){return !all.has(key)?"not-found":free.has(key)?"free":"premium"}
  });
}
