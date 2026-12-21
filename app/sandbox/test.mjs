import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes,createHmac} from 'node:crypto';
import {sandbox} from './server.mjs';

async function setup(t){
  const key=randomBytes(32);
  let now=Date.now();
  const server=sandbox({key,clock:()=>now});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>server.close());
  const base='http://127.0.0.1:'+server.address().port;
  const call=async(path,status,body,cookie='',headers={})=>{
    const r=await fetch(base+path,{method:body?'POST':'GET',headers:{origin:base,cookie,'content-type':'application/json',...headers},body:body&&JSON.stringify(body)});
    assert.equal(r.status,status,path);
    assert.equal(r.headers.get('cache-control'),'no-store');
    const session=r.headers.get('set-cookie');
    if(session) assert.match(session,/HttpOnly; SameSite=Strict/);
    return {cookie:session?.split(';')[0],data:await r.json()};
  };
  const hook=(payload,status,raw=JSON.stringify(payload))=>call('/webhook',status,payload,'',{
    'x-razorpay-signature':createHmac('sha256',key).update(raw).digest('hex')
  });
  return {call,hook,expire:()=>now+=3600001,base};
}
const alice={username:'alice',password:randomBytes(16).toString('hex')};
const bob={...alice,username:'bob'};
test('local UI, credentials, origin checks, session revocation and expiry',async t=>{
  const {base,call,expire}=await setup(t);
  for(const path of ['/','/account.js','/app.css']) assert.equal((await fetch(base+path)).status,200);
  await call('/server.mjs',404);
  await call('/register',403,alice,'',{origin:'https://example.org'});
  await call('/register',400,{...alice,password:'x'});
  const {cookie}=await call('/register',200,alice);
  await call('/register',409,alice);
  await call('/login',401,{...alice,password:alice.password+'x'});
  await call('/logout',200,{},cookie);
  await call('/order',401,{},cookie);
  const login=await call('/login',200,alice);
  assert.notEqual(login.cookie,cookie);
  expire();
  await call('/order',401,{},login.cookie);
});
test('signed fixture, wrong amount, wrong currency, status, duplicates and isolation',async t=>{
  const {call,hook}=await setup(t);
  const a=(await call('/register',200,alice)).cookie;
  const b=(await call('/register',200,bob)).cookie;
  await call('/private',403);
  await call('/private',403,null,a);
  const order=(await call('/order',200,{amount:1},a)).data;
  assert.equal(order.amount,100);
  const other=(await call('/order',200,{},b)).data;
  await call('/simulate',403,order,b);
  const entity={id:'pay_sim_'+randomBytes(32).toString('hex'),order_id:order.id,amount:100,currency:'INR',status:'captured',captured:true};
  const event=changes=>({event:'payment.captured',payload:{payment:{entity:{...entity,...changes}}}});
  await call('/webhook',403,event());
  await hook(event(),403,'changed');
  for(const change of [{amount:1},{currency:'USD'},{status:'authorized'},{captured:false},{order_id:'order_sim_'+'0'.repeat(64)}]) await hook(event(change),400);
  await call('/private',403,null,a);
  await hook(event(),200);
  await hook(event(),200);
  await hook(event({order_id:other.id}),409);
  await call('/private',200,null,a);
  await call('/private',403,null,b);
  await call('/simulate',200,other,b);
  await call('/private',200,null,b);
});
