// All test traffic is hardwired to loopback. Only generated demo identities.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
const auth='http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:';
const base='http://127.0.0.1:8080/v1/projects/demo-mbbs-local/databases/(default)/documents/';
async function student(){
  const user={email:randomUUID()+'@example.invalid',password:randomUUID(),returnSecureToken:true};
  const created=await fetch(auth+'signUp?key=fake-key',{method:'POST',body:JSON.stringify(user),headers:{'Content-Type':'application/json'}});
  assert.equal(created.status,200);
  const {localId}=await created.json();
  const verified=await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/demo-mbbs-local/accounts:update',{
    method:'POST',headers:{Authorization:'Bearer owner','Content-Type':'application/json'},body:JSON.stringify({localId,emailVerified:true})});
  assert.equal(verified.status,200);
  const login=await fetch(auth+'signInWithPassword?key=fake-key',{method:'POST',body:JSON.stringify(user),headers:{'Content-Type':'application/json'}});
  assert.equal(login.status,200);
  return login.json();
}
const a=await student(),b=await student();
const role='mbbsAdmins/'+a.localId;
const call=(user,path,method='GET',body)=>fetch(base+path,{method,headers:{'Content-Type':'application/json',...(user?{authorization:'Bearer '+user.idToken}:{})},body:body&&JSON.stringify(body)});
const fields={fields:{enabled:{booleanValue:true}}};
const owner={idToken:'owner'};
for(const prefix of ['mbbsTestProfiles/','mbbsAnnotationBackups/']){
  const path=prefix+b.localId;
  assert.equal((await call(owner,path,'PATCH',fields)).status,200);
  assert.equal((await call(b,path)).status,200);
  for(const user of [null,a]){
    for(const method of ['GET','PATCH','DELETE'])assert.equal((await call(user,path,method,method==='PATCH'?fields:null)).status,403);
    assert.equal((await call(user,prefix.slice(0,-1)+'?pageSize=5')).status,403);
  }
}
for(const path of [role,'subscriptions/'+a.localId,'entitlements/'+a.localId,'notes/one','mbbsTestProfiles/'+a.localId+'/private/nested']){
  assert.equal((await call(a,path,'PATCH',fields)).status,403);
  assert.equal((await call(a,path,'DELETE')).status,403);
}
assert.equal((await call(owner,role,'PATCH',fields)).status,200);
assert.equal((await call(a,'mbbsTestProfiles/'+b.localId)).status,403);
console.log('PASS owner read, cross-account, list, roles, nested, grants, content and entitlement denials');
const bucket='http://127.0.0.1:9199/v0/b/demo-mbbs-local.appspot.com/o';
for(const u of [null,a]){
  const headers=u?{authorization:'Firebase '+u.idToken}:{};
  for(const [path,method] of [['','GET'],['/sample','GET'],['?name=sample&uploadType=media','POST']]){
    const res=await fetch(bucket+path,{method,headers,body:method==='POST'?'demo':undefined});
    assert.ok([401,403].includes(res.status),method+' storage denial, got '+res.status);
  }
}
console.log('PASS Storage denies anonymous and signed-in read/list/upload');
