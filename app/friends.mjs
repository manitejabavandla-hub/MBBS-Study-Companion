// Optional staging feature. A shared invitation reveals only the chosen aliases.
export async function friends(request,db,owner,reply){
  const input=await request.json().catch(()=>null);
  if(!input||typeof input!=='object')return reply(400);
  const {action,id,alias}=input;
  const send=value=>reply(200,JSON.stringify(value));
  const sql=(query,...args)=>db.prepare(query).bind(...args);
  if(action==='list'){
    const {results}=await sql(`SELECT id, CASE WHEN sender=? THEN recipient_alias ELSE sender_alias END AS alias,
      CASE WHEN accepted=1 THEN 'friend' WHEN sender=? THEN 'incoming' ELSE 'sent' END AS state
      FROM friendships WHERE (sender=? OR recipient=?) AND recipient IS NOT NULL AND
      (accepted=1 OR expires>unixepoch()) ORDER BY accepted,id LIMIT 100`,owner,owner,owner,owner).all();
    return send({items:results});
  }
  if(action==='invite'||action==='join'){
    if(typeof alias!=='string'||!/^([\p{L}\p{N}][\p{L}\p{M}\p{N} ._-]{0,29})$/u.test(alias))return reply(400);
  }
  if(action==='invite'){
    const code=crypto.randomUUID();
    await db.batch([
      sql('DELETE FROM friendships WHERE sender=? AND recipient IS NULL',owner),
      sql('DELETE FROM friendships WHERE accepted=0 AND expires<=unixepoch() AND (sender=? OR recipient=?)',owner,owner),
      sql('INSERT INTO friendships(id,sender,sender_alias,expires) VALUES(?,?,?,unixepoch()+86400)',code,owner,alias)
    ]);
    return send({code});
  }
  if(typeof id!=='string'||!/^[-a-f0-9]{36}$/.test(id))return reply(400);
  let stmt;
  if(action==='join')stmt=sql(`UPDATE friendships SET recipient=?,recipient_alias=? WHERE id=? AND sender<>?
    AND recipient IS NULL AND expires>unixepoch() AND NOT EXISTS
    (SELECT 1 FROM friendships f WHERE ((f.sender=friendships.sender AND f.recipient=?) OR
     (f.recipient=friendships.sender AND f.sender=?)) AND (f.accepted=1 OR f.expires>unixepoch()))`,owner,alias,id,owner,owner,owner);
  else if(action==='accept')stmt=sql('UPDATE friendships SET accepted=1 WHERE id=? AND sender=? AND recipient IS NOT NULL AND accepted=0 AND expires>unixepoch()',id,owner);
  else if(action==='remove')stmt=sql('DELETE FROM friendships WHERE id=? AND (sender=? OR recipient=?)',id,owner,owner);
  else return reply(400);
  return (await stmt.run()).meta.changes===1?send({ok:true}):reply(409);
}
