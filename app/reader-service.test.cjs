const test=require('node:test'),assert=require('node:assert/strict');
const origin='https://reader.example',project='mbbs-study-companion',now=Math.floor(Date.now()/1000);
const claims={aud:project,iss:'https://securetoken.google.com/'+project,sub:'student',email_verified:true,
  firebase:{sign_in_provider:'password'},iat:now,auth_time:now,exp:now+3600};
const student={localId:'student',validSince:String(now-10),emailVerified:true};
const page='pages/category.json',pack={catalog:{chapters:['one']},pages:{[page]:'private answer'},apiKey:'fixture'};
async function read(key,options={}){
  const {serve}=await import('./reader-service.mjs');
  const token='test.'+Buffer.from(JSON.stringify({...claims,...options.claim})).toString('base64url')+'.fixture';
  const req=new Request(origin+'/reader/'+key,{method:options.method||'POST',headers:{
    origin:options.origin||origin,authorization:options.anonymous?'':'Bearer '+token}});
  const result=await serve(req,{},pack,async(url,init)=>{
    assert.equal(url,'https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=fixture');
    assert.equal(JSON.parse(init.body).idToken,token);
    return Response.json({users:[{...student,...options.user}]},{status:options.status||200});
  });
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
