// Local-only fixture. No student content, network identity lookup or production bindings.
const {Miniflare,convertV4MiniflareOptions}=require('miniflare');
const fs=require('node:fs'),assert=require('node:assert/strict');
const origin='https://reader.example';
const content=`import {serve} from './reader-service.mjs';
const pack={apiKey:'demo',catalog:{chapters:[{groups:[{ids:['q']}]}]},pages:{'pages/test.json':'fixture'}};
const limiter={limit:async()=>({success:true})};
export default {async fetch(req,env){
  const demo=async(url,init)=>{
    const {idToken}=JSON.parse(init.body);
    const localId=idToken.split('.')[0];
    if(!['one','two'].includes(localId))return new Response(null,{status:401});
    return Response.json({users:[{localId,emailVerified:true,validSince:'1'}]});
  };
  return serve(req,{...env,READER_ORIGIN:'https://reader.example',STUDY_PILOT:'enabled',
    READER_LEASES:'enabled',LOOKUP_LIMIT:limiter,STUDENT_LIMIT:limiter},pack,demo);
}};`;
async function run(){
  const mf=new Miniflare(convertV4MiniflareOptions({host:'127.0.0.1',port:0,workers:[{name:'pilot',compatibilityDate:'2025-04-01',
    modulesRoot:__dirname,modules:[{type:'ESModule',path:__dirname+'/fixture.mjs',contents:content},
      ...['reader-service','identity','study-service','journal'].map(name=>({type:'ESModule',path:__dirname+'/'+name+'.mjs'}))],
    d1Databases:['STUDY_DB','RESTORE_DB']}]}));
  try{
    const db=await mf.getD1Database('STUDY_DB');
    const schema=fs.readFileSync(__dirname+'/study.sql','utf8').replace(/^--.*$/gm,'').replace(/\s+/g,' ');
    for(const stmt of schema.split(';'))if(stmt.trim())await db.prepare(stmt).run();
    let signedIn=Math.floor(Date.now()/1000);
    async function call(uid,slot,key,payload){
      const auth_time=signedIn;
      const claims={aud:'mbbs-study-companion',iss:'https://securetoken.google.com/mbbs-study-companion',sub:uid,
        auth_time,iat:auth_time,exp:auth_time+600,email_verified:true,firebase:{sign_in_provider:'password'}};
      const headers={origin,'x-installation':slot,'cf-connecting-ip':'192.0.2.1',
        authorization:'Bearer '+uid+'.'+Buffer.from(JSON.stringify(claims)).toString('base64url')+'.test'};
      const body=payload?JSON.stringify(payload):undefined;
      if(body)headers['content-type']='application/json';
      return mf.dispatchFetch(origin+'/reader/'+key,{method:'POST',headers,body});
    }
    const a=crypto.randomUUID(),b=crypto.randomUUID(),c=crypto.randomUUID();
    const status=async(p,n)=>assert.equal((await p).status,n);
    await status(call('bad',a,'open'),401);
    await status(call('one',a,'open'),200);
    await status(call('one',b,'open'),403);
    await status(call('two',c,'open'),200);
    const payload={version:0,data:{'bookmark-q':'1'}};
    await status(call('one',a,'save-progress',payload),200);
    await status(call('one',a,'save-progress',payload),409);
    const note={id:a,version:b,style:'under',start:0,quote:'fixture',left:'',right:'',body:'demo',lines:[]};
    const journal={version:0,data:{'ink-v1-q':JSON.stringify([note])}};
    await status(call('one',a,'save-journal',journal),200);
    assert.deepEqual((await (await call('two',c,'journal')).json()).data,{});
    await status(call('one',a,'release-browser'),204);
    await status(call('one',b,'open'),200);
    await status(call('one',a,'pages/test.json'),403);
    assert.deepEqual((await (await call('one',b,'journal')).json()).data,journal.data);
    // Copy synthetic progress and notebook to a different empty emulator database.
    // No installation slots, credentials or production data are exported.
    const restore=await mf.getD1Database('RESTORE_DB');
    for(const stmt of schema.split(';'))if(stmt.trim())await restore.prepare(stmt).run();
    const snapshot=await db.batch(['progress','journals'].map(t=>db.prepare('SELECT * FROM '+t+' WHERE owner=?').bind('one')));
    const [p,j]=snapshot.map(r=>r.results[0]);
    await restore.batch([
      restore.prepare('INSERT INTO progress VALUES (?,?,?,?,?)').bind(p.owner,p.version,p.payload,p.finished,p.updated),
      restore.prepare('INSERT INTO journals VALUES (?,?,?)').bind(j.owner,j.version,j.payload)
    ]);
    assert.deepEqual(JSON.parse((await restore.prepare('SELECT payload FROM progress').first()).payload),payload.data);
    assert.deepEqual(JSON.parse((await restore.prepare('SELECT payload FROM journals').first()).payload),journal.data);
    assert.equal(await restore.prepare('SELECT * FROM browsers').first(),null);
    console.log('PASS isolated synthetic D1 profile restore');
    await status(call('one',b,'reset-browsers'),204);
    await status(call('one',a,'open'),401);
    await status(call('two',c,'pulse'),204);
    await new Promise(r=>setTimeout(r,1100));
    signedIn=Math.floor(Date.now()/1000);
    await status(call('one',b,'open'),200);
    assert.deepEqual((await (await call('one',b,'journal')).json()).data,journal.data);
    await status(call('one',b,'erase-progress'),204);
    await status(call('one',b,'open'),401);
    await new Promise(r=>setTimeout(r,1100));
    signedIn=Math.floor(Date.now()/1000);
    await status(call('one',b,'open'),200);
    assert.deepEqual((await (await call('one',b,'journal')).json()).data,{});
    console.log('PASS local Worker + D1: identity fixture, isolation, stale writes, lease transfer, deletion');
  }finally{await mf.dispose()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
