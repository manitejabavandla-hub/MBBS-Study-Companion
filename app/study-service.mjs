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
      if(!reset&&env.READER_INSIGHTS==='enabled')tables.push('reader_samples','answer_flags');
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
  if(key==='flag-answer'){
    if(env.READER_INSIGHTS!=='enabled'||!pack.catalog.studentEdition)return reply(404);
    let body;
    try{body=await request.json()}catch{return reply(400)}
    if(!body||Object.keys(body).length!==1||typeof body.question!=='string'||
      !pack.catalog.chapters.some(c=>c.groups.some(g=>g.ids.includes(body.question))))return reply(400);
    // A report never edits content. Deduplicate and cap submissions atomically.
    const [,insert]=await db.batch([
      db.prepare('DELETE FROM answer_flags WHERE created<=unixepoch()-2592000'),
      db.prepare(`INSERT OR IGNORE INTO answer_flags SELECT ?,?,unixepoch()
        WHERE NOT EXISTS (SELECT 1 FROM reader_resets WHERE owner=? AND cutoff>=?)
        AND (SELECT count(*) FROM answer_flags WHERE owner=? AND created>unixepoch()-86400)<10`)
        .bind(id.uid,body.question,id.uid,id.authTime,id.uid)
    ]);
    if(!insert.meta.changes){
      const existing=await db.prepare('SELECT 1 FROM answer_flags WHERE owner=? AND question=?').bind(id.uid,body.question).first();
      if(!existing)return reply(429);
    }
    return reply(200,JSON.stringify({received:true}));
  }
  if(key==='overview'){
    if(!founder(env,id))return reply(403);
    console.info('study.aggregate.read');
    const stats=await db.prepare(`SELECT count(*) AS profiles,sum(finished) AS finished,
      count(CASE WHEN updated>=unixepoch()-604800 THEN 1 END) AS weekly FROM progress`).first();
    const sessions=await db.prepare(`SELECT count(DISTINCT owner) AS linked,
      count(DISTINCT CASE WHEN expires>unixepoch() THEN owner END) AS active FROM browsers`).first();
    if(stats.profiles<5&&sessions.linked<5)return reply(200,JSON.stringify({limited:true}));
    const usage=await db.prepare('SELECT count(*) AS notebooks FROM journals').first();
    const safe=n=>n>=5?n:null;
    const result={profiles:safe(stats.profiles),weekly:safe(stats.weekly),finished:stats.profiles>=5?stats.finished:null,
      notebooks:safe(usage.notebooks),active:safe(sessions.active),linked:safe(sessions.linked)};
    if(env.READER_INSIGHTS==='enabled')result.reading=await readingStats(db,pack.catalog,safe);
    if(env.READER_INSIGHTS==='enabled'&&pack.catalog.studentEdition){
      const {results}=await db.prepare(`SELECT question,count(*) AS reports FROM answer_flags
        WHERE created>unixepoch()-2592000 GROUP BY question HAVING count(*)>=5
        ORDER BY reports DESC,question LIMIT 20`).all();
      result.flags=results;
    }
    return reply(200,JSON.stringify(result));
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

// Only the authenticated pulse may supply a sample. No free text, dates or user IDs from the UI.
export async function sampleReading(db,owner,catalog,header){
  if(!header||header.length>160)return;
  const [width,key,...extra]=header.split('|');
  if(extra.length||!['small','medium','large'].includes(width)||
    !catalog.chapters.some(c=>(['ent','oph'].includes(c.paper)?c.paper+'/1/':'surgery/'+c.paper+'/')+c.id===key))return;
  await db.batch([
    db.prepare('DELETE FROM reader_samples WHERE minute<=unixepoch()/60-43200'),
    db.prepare('INSERT OR IGNORE INTO reader_samples VALUES (?,unixepoch()/60,?,?)').bind(owner,key,width)
  ]);
}
async function readingStats(db,catalog,safe){
  const window=' FROM reader_samples WHERE minute>unixepoch()/60-43200';
  const totals=await db.prepare(`WITH readers AS (SELECT owner,count(*) AS minutes,
    max(minute)>unixepoch()/60-1440 AS daily,max(minute)>unixepoch()/60-10080 AS weekly,
    min(minute)<=unixepoch()/60-10080 AS earlier${window} GROUP BY owner)
    SELECT count(*) AS monthly,sum(daily) AS daily,sum(weekly) AS weekly,
      sum(weekly AND earlier) AS repeat_count,round(avg(minutes),1) AS average,sum(minutes) AS sampled_minutes FROM readers`).first();
  const output={daily:safe(totals.daily),weekly:safe(totals.weekly),monthly:safe(totals.monthly),
    returning:safe(totals.repeat_count),average:totals.monthly>=5?totals.average:null,
    sampledMinutes:totals.monthly>=5?totals.sampled_minutes:null,days:[],chapters:[],screens:[]};
  if(!output.monthly)return output;
  // Same voluntary, recent samples as the existing trends. Suppress small cohorts.
  const {results:hours}=await db.prepare('SELECT ((minute+330)/60)%24 AS hour,count(DISTINCT owner) AS readers,count(*) AS minutes'+window+
    ' GROUP BY hour HAVING count(DISTINCT owner)>=5 ORDER BY minutes DESC, hour LIMIT 3').all();
  output.peakHours=hours.map(({hour,readers,minutes})=>[hour,readers,minutes]);
  // Seven calendar days in India time, including today. Never reveal a day's
  // counts or minutes for cohorts smaller than five distinct readers.
  const {results:days}=await db.prepare(`WITH RECURSIVE days(day) AS (
    SELECT (unixepoch()/60+330)/1440-6 UNION ALL
    SELECT day+1 FROM days WHERE day<(unixepoch()/60+330)/1440
  ), counts AS (
    SELECT (minute+330)/1440 AS day,count(DISTINCT owner) AS readers,count(*) AS minutes
    FROM reader_samples WHERE minute>=(unixepoch()/60+330)/1440*1440-330-8640
      AND minute<=unixepoch()/60 GROUP BY 1
  )
  SELECT date(days.day*86400,'unixepoch') AS day,readers,minutes
  FROM days LEFT JOIN counts USING(day) ORDER BY days.day`).all();
  output.days=days.map(({day,readers,minutes})=>[day,safe(readers),readers>=5?minutes:null]);
  for(const field of ['chapter','viewport']){
    const {results}=await db.prepare('SELECT '+field+' AS category,count(DISTINCT owner) AS readers'+window+
      ' GROUP BY '+field+' HAVING count(DISTINCT owner)>=5 ORDER BY readers DESC,category LIMIT 5').all();
    for(const {category,readers} of results){
      if(field==='chapter'){
        const c=catalog.chapters.find(c=>(['ent','oph'].includes(c.paper)?c.paper+'/1/':'surgery/'+c.paper+'/')+c.id===category);
        if(c)output.chapters.push([c.title,readers]);
      }else if(['small','medium','large'].includes(category))output.screens.push([category,readers]);
    }
  }
  return output;
}
