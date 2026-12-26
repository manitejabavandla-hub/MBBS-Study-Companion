// Private, time-limited access during beta. No payment or public enrolment.
// Membership grants never come from a browser or a shared public catalog.
import {createAccessPolicy} from "./chapter-access.mjs";

const isRecord=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
const fields=(v,names)=>isRecord(v)&&Object.keys(v).length===names.length&&names.every(k=>Object.hasOwn(v,k));
const check=value=>{if(!value)throw Error("Missing or invalid private beta plan")};
export function betaAccess(chapterKeys,plan,current=()=>true,clock=Date.now){
  check(fields(plan,["format","contact","stage","preview","invites","checks"])&&plan.format==="mbbs-beta-v1");
  const {stage,contact,preview,invites,checks}=plan;
  check(typeof contact==="string"&&contact.length<=254&&/^[a-zA-Z0-9._+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(contact));
  check(["pilot","expanded"].includes(stage)&&Array.isArray(invites)&&invites.length>0&&invites.length<=(stage==="pilot"?10:50));
  const required=["privacy","privateHosting","restoreDrill","support"];
  if(stage==="expanded")required.push("pilotResults");
  for(const name of required){
    const row=checks?.[name];
    check(row?.status==="approved"&&typeof row.evidence==="string"&&row.evidence.trim()&&typeof row.reviewer==="string"&&row.reviewer.trim());
  }
  const subjects=new Set(chapterKeys.map(k=>k.split("/")[0]));
  check(isRecord(preview)&&Object.keys(preview).every(k=>subjects.has(k)));
  const policy=createAccessPolicy(chapterKeys,preview);
  const grants=new Map(),now=clock();
  for(const invite of invites){
    check(fields(invite,["uid","scope","validUntil"]));
    const {uid,scope,validUntil}=invite;
    check(typeof uid==="string"&&/^[a-zA-Z0-9_-]{1,128}$/.test(uid)&&!grants.has(uid));
    check(scope==="preview"||scope==="all"||subjects.has(scope));
    check(Number.isSafeInteger(validUntil)&&validUntil>now&&validUntil<=now+90*86400000);
    grants.set(uid,Object.freeze({uid,scope,validUntil,status:"active"}));
  }
  const invited=uid=>grants.get(uid)?.validUntil>clock()&&current();
  return Object.freeze({policy,contact,invited,lookup(uid){
    const grant=grants.get(uid);
    return invited(uid)&&grant.scope!=="preview"?grant:null;
  }});
}

export function privacyNotice(contact){
  return `MBBS Study Companion · Private beta privacy notice

This preview is for study. Do not enter patient details or other sensitive information. No payments or analytics are enabled here.

Firebase Authentication handles sign-in, including your email, verification status, name and picture where available. The reader checks your account ID and sign-in time, invitation and access level. Its secure session cookie expires after seven days. Up to two browsers may register. Only one may read at a time. Expired registrations are removed on subsequent sign-in.

Your browser keeps preferences, nickname, progress, last reading position, annotations and drawings for your account. Signing out leaves local data in this browser. On a shared device, save a private backup before clearing site data. Keep exported files private.

If you enable sync, reading position, display settings, annotations, drawings, bookmarks, recent question IDs, review dates and daily goal are sent to the private reader server. Your nickname stays local. The combined limit is 220 KB. Sync is not end-to-end encrypted. Authorised operators with database access can read synced data.

Pause sync on any browser in Profile. Delete cloud copy removes the active saved copy and keeps a version marker to prevent accidental re-upload. Local copies, exported files, your sign-in and backups are separate. Synced data stays until deletion or operator removal. For access, correction, retention and backup details, account deletion or help after invitation expiry, contact ${contact}. Never send passwords, sign-in codes or patient details.`;
}
