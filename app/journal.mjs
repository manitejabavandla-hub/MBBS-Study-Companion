const uuid=v=>typeof v==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(v);
const only=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).every(k=>keys.split(' ').includes(k));
const text=(s,n)=>typeof s==='string'&&s.length<=n;
const points=p=>Array.isArray(p)&&p.length>=2&&p.length<=8000&&p.length%2===0&&p.every(x=>Number.isFinite(x)&&x>=0&&x<=200000);
function annotation(a){
  return only(a,'id version style quote start left right body lines')&&uuid(a.id)&&uuid(a.version)&&
    ['yellow','under','noteOnly'].includes(a.style)&&Number.isSafeInteger(a.start)&&a.start>=0&&
    text(a.quote,4000)&&a.quote.trim()&&text(a.body,2400)&&text(a.left,24)&&text(a.right,24)&&
    Array.isArray(a.lines)&&a.lines.every(p=>points(p)&&p.every(Number.isSafeInteger));
}
function ink(rows){
  let count=0;
  const layouts=new Set(),ids=new Set();
  return rows.length<=30&&rows.every(r=>{
    if(!only(r,'layout strokes')||!text(r.layout,400)||!/^pages\/[a-zA-Z0-9-]+-[a-f0-9]{16}\.json\|[1-9]\d{0,5}\|[1-9]\d{0,5}\|\d+(?:\.\d+)?\|(?:standard|hand|fallback)\|\d{1,10}$/.test(r.layout)||layouts.has(r.layout)||!Array.isArray(r.strokes))return false;
    layouts.add(r.layout);
    return r.strokes.every(s=>{
      if(!only(s,'id tool color width points opacity')||(s.opacity!==undefined&&(!Number.isInteger(s.opacity)||s.opacity<10||s.opacity>100))||!uuid(s.id)||ids.has(s.id)||++count>500)return false;
      ids.add(s.id);
      return ['blue','red','green','graphite','gold'].includes(s.color)&&Number.isInteger(s.width)&&
        (s.tool==='pen'?s.width>=1&&s.width<=12:s.tool==='highlight'&&s.width>=8&&s.width<=40)&&points(s.points);
    });
  });
}
function valid(data,catalog){
  const ids=new Set(catalog.chapters.flatMap(c=>c.groups.flatMap(g=>g.ids)));
  for(const [key,raw] of Object.entries(data)){
    if(!text(raw,1500000))return false;
    const v=JSON.parse(raw);
    if(key==='reading'){
      if(!only(v,'key subject paper chapter category uid id offset ratio height')||
        ![v.offset,v.ratio,v.height].every(x=>Number.isFinite(x)&&Math.abs(x)<1e7)||v.height<=0||
        !text(v.subject,100)||!catalog.chapters.some(c=>c.paper===v.paper&&c.id===v.chapter&&
          c.groups.some(g=>g.type===v.category&&v.key===(['ent','oph'].includes(c.paper)?c.paper+'/1/':'surgery/'+c.paper+'/')+c.id+'/'+g.type&&
            g.ids.includes(v.uid)&&g.anchors[g.ids.indexOf(v.uid)]===v.id)))return false;
      continue;
    }
    const m=/^(page-)?ink-v1-(.+)$/.exec(key);
    if(!m||!ids.has(m[2])||!Array.isArray(v)||!(m[1]?ink(v):v.every(annotation)))return false;
  }
  return true;
}
export async function journal(db,uid,key,request,catalog,reply,authTime){
  if(key==='journal'){
    const r=await db.prepare('SELECT version,payload FROM journals WHERE owner=?').bind(uid).first();
    return reply(200,JSON.stringify(r?{version:r.version,data:JSON.parse(r.payload)}:{version:0,data:{}}));
  }
  let data,version;
  try{
    const body=await request.json();
    ({data,version}=body);
    if(!only(body,'data version')||!Number.isSafeInteger(version)||version<0||!data||typeof data!=='object'||Array.isArray(data)||!valid(data,catalog))return reply(400);
  }catch{return reply(400)}
  const raw=JSON.stringify(data);
  const r=version===0?await db.prepare('INSERT OR IGNORE INTO journals SELECT ?,1,? WHERE NOT EXISTS (SELECT 1 FROM reader_resets WHERE owner=? AND cutoff>=?)').bind(uid,raw,uid,authTime).run():
    await db.prepare('UPDATE journals SET version=version+1,payload=? WHERE owner=? AND version=? AND NOT EXISTS (SELECT 1 FROM reader_resets WHERE owner=? AND cutoff>=?)').bind(raw,uid,version,uid,authTime).run();
  return r.meta.changes===1?reply(200,JSON.stringify({version:version+1})):reply(409);
}

