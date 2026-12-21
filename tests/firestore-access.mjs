// Disposable identities exist only in the two loopback emulators.
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
const signup = await fetch("http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake-key", {
  method:"POST", headers:{"Content-Type":"application/json"},
  body:JSON.stringify({email:randomUUID()+"@example.invalid",password:randomUUID(),returnSecureToken:true})
});
assert.equal(signup.status,200);
const {idToken,localId} = await signup.json();
assert.ok(idToken && localId);
for (const token of [null,idToken]) {
  for (const path of ["mbbsAdmins/","mbbsTestProfiles/","mbbsAnnotationBackups/","notes/"]) {
    const res = await fetch("http://127.0.0.1:8080/v1/projects/demo-mbbs-local/databases/(default)/documents/"+path+localId,
      {headers:token?{Authorization:"Bearer "+token}:{}});
    assert.equal(res.status,403,path);
  }
}
console.log("PASS signed-out and unverified requests denied on roles, profiles, backups and notes");
