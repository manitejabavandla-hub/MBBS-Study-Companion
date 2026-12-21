// Disposable local test service. No external connections, credentials or real products.
import {DatabaseSync} from 'node:sqlite';
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {createHmac,createHash,randomBytes,scrypt,timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';
import {pathToFileURL} from 'node:url';

const file = name => readFileSync(new URL(name,import.meta.url));
const derive = promisify(scrypt);
const random = () => randomBytes(32).toString('hex');
const hash = token => createHash('sha256').update(token).digest('hex');
const fail = status => {throw Object.assign(new Error('Request rejected'),{status})};

export function sandbox({clock=Date.now,key=randomBytes(32)}={}){
  const db = new DatabaseSync(':memory:');
  db.exec(file('schema.sql').toString());
  const sql = query => db.prepare(query);
  const sign = raw => createHmac('sha256',key).update(raw).digest();
  function capture(raw,signature){
    if(!/^[a-f0-9]{64}$/.test(signature)||!timingSafeEqual(sign(raw),Buffer.from(signature,'hex'))) fail(403);
    const event=JSON.parse(raw);
    const p=event?.payload?.payment?.entity;
    if(event?.event!=='payment.captured'||p?.status!=='captured'||p.captured!==true||
       typeof p.id!=='string'||!/^pay_sim_[a-f0-9]{64}$/.test(p.id)||
       typeof p.order_id!=='string'||!/^order_sim_[a-f0-9]{64}$/.test(p.order_id)) fail(400);
    const order=sql('SELECT * FROM orders WHERE id=?').get(p.order_id);
    if(!order||order.amount!==p.amount||order.currency!==p.currency) fail(400);
    if(order.payment===p.id) return;
    if(order.payment||sql('SELECT 1 FROM orders WHERE payment=?').get(p.id)) fail(409);
    sql('UPDATE orders SET payment=? WHERE id=? AND payment IS NULL').run(p.id,p.order_id);
  }
  let until=0,attempts=0,busy=0;
  const server=createServer(async(req,res)=>{
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    const send = data=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(data))};
    try{
      const host='127.0.0.1:'+server.address().port;
      if(req.headers.host!==host) fail(403);
      const path=req.url;
      const assets=new Map([['/',['index.html','text/html']],['/account.js',['account.js','text/javascript']],['/app.css',['../app.css','text/css']]]);
      if(req.method==='GET'&&assets.has(path)){
        const [name,type]=assets.get(path);
        res.setHeader('Content-Type',type+'; charset=utf-8');
        return res.end(file(name));
      }
      const now=clock();
      const token=/(?:^|; *)mbbs_local=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie||'')?.[1]||'';
      sql('DELETE FROM sessions WHERE expires<=?').run(now);
      const user=sql('SELECT id,username FROM students JOIN sessions ON student=id WHERE token_hash=?').get(hash(token));
      const granted=()=>!!sql('SELECT 1 FROM access WHERE student=?').get(user.id);
      if(req.method==='GET'){
        if(path==='/me') return send(user?{username:user.username,access:granted()}:{});
        if(path!=='/private') fail(404);
        if(!user||!granted()) fail(403);
        return send({text:'Sandbox access confirmed. This is a test resource only.'});
      }
      if(req.method!=='POST'||req.headers['content-type']!=='application/json') fail(400);
      if(path!=='/webhook'&&req.headers.origin!=='http://'+host) fail(403);
      if(Number(req.headers['content-length'])>8192) fail(413);
      let size=0;
      const chunks=[];
      for await(const chunk of req){
        size+=chunk.length;
        if(size>8192) fail(413);
        chunks.push(chunk);
      }
      const raw=Buffer.concat(chunks);
      if(path==='/webhook'){
        capture(raw,req.headers['x-razorpay-signature']||'');
        return send({accepted:true});
      }
      const body=JSON.parse(raw);
      if(path==='/register'||path==='/login'){
        if(now>=until){until=now+60000;attempts=0}
        if(++attempts>12||busy>=2) fail(429);
        const {username,password}=body||{};
        if(typeof username!=='string'||!/^[a-z0-9_]{3,24}$/.test(username)||
           typeof password!=='string'||password.length<12||password.length>128) fail(400);
        const row=sql('SELECT * FROM students WHERE username=?').get(username);
        const salt=row?.salt||randomBytes(16);
        let digest;
        busy++;
        try{digest=await derive(password,salt,32,{N:32768,r:8,p:3,maxmem:64*1024*1024})}
        finally{busy--}
        let id=row?.id;
        if(path==='/register'){
          const result=sql('INSERT OR IGNORE INTO students(username,salt,digest) VALUES(?,?,?)').run(username,salt,digest);
          if(!result.changes) fail(409);
          id=result.lastInsertRowid;
        } else if(!row||!timingSafeEqual(row.digest,digest)) fail(401);
        const fresh=random();
        sql('DELETE FROM sessions WHERE token_hash=?').run(hash(token));
        sql('INSERT INTO sessions VALUES(?,?,?)').run(hash(fresh),id,now+3600000);
        res.setHeader('Set-Cookie','mbbs_local='+fresh+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=3600');
        return send({ok:true});
      }
      if(!user) fail(401);
      if(path==='/logout'){
        sql('DELETE FROM sessions WHERE token_hash=?').run(hash(token));
        res.setHeader('Set-Cookie','mbbs_local=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');
        return send({ok:true});
      }
      if(path==='/order'){
        sql("INSERT OR IGNORE INTO orders VALUES(?,?,100,'INR',NULL)").run('order_sim_'+random(),user.id);
        return send(sql('SELECT id,amount,currency FROM orders WHERE student=?').get(user.id));
      }
      if(path==='/simulate'){
        // Intentionally available only in this offline simulator. No provider call.
        const order=sql('SELECT * FROM orders WHERE student=?').get(user.id);
        if(!order||order.id!==body?.id) fail(403);
        const payload=Buffer.from(JSON.stringify({event:'payment.captured',payload:{payment:{entity:{
          id:order.payment||'pay_sim_'+random(),order_id:order.id,amount:order.amount,
          currency:order.currency,status:'captured',captured:true
        }}}}));
        capture(payload,sign(payload).toString('hex'));
        return send({ok:true});
      }
      fail(404);
    }catch(e){
      res.statusCode=e.status||(e instanceof SyntaxError?400:500);
      send({error:'Request rejected'});
    }
  });
  server.on('close',()=>db.close());
  return server;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  sandbox().listen(4179,'127.0.0.1',()=>console.log('Local simulation only http://127.0.0.1:4179'));
}