// Staging-only reader lease. Installation IDs are random browser labels, never login credentials.
export async function lease(db,owner,installation,open){
  if(!db||!uuid(installation))return false;
  if(open)await db.prepare('INSERT OR IGNORE INTO browsers(owner,installation) SELECT ?,? WHERE (SELECT count(*) FROM browsers WHERE owner=?)<2').bind(owner,installation,owner).run();
  const sql=open?
    'UPDATE browsers SET expires=unixepoch()+90 WHERE owner=? AND installation=? AND NOT EXISTS (SELECT 1 FROM browsers WHERE owner=? AND installation<>? AND expires>unixepoch())':
    'UPDATE browsers SET expires=unixepoch()+90 WHERE owner=? AND installation=? AND expires>unixepoch()';
  const r=await db.prepare(sql).bind(...(open?[owner,installation,owner,installation]:[owner,installation])).run();
  return r.meta.changes===1;
}

// Staging only. Keep registration and heartbeat expiry separate from the
// overlap deadline. D1 batches serialize simultaneous starts for one owner.
export const overlapSchema=`CREATE TABLE IF NOT EXISTS reader_overlap (
  owner TEXT PRIMARY KEY, older TEXT NOT NULL, newer TEXT NOT NULL, deadline INTEGER NOT NULL
)`;
// Keep presence and revocation checks without a browser cap or overlap clock.
export async function unrestrictedLease(db,owner,installation,open){
  if(!db||!uuid(installation))return 'denied';
  if(open){
    await db.batch([
      db.prepare('DELETE FROM browsers WHERE owner=? AND expires<=unixepoch()').bind(owner),
      db.prepare('INSERT OR REPLACE INTO browsers VALUES (?,?,unixepoch()+90)').bind(owner,installation)
    ]);
    return 'allowed';
  }
  const result=await db.prepare('UPDATE browsers SET expires=unixepoch()+90 WHERE owner=? AND installation=? AND expires>unixepoch()').bind(owner,installation).run();
  return result.meta.changes===1?'allowed':'denied';
}

export async function dualLease(db,owner,installation,open){
  if(!db||!uuid(installation))return 'denied';
  const q=(sql,...args)=>db.prepare(sql).bind(owner,...args);
  const queries=[];
  if(open)queries.push(q('INSERT OR IGNORE INTO browsers(owner,installation) SELECT ?,? WHERE (SELECT count(*) FROM browsers WHERE owner=?)<2',installation,owner));
  // Expire the older lease even if the newer browser checks in first.
  queries.push(q(`UPDATE browsers SET expires=0 WHERE owner=?1 AND installation IN
    (SELECT older FROM reader_overlap WHERE owner=?1 AND deadline<=unixepoch()
      AND (SELECT count(*) FROM browsers WHERE owner=?1 AND expires>=deadline)=2)`));
  // Keep a timed-out browser blocked until the continuing reader releases
  // or goes idle. Before cutoff, either idle device ends the overlap.
  queries.push(q(`DELETE FROM reader_overlap WHERE owner=?1 AND
    (NOT EXISTS(SELECT 1 FROM browsers WHERE owner=?1 AND installation=newer AND expires>unixepoch())
    OR NOT EXISTS(SELECT 1 FROM browsers WHERE owner=?1 AND installation=older AND (expires>unixepoch() OR expires=0)))`));
  if(open)queries.push(q(`INSERT OR IGNORE INTO reader_overlap(owner,older,newer,deadline)
    SELECT ?1,installation,?2,unixepoch()+1800 FROM browsers
    WHERE owner=?1 AND installation<>?2 AND expires>unixepoch()
    AND EXISTS(SELECT 1 FROM browsers WHERE owner=?1 AND installation=?2)`,installation));
  queries.push(q(`UPDATE browsers SET expires=unixepoch()+90 WHERE owner=?1 AND installation=?2
    AND (?3=1 OR expires>unixepoch()) AND NOT EXISTS
    (SELECT 1 FROM reader_overlap WHERE owner=?1 AND older=?2 AND deadline<=unixepoch())`,installation,open?1:0));
  queries.push(q(`SELECT deadline-unixepoch() AS remaining FROM reader_overlap WHERE owner=? AND older=?`,installation));
  const results=await db.batch(queries);
  const remaining=results.at(-1).results[0]?.remaining;
  if(remaining<=0)return 'ended';
  return results.at(-2).meta.changes===1?'allowed':'denied';
}
