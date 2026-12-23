const test=require('node:test'),assert=require('node:assert/strict');
const origin='https://reader.example',project='mbbs-study-companion',now=Math.floor(Date.now()/1000);
const claims={aud:project,iss:'https://securetoken.google.com/'+project,sub:'student',email_verified:true,
  firebase:{sign_in_provider:'password'},iat:now,auth_time:now,exp:now+3600};
const student={localId:'student',validSince:String(now-10),emailVerified:true};
const page='pages/category.json',pack={catalog:{chapters:['one']},pages:{[page]:'private answer'},apiKey:'fixture'};
async function read(key,options={}){
  const {serve}=await import('./reader-service.mjs');
  const token='test.'+Buffer.from(JSON.stringify({...claims,...options.claim})).toString('base64url')+'.fixture';
  const body=options.body?JSON.stringify(options.body):undefined;
  const req=new Request(origin+'/reader/'+key,{method:options.method||'POST',body,headers:{...(body?{'content-type':'application/json','content-length':String(Buffer.byteLength(body))}:{}),
    'cf-connecting-ip':'192.0.2.1',origin:options.origin||origin,authorization:options.anonymous?'':'Bearer '+token}});
  const limits={READER_ORIGIN:origin,LOOKUP_LIMIT:{limit:async()=>({success:true})},STUDENT_LIMIT:{limit:async()=>({success:true})}};
  const result=await serve(req,{...limits,...options.env},options.pack||pack,async(url,init)=>{
    options.onLookup?.();
    assert.equal(url,'https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=fixture');
    assert.equal(JSON.parse(init.body).idToken,token);
    return Response.json({users:[{...student,...options.user}]},{status:options.status||200});
  });
  assert.equal(result.headers.get('strict-transport-security'),'max-age=31536000');
  assert.equal(result.headers.get('cache-control'),'private, no-store');
  assert.equal(result.headers.get('access-control-allow-origin'),null);
  if(!result.ok)assert.equal(await result.text(),'');
  return result;
}
test('verified readers get only the requested resource',async()=>{
  assert.deepEqual(await (await read('open')).json(),pack.catalog);
  assert.equal(await (await read(page,{claim:{firebase:{sign_in_provider:'google.com'}}})).text(),'private answer');
  assert.equal((await read('pulse')).status,204);
  assert.equal((await read('pages/missing')).status,404);
});
test('anonymous, unverified, revoked, disabled, expired, unrelated and unavailable accounts fail closed',async()=>{
  for(const key of ['open',page,'pulse']){
    for(const options of [{anonymous:true},{status:400},{user:{disabled:true}},{user:{emailVerified:false}},
      {user:{validSince:String(now+1)}},{claim:{exp:now}},{claim:{aud:'other'}},{claim:{sub:'different'}},
      {claim:{email_verified:false}},{claim:{firebase:{sign_in_provider:'anonymous'}}}]){
      assert.equal((await read(key,options)).status,401);
    }
    assert.equal((await read(key,{status:500})).status,503);
    assert.equal((await read(key,{method:'GET'})).status,405);
    assert.equal((await read(key,{origin:'https://other.example'})).status,403);
    assert.equal((await read(key+'?debug')).status,403);
  }
});
test('trusted host, pre-lookup and per-student limits fail closed',async()=>{
  let n=0;
  const onLookup=()=>n++;
  const deny={limit:async()=>({success:false})};
  for(const [env,status] of [[{READER_ORIGIN:'https://wrong.example'},403],[{LOOKUP_LIMIT:null},503],[{LOOKUP_LIMIT:deny},429]]){
    assert.equal((await read('open',{env,onLookup})).status,status);
  }
  assert.equal(n,0);
  const res=await read(page,{env:{STUDENT_LIMIT:deny},onLookup});
  assert.equal(res.status,429);assert.equal(n,1);
  assert.equal(res.headers.get('retry-after'),'60');
});
test('static assets receive no student headers and enforce privacy even without _headers',async()=>{
  const {serve}=await import('./reader-service.mjs');
  const req=new Request(origin+'/app/',{headers:{authorization:'test',cookie:'test'}});
  const env={READER_ORIGIN:origin,ASSETS:{fetch:async r=>{
    assert.equal(r.headers.has('authorization'),false);
    assert.equal(r.headers.has('cookie'),false);
    return new Response('static',{headers:{'Access-Control-Allow-Origin':'*','Set-Cookie':'test'}});
  }}};
  const result=await serve(req,env,pack);
  assert.equal(result.status,200);
  for(const header of ['access-control-allow-origin','set-cookie'])assert.equal(result.headers.get(header),null);
  for(const header of ['strict-transport-security','permissions-policy','referrer-policy','x-frame-options','x-content-type-options'])assert.ok(result.headers.has(header));
  assert.match(result.headers.get('content-security-policy'),/frame-ancestors 'none'/);
  assert.match(result.headers.get('cache-control'),/no-store/);
});

test('pilot progress isolation, concurrency, role rejection, aggregate gates and deletion',async()=>{
  const {DatabaseSync}=require('node:sqlite');
  const db=new DatabaseSync(':memory:');
  db.exec(require('node:fs').readFileSync(__dirname+'/study.sql','utf8'));
  const env={STUDY_PILOT:'enabled',FOUNDER_UID:'founder',STUDY_DB:{prepare(sql){
    const s=db.prepare(sql);
    return {first:()=>s.get(),bind:(...args)=>({first:()=>s.get(...args),run:()=>({meta:s.run(...args)})})};
  }}};
  const send=(path,opts={})=>read(path,{env,pack:{...pack,catalog:{chapters:[{groups:[{ids:['q']}]}]}},...opts});
  const body={version:0,data:{'complete-v1-q':'1','review-q':'1:20815'}};
  assert.equal((await send('progress',{anonymous:true})).status,401);
  for(const k of ['admin','premium','__proto__','review-z','complete-v1-other']){
    assert.equal((await send('save-progress',{body:{version:0,data:{[k]:'1'}}})).status,400);
  }
  assert.equal((await send('save-progress',{body})).status,200);
  assert.equal((await send('save-progress',{body})).status,409);
  const other={user:{localId:'founder'},claim:{sub:'founder'}};
  assert.deepEqual(await (await send('progress',other)).json(),{version:0,data:{}});
  assert.equal((await send('save-progress',{...other,body:{...body,version:1}})).status,409);
  assert.equal((await send('overview')).status,403);
  assert.equal((await send('overview',other)).status,403);
  other.claim.firebase={sign_in_provider:'password',sign_in_second_factor:'totp'};
  assert.deepEqual(await (await send('overview',other)).json(),{limited:true});
  for(let i=1;i<=4;i++){
    const sub='other'+i;
    assert.equal((await send('save-progress',{user:{localId:sub},claim:{sub},body})).status,200);
  }
  assert.deepEqual(await (await send('overview',other)).json(),{profiles:5,finished:5,weekly:5});
  assert.equal((await send('overview',{user:{...other.user,validSince:String(now-600)},claim:{...other.claim,auth_time:now-400}})).status,403);
  assert.deepEqual((await (await send('progress')).json()).data,body.data);
  assert.equal((await send('erase-progress')).status,204);
  assert.deepEqual((await (await send('progress')).json()).data,{});
  db.close();
});
