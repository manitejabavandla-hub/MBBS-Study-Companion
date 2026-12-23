// No browser-provided owner, administrative role, content, or entitlements.
export function founder(env,id){
  const age=Math.floor(Date.now()/1000)-id.authTime;
  return !!env.FOUNDER_UID && id.uid===env.FOUNDER_UID && id.mfa===true && age>=0 && age<=300;
}
export async function studyRequest(key,request,env,id,pack,reply){
  const db=env.STUDY_DB;
  const age=Math.floor(Date.now()/1000)-id.authTime;
  if(key==='erase-progress'){
    if(!db&&env.STUDY_PILOT==='enabled')return reply(503);
    if(age<0||age>300)return reply(403);
    if(db)await db.prepare('DELETE FROM progress WHERE owner=?').bind(id.uid).run();
    return reply(204);
  }
  if(!db||env.STUDY_PILOT!=='enabled')return reply(404);
  if(key==='overview'){
    if(!founder(env,id))return reply(403);
    const stats=await db.prepare('SELECT count(*) AS profiles,sum(finished) AS finished,count(CASE WHEN updated>=unixepoch()-604800 THEN 1 END) AS weekly FROM progress').first();
    console.info('study.aggregate.read');
    return reply(200,JSON.stringify(stats.profiles<5?{limited:true}:stats));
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
    const match=/^(complete-v1-|revision-v1-|review-)(.+)$/.exec(k);
    if(!match||!ids.has(match[2])||typeof v!=='string'||(match[1]==='review-'?!/^[0-3]:[1-9]\d{4}$/.test(v):v!=='1'))return reply(400);
    if(match[1]==='complete-v1-')finished++;
  }
  const payload=JSON.stringify(data);
  const result=version===0?
    await db.prepare('INSERT OR IGNORE INTO progress VALUES (?,1,?,?,unixepoch())').bind(id.uid,payload,finished).run():
    await db.prepare('UPDATE progress SET version=version+1,payload=?,finished=?,updated=unixepoch() WHERE owner=? AND version=?').bind(payload,finished,id.uid,version).run();
  return result.meta.changes===1?reply(200,JSON.stringify({version:version+1})):reply(409);
}
