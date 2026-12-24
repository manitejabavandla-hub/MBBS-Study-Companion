import {friends} from './friends.mjs';
import {journal,overlapSchema} from './journal.mjs';
// No browser-provided owner, administrative role, content, or entitlements.
export function founder(env,id){
  const age=Math.floor(Date.now()/1000)-id.authTime;
  return !!env.FOUNDER_UID && id.uid===env.FOUNDER_UID && id.mfa===true && age>=0 && age<=300;
}
export async function studyRequest(key,request,env,id,pack,reply){
  const db=env.STUDY_DB;
  const age=Math.floor(Date.now()/1000)-id.authTime;
  if(key==='release-browser'){
    if(!db||env.READER_LEASES!=='enabled')return reply(404);
    const release=db.prepare('DELETE FROM browsers WHERE owner=? AND installation=?').bind(id.uid,request.headers.get('x-installation'));
    if(env.TEST_ONLY||env.FULL_READER===true||env.PRIVATE_BETA===true)await db.batch([release,db.prepare('DELETE FROM reader_overlap WHERE owner=?').bind(id.uid)]);
    else await release.run();
    return reply(204);
  }
  if(key==='erase-progress'||key==='reset-browsers'){
    const reset=key==='reset-browsers';
    if(reset&&env.READER_LEASES!=='enabled')return reply(404);
    if(!db&&env.READER_LEASES==='enabled')return reply(503);
    if(!db&&env.STUDY_PILOT==='enabled')return reply(503);
    if(age<0||age>300)return reply(403);
    if(db){
      if(env.TEST_ONLY||env.FULL_READER===true||env.PRIVATE_BETA===true)await db.prepare(overlapSchema).run();
      const tables=reset?['browsers']:['progress','journals','browsers'];
      if(env.TEST_ONLY||env.FULL_READER===true||env.PRIVATE_BETA===true)tables.push('reader_overlap');
      await db.batch([
        db.prepare('INSERT INTO reader_resets VALUES (?,unixepoch()) ON CONFLICT(owner) DO UPDATE SET cutoff=unixepoch()').bind(id.uid),
        ...(!reset&&env.TEST_ONLY&&env.FRIENDS_PILOT==='enabled'?[db.prepare('DELETE FROM friendships WHERE sender=? OR recipient=?').bind(id.uid,id.uid)]:[]),
        ...tables.map(table=>db.prepare('DELETE FROM '+table+' WHERE owner=?').bind(id.uid))
      ]);
    }
    return reply(204);
  }
  if(!db||env.STUDY_PILOT!=='enabled')return reply(404);
  if(key==='friends')return friends(request,db,id.uid,reply);
  if(key==='journal'||key==='save-journal')return journal(db,id.uid,key,request,pack.catalog,reply,id.authTime);
  if(key==='overview'){
    if(!founder(env,id))return reply(403);
    const stats=await db.prepare('SELECT count(*) AS profiles,sum(finished) AS finished,count(CASE WHEN updated>=unixepoch()-604800 THEN 1 END) AS weekly FROM progress').first();
    console.info('study.aggregate.read');
    if(stats.profiles<5)return reply(200,JSON.stringify({limited:true}));
    const usage=await db.prepare('SELECT count(*) AS notebooks FROM journals').first();
    const sessions=await db.prepare('SELECT count(DISTINCT owner) AS active FROM browsers WHERE expires>unixepoch()').first();
    return reply(200,JSON.stringify({...stats,notebooks:usage.notebooks>=5?usage.notebooks:null,active:sessions.active>=5?sessions.active:null}));
  }
  if(key==='progress'){
    const row=await db.prepare('SELECT version,payload FROM progress WHERE owner=?').bind(id.uid).first();
    return reply(200,JSON.stringify(row?{version:row.version,data:JSON.parse(row.payload)}:{version:0,data:{}}));
  }
  if(key!=='save-progress')return reply(404);
  let body;
  try{body=await request.json()}catch{return reply(400)}
  const {version,data}=body||{};
  if(!Number.isSafeInteger(version)||version<0||!data||typeof data!=='object'||Array.isArray(data)||Object.keys(body).length!==2)return reply(400);
  const ids=new Set(pack.catalog.chapters.flatMap(c=>c.groups.flatMap(g=>g.ids)));
  let finished=0;
  for(const [k,v] of Object.entries(data)){
    const match=/^(complete-v1-|revision-v1-|review-|day-|bookmark-)(.+)$/.exec(k);
    if(!match||!ids.has(match[2])||typeof v!=='string')return reply(400);
    if(match[1]==='day-'){
      if(!/^[1-9]\d{4}$/.test(v)||data['complete-v1-'+match[2]]!=='1')return reply(400);
    }else if(match[1]==='review-'?!/^[0-3]:[1-9]\d{4}$/.test(v):v!=='1')return reply(400);
    if(match[1]==='complete-v1-')finished++;
  }
  const payload=JSON.stringify(data);
  const result=version===0?
    await db.prepare('INSERT OR IGNORE INTO progress SELECT ?,1,?,?,unixepoch() WHERE NOT EXISTS (SELECT 1 FROM reader_resets WHERE owner=? AND cutoff>=?)').bind(id.uid,payload,finished,id.uid,id.authTime).run():
    await db.prepare('UPDATE progress SET version=version+1,payload=?,finished=?,updated=unixepoch() WHERE owner=? AND version=? AND NOT EXISTS (SELECT 1 FROM reader_resets WHERE owner=? AND cutoff>=?)').bind(payload,finished,id.uid,version,id.uid,id.authTime).run();
  return result.meta.changes===1?reply(200,JSON.stringify({version:version+1})):reply(409);
}
