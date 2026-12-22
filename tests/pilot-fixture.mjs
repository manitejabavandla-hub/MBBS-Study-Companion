// Wrangler local entrypoint only. The deployable Worker never imports this file.
// Refuse non-loopback hosts, intercept Firebase entirely, use throwaway identities.
import {serve} from "../gateway/pilot/service.mjs";
import {bundle} from "../gateway/pilot/generated.mjs";
export {PilotAccount} from "../gateway/pilot/worker.mjs";
const origin="https://127.0.0.1:8822";
export default {async fetch(request,env){
  if(new URL(request.url).origin!==origin||env.PILOT_ORIGIN||env.PILOT_UIDS)return new Response(null,{status:403});
  const upstream=async(url,options)=>{
    if(new URL(url).hostname!=="identitytoolkit.googleapis.com")throw Error("Unexpected service");
    const {idToken}=JSON.parse(options.body);
    if(!idToken.startsWith("test.")||!idToken.endsWith(".fixture"))return new Response(null,{status:400});
    return Response.json({users:[{localId:"pilot-fixture",emailVerified:true,validSince:"1"}]});
  };
  return serve(request,{ACCOUNTS:env.ACCOUNTS,IDENTITY_LIMIT:env.IDENTITY_LIMIT,
    PILOT_ORIGIN:origin,PILOT_UIDS:"pilot-fixture"},bundle,upstream);
}};
