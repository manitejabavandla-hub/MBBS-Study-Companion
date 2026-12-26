// Local private-beta entitlement prototype. Not a payment provider or live grant source.
// Only a server-authorized caller may change grants; never expose this DB or audit log.
import {DatabaseSync} from "node:sqlite";
const uidOk=v=>typeof v==="string"&&/^[a-zA-Z0-9_-]{1,128}$/.test(v);
export function betaGrants(path, subjects, clock=Date.now){
  if(!Array.isArray(subjects)||!subjects.length||new Set(subjects).size!==subjects.length||subjects.some(s=>typeof s!=="string"||s==="all"||!/^[a-z][a-z0-9-]{0,63}$/.test(s)))throw Error("Invalid beta subjects");
  const scopes=new Set(["all",...subjects]),db=new DatabaseSync(path);
  db.exec(`PRAGMA busy_timeout=3000;
    CREATE TABLE IF NOT EXISTS beta_grants(uid TEXT PRIMARY KEY,scope TEXT NOT NULL,status TEXT NOT NULL,validUntil INTEGER NOT NULL,revision INTEGER NOT NULL) STRICT;
    CREATE TABLE IF NOT EXISTS beta_events(uid TEXT NOT NULL,revision INTEGER NOT NULL,actor TEXT NOT NULL,action TEXT NOT NULL,scope TEXT NOT NULL,validUntil INTEGER NOT NULL,changedAt INTEGER NOT NULL,PRIMARY KEY(uid,revision)) STRICT;`);
  const get=(sql,...args)=>db.prepare(sql).get(...args),run=(sql,...args)=>db.prepare(sql).run(...args);
  const read=uid=>{if(!uidOk(uid))throw Error("Invalid beta account");const row=get("SELECT * FROM beta_grants WHERE uid=?",uid);return row?{...row}:{uid,scope:null,status:"none",validUntil:0,revision:0}};
  function change({uid,actor,expected,action,scope,days}){
    if(!uidOk(uid)||!uidOk(actor)||!Number.isSafeInteger(expected)||expected<0||expected>=2147483647||!["grant","revoke"].includes(action)||
      (action==="grant"&&(!scopes.has(scope)||!Number.isSafeInteger(days)||days<1||days>90)))throw Error("Invalid beta change");
    db.exec("BEGIN IMMEDIATE");
    try{
      const now=clock();if(!Number.isSafeInteger(now)||now<0||now>Number.MAX_SAFE_INTEGER-90*86400000)throw Error("Invalid beta clock");
      const prior=read(uid);
      if(prior.revision!==expected||(action==="revoke"&&prior.status!=="active")){db.exec("COMMIT");return null}
      const next={uid,scope:action==="grant"?scope:prior.scope,status:action==="grant"?"active":"revoked",validUntil:action==="grant"?now+days*86400000:prior.validUntil,revision:expected+1};
      run("INSERT INTO beta_grants VALUES(?,?,?,?,?) ON CONFLICT(uid) DO UPDATE SET scope=excluded.scope,status=excluded.status,validUntil=excluded.validUntil,revision=excluded.revision",uid,next.scope,next.status,next.validUntil,next.revision);
      run("INSERT INTO beta_events VALUES(?,?,?,?,?,?,?)",uid,next.revision,actor,action,next.scope,next.validUntil,now);
      db.exec("COMMIT");return next;
    }catch(e){db.exec("ROLLBACK");throw e}
  }
  return {read,lookup(uid){const {revision,...grant}=read(uid);return revision?grant:null},
    grant(input){return change({...input,action:"grant"})},revoke(input){return change({...input,action:"revoke"})},
    audit(uid){if(!uidOk(uid))throw Error("Invalid beta account");return db.prepare("SELECT * FROM beta_events WHERE uid=? ORDER BY revision").all(uid).map(row=>({...row}))},close(){db.close()}};
}
