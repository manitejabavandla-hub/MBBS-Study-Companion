// One SQLite-backed Durable Object per allowlisted account. RPCs are internal.
// Only hashed random browser handles and the optional profile are persisted.
export const lifetime = 7 * 86400;
const lease = 60;
export function accountStore(storage, clock = () => Math.floor(Date.now()/1000)){
  const exec=(query,...args)=>storage.sql.exec(query,...args);
  const one=(query,...args)=>exec(query,...args).toArray()[0];
  exec("CREATE TABLE IF NOT EXISTS browsers (id TEXT PRIMARY KEY, expires INTEGER NOT NULL, until_sec INTEGER NOT NULL, signed_in INTEGER NOT NULL) STRICT");
  exec("CREATE TABLE IF NOT EXISTS profile (id INTEGER PRIMARY KEY CHECK(id=1), version INTEGER NOT NULL, payload TEXT) STRICT");
  const budgets={open:15,pulse:90,read:40,write:12,asset:120,clear:5};
  let minute=-1;
  const counts=new Map();
  return function perform(action,{device="",fresh="",authTime,expected,payload}={}){
    const now=clock(),current=Math.floor(now/60);
    if(current!==minute){minute=current;counts.clear();}
    if(Object.hasOwn(budgets,action)){
      counts.set(action,(counts.get(action)||0)+1);
      if(counts.get(action)>budgets[action])return {status:429,retry:60-now%60};
    }
    return storage.transactionSync(()=>{
      if(action==="clear"){
        if(!Number.isSafeInteger(authTime)||now-authTime>300||authTime>now+30)return {status:401};
        exec("DELETE FROM browsers");
        return {status:204};
      }
      if(action==="open"){
        if(!/^[a-f0-9]{64}$/.test(fresh)||!Number.isSafeInteger(authTime))return {status:401};
        exec("DELETE FROM browsers WHERE expires<=?",now);
        if(device)exec("DELETE FROM browsers WHERE id=?",device);
        const {slots,active}=one("SELECT count(*) AS slots,max(until_sec) AS active FROM browsers");
        if(slots>=2)return {status:403};
        const waiting=active>now;
        exec("INSERT INTO browsers VALUES(?,?,?,?)",fresh,now+lifetime,waiting?0:now+lease,authTime);
        return {status:waiting?409:204};
      }
      if(action==="logout"){
        exec("DELETE FROM browsers WHERE id=?",device);
        return {status:204};
      }
      const row=one("SELECT signed_in FROM browsers WHERE id=? AND expires>? AND until_sec>?",device,now,now);
      if(!row)return {status:401};
      if(action==="asset")return {status:204};
      if(action==="stop"){
        exec("UPDATE browsers SET until_sec=0 WHERE id=?",device);
        return {status:204};
      }
      if(row.signed_in!==authTime)return {status:401};
      if(action==="pulse"){
        exec("UPDATE browsers SET until_sec=? WHERE id=?",now+lease,device);
        return {status:204};
      }
      if(action!=="read"&&action!=="write")return {status:404};
      const saved=one("SELECT version,payload FROM profile WHERE id=1");
      const version=saved?.version??0,prior=saved?.payload?JSON.parse(saved.payload):null;
      if(action==="read")return {status:200,body:{version,payload:prior}};
      // Preserve the original profile's conflict, drawing and deletion rules.
      if(version!==expected||version>=2147483647||
        (payload!==null&&Object.hasOwn(prior?.annotations||{},"freehand")&&
         !Object.hasOwn(payload.annotations,"freehand")))return {status:409};
      exec("INSERT INTO profile VALUES(1,?,?) ON CONFLICT(id) DO UPDATE SET version=excluded.version,payload=excluded.payload",
        version+1,payload===null?null:JSON.stringify(payload));
      return {status:200,body:{version:version+1}};
    });
  };
}
