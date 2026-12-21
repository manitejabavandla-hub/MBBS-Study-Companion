// Synthetic identity fixture for loopback browser tests ONLY. Never deploy.
import {buildServer} from "../gateway/http.mjs";
import {sessions} from "../gateway/sessions.mjs";
import {loadNative} from "../gateway/native.mjs";
if(process.env.MBBS_NATIVE_FIXTURE!=="1"||!process.env.NATIVE_READER_ROOT)throw Error("Explicit local fixture required");
const origin="http://127.0.0.1:8814";
const db=sessions(":memory:"),native=loadNative(process.env.NATIVE_READER_ROOT);
const server=buildServer({origin,local:true,db,native,adminUid:"test-owner",
  verify:async token=>["test-student","test-other","test-owner"].includes(token)?{
    uid:token,email_verified:true,auth_time:Math.floor(Date.now()/1000),firebase:{sign_in_provider:"password"}}:null,
  stillValid:async()=>true});
server.listen(8814,"127.0.0.1");
