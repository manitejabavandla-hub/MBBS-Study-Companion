// Synthetic subscription ledger only. Not a payment verifier or live service.
import {DatabaseSync} from "node:sqlite";
import {createHash} from "node:crypto";
const id=v=>typeof v==="string"&&/^[A-Za-z0-9_-]{1,128}$/.test(v);
const scopeValid=v=>typeof v==="string"&&/^[a-z][a-z0-9-]{0,63}$/.test(v);
const states=["active","expired","refunded","revoked"];
export function testSubscriptions(path){
  const db=new DatabaseSync(path);
  db.exec(`PRAGMA busy_timeout=3000;
    CREATE TABLE IF NOT EXISTS test_contracts(id TEXT PRIMARY KEY,uid TEXT NOT NULL UNIQUE,scope TEXT NOT NULL,seq INTEGER NOT NULL DEFAULT 0,status TEXT NOT NULL DEFAULT 'pending',validUntil INTEGER NOT NULL DEFAULT 0) STRICT;
    CREATE TABLE IF NOT EXISTS test_events(id TEXT PRIMARY KEY,digest TEXT NOT NULL) STRICT;`);
  const get=(sql,...args)=>db.prepare(sql).get(...args);
  const run=(sql,...args)=>db.prepare(sql).run(...args);
  function atomic(fn){db.exec("BEGIN IMMEDIATE");try{const r=fn();db.exec("COMMIT");return r}catch(e){db.exec("ROLLBACK");throw e}}
  return {
    // Server-created binding. No receipt, browser or external event controls it.
    bind(contract,uid,scope){
      if(!id(contract)||!id(uid)||!scopeValid(scope))throw Error("Invalid binding");
      return atomic(()=>{
        const existing=get("SELECT uid,scope FROM test_contracts WHERE id=?",contract);
        if(existing){if(existing.uid!==uid||existing.scope!==scope)throw Error("Binding conflict");return}
        run("INSERT INTO test_contracts(id,uid,scope) VALUES(?,?,?)",contract,uid,scope);
      });
    },
    // Caller must already have authenticated the synthetic event. No public mutation route.
    apply(event){
      const {eventId,contract,seq,status,validUntil}=event||{};
      if(!id(eventId)||!id(contract)||!Number.isSafeInteger(seq)||seq<=0||!states.includes(status)||
        !Number.isSafeInteger(validUntil)||validUntil<0||(status==="active"&&validUntil===0))throw Error("Invalid event");
      const digest=createHash("sha256").update(JSON.stringify([contract,seq,status,validUntil])).digest("hex");
      return atomic(()=>{
        const seen=get("SELECT digest FROM test_events WHERE id=?",eventId);
        if(seen){if(seen.digest!==digest)throw Error("Event identity conflict");return "duplicate"}
        const row=get("SELECT * FROM test_contracts WHERE id=?",contract);
        if(!row)throw Error("Unknown contract");
        if(seq===row.seq)throw Error("Sequence conflict");
        run("INSERT INTO test_events(id,digest) VALUES(?,?)",eventId,digest);
        if(seq<row.seq)return "stale";
        run("UPDATE test_contracts SET seq=?,status=?,validUntil=? WHERE id=?",seq,status,validUntil,contract);
        return "applied";
      });
    },
    lookup(uid){
      const row=get("SELECT uid,scope,status,validUntil FROM test_contracts WHERE uid=?",uid);
      return row?{...row}:null;
    },
    close(){db.close()}
  };
}
