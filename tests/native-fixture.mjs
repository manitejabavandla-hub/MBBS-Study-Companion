// Synthetic identity fixture for loopback browser tests ONLY. Never deploy.
import {buildServer} from "../gateway/http.mjs";
import {sessions} from "../gateway/sessions.mjs";
import {loadNative} from "../gateway/native.mjs";
import {betaGrants} from "../gateway/beta-grants.mjs";
import {createInterface} from "node:readline";
import {testSubscriptions} from "../gateway/test-subscriptions.mjs";
if(process.env.MBBS_NATIVE_FIXTURE!=="1"||!process.env.NATIVE_READER_ROOT)throw Error("Explicit local fixture required");
const origin="http://127.0.0.1:8814";
const db=sessions(":memory:");
const native=process.env.MBBS_SUBJECT_FIXTURE==="1"?
  (await import("./subject-fixture.mjs")).fixture(process.env.NATIVE_READER_ROOT):
  loadNative(process.env.NATIVE_READER_ROOT);
const membership=process.env.MBBS_MEMBERSHIP_FIXTURE==="1"?testSubscriptions(":memory:"):null;
if(membership){
  membership.bind("synthetic-contract","test-other","all");
  let seq=0;
  const change=command=>{
    const status=command==="expire"?"active":command;
    membership.apply({eventId:"synthetic-event-"+(++seq),contract:"synthetic-contract",seq,status,validUntil:command==="expire"?Date.now()-1:Date.now()+3600000});
  };
  change("active");
  // Only the parent test process can send events over its private stdin pipe.
  // No HTTP route (including loopback) can create or mutate a grant.
  createInterface({input:process.stdin}).on("line",command=>{
    if(!["expire","revoked","refunded","active"].includes(command))throw Error("Unknown synthetic event");
    change(command);
    process.stdout.write("applied\n");
  });
}
const beta=process.env.MBBS_BETA_FIXTURE==="1"?betaGrants(":memory:",["surgery"]):null;
const server=buildServer({origin,local:true,db,native,adminUid:"test-owner",
  testBeta:beta?{store:beta,targetExists:uid=>["test-student","test-other"].includes(uid)}:null,
  testMembership:membership?{lookup:uid=>membership.lookup(uid)}:null,
  verify:async token=>["test-student","test-other","test-owner","old-owner"].includes(token)?{
    uid:token==="old-owner"?"test-owner":token,email_verified:true,auth_time:Math.floor(Date.now()/1000)-(token==="old-owner"?301:0),firebase:{sign_in_provider:"password"}}:null,
  stillValid:async()=>true});
server.listen(8814,"127.0.0.1");
