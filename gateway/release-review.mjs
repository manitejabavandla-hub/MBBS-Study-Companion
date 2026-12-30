// Procedural review gate, not proof of rights or a legal opinion.
const required=["answers","illustrations","questionBank","otherAssets","clinicalReview"];
export function reviewRelease(inventory,record){
  if(!/^[a-f0-9]{40}$/.test(inventory?.sourceRef||"")||!Array.isArray(inventory?.chapters)||!inventory.chapters.length)throw Error("Invalid inventory");
  const keys=new Set();
  for(const c of inventory.chapters){
    if(typeof c.key!=="string"||!(/^[a-z][a-z0-9-]*\/[1-9][0-9]*\/[a-zA-Z0-9-]+$/).test(c.key)||keys.has(c.key)||typeof c.fingerprint!=="string"||!/^[a-f0-9]{64}$/.test(c.fingerprint))throw Error("Invalid chapter fingerprint");
    keys.add(c.key);
  }
  const blockers=[];
  if(record?.sourceRef!==inventory.sourceRef)blockers.push("source-revision-mismatch");
  if(!Array.isArray(record?.chapters))return {ready:false,blockers:[...blockers,"missing-review-record"]};
  const byKey=new Map();
  for(const r of record.chapters){
    if(!r||typeof r.key!=="string"||!keys.has(r.key)||byKey.has(r.key)){blockers.push("unexpected-or-duplicate-review");continue}
    byKey.set(r.key,r);
  }
  for(const c of inventory.chapters){
    const r=byKey.get(c.key);
    if(!r){blockers.push(c.key+":not-reviewed");continue}
    if(r.fingerprint!==c.fingerprint){blockers.push(c.key+":content-changed");continue}
    for(const category of required){
      const item=r.checks?.[category];
      if(item?.status!=="approved"||typeof item.evidence!=="string"||!item.evidence.trim()||typeof item.reviewer!=="string"||!item.reviewer.trim())blockers.push(c.key+":"+category);
    }
  }
  return {ready:blockers.length===0,blockers};
}

// This deliberately incomplete worksheet is only for private operator use.
export function pendingReview(inventory){
  const pending=keys=>Object.fromEntries(keys.map(k=>[k,{status:"pending",reviewer:"",evidence:""}]));
  return {sourceRef:inventory.sourceRef,chapters:inventory.chapters.map(c=>({...c,checks:pending(required)})),
    beta:{format:"mbbs-beta-v1",stage:"pilot",contact:"",preview:{},invites:[],
      checks:pending(["privacy","privateHosting","restoreDrill","support","pilotResults"])}};
}
