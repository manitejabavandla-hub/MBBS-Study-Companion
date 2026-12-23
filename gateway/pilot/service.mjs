import {firebaseIdentity} from "./identity.mjs";
import {lifetime} from "./store.mjs";
import {normalizeProfile,maxProfileBytes} from "../profile-codec.mjs";

const name="__Host-mbbs-pilot";
const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");
const digest=async value=>hex(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value))));
const scopeOf=uid=>digest("mbbs-sync-pilot-v1:"+uid);
const cookie=value=>name+"="+value+"; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age="+(value?lifetime:0);
const csp="default-src 'self'; script-src 'self' https://www.gstatic.com https://apis.google.com; style-src 'self' 'unsafe-inline'; connect-src 'self' https://*.googleapis.com https://mbbs-study-companion.firebaseapp.com; img-src 'self' data: https://*.googleusercontent.com; frame-src https://mbbs-study-companion.firebaseapp.com https://accounts.google.com; base-uri 'none'; frame-ancestors 'none'; object-src 'none'; form-action 'self'; worker-src 'none'";
function reply(status,body=null,type="text/plain",extra={}){
  return new Response(body,{status,headers:{
    "Content-Type":type+"; charset=utf-8","Cache-Control":"private, no-store, max-age=0",
    "Strict-Transport-Security":"max-age=31536000","Permissions-Policy":"camera=(), microphone=(), geolocation=(), payment=(), usb=()",
    "Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff","X-Frame-Options":"DENY",
    "Content-Security-Policy":csp,"X-Robots-Tag":"noindex, noarchive",...extra
  }});
}
const denied=()=>reply(401);
const unavailable=()=>reply(503,"Sync pilot unavailable. Your local notes remain on this browser.");
function browserCookie(header){
  const values=(header||"").split(";").map(s=>s.trim()).filter(s=>s.startsWith(name+"="));
  if(values.length!==1)return null;
  const match=/^([0-9a-f]{64})\.([0-9a-f]{64})$/.exec(values[0].slice(name.length+1));
  return match?{scope:match[1],secret:match[2]}:null;
}
async function parseWrite(request){
  if(request.headers.get("Content-Type")!=="application/json")return {error:415};
  const length=Number(request.headers.get("Content-Length"));
  if(!Number.isSafeInteger(length)||length<2||length>maxProfileBytes||!request.body)return {error:413};
  const reader=request.body.getReader(),bytes=new Uint8Array(length);
  let received=0;
  while(true){
    const {value,done}=await reader.read();
    if(done)break;
    if(received+value.length>length){await reader.cancel();return {error:413};}
    bytes.set(value,received);received+=value.length;
  }
  if(received!==length)return {error:400};
  try{
    const input=JSON.parse(new TextDecoder("utf8",{fatal:true}).decode(bytes));
    if(!Number.isSafeInteger(input.expected)||input.expected<0||input.expected>=2147483647||
       !Object.hasOwn(input,"payload")||Object.keys(input).length!==2)return {error:400};
    if(input.payload&&Object.hasOwn(input.payload,"study"))return {error:400};
    return {expected:input.expected,payload:input.payload===null?null:normalizeProfile(input.payload)};
  }catch{return {error:400};}
}
const actions=new Map([
  ["POST /session/open","open"],["POST /session/clear","clear"],["POST /session/logout","logout"],
  ["POST /session/pulse","pulse"],["POST /session/stop","stop"],
  ["GET /session/profile","read"],["POST /session/profile","write"]
]);

// The platform entrypoint always uses the real Firebase transport. Test code
// substitutes the upstream request in process, never via a header or env flag.
export async function serve(request,env,bundle,transport=fetch){
  try{
    const url=new URL(request.url);
    const allowed=(env.PILOT_UIDS||"").split(",").map(s=>s.trim());
    if(url.protocol!=="https:"||url.origin!==env.PILOT_ORIGIN||
       allowed.length>10||allowed.some(s=>!/^[-\w]{1,128}$/.test(s))||
       !env.ACCOUNTS||!env.IDENTITY_LIMIT||!bundle.apiKey)return unavailable();
    const path=url.pathname,method=request.method;
    if(method==="GET"&&(path==="/"||path==="/account.mjs")){
      const asset=bundle.files[path];
      return reply(200,asset.body,asset.type);
    }
    if(method==="GET"&&path==="/app")return reply(303,null,"text/plain",{Location:"/app/"});
    const resource=method==="GET"&&path.startsWith("/app/")&&Object.hasOwn(bundle.files,path);
    const action=resource?"asset":actions.get(method+" "+path);
    if(!action)return reply(404);
    if(method==="POST"&&request.headers.get("Origin")!==url.origin)return reply(403);
    if(method==="POST"&&action!=="write"&&
       (Number(request.headers.get("Content-Length")||0)!==0||request.headers.has("Transfer-Encoding")))return reply(400);
    const session=browserCookie(request.headers.get("Cookie"));
    const noLease=()=>path==="/app/"?reply(303,null,"text/plain",{Location:"/?next=%2Fapp%2F"}):denied();
    const isJoin=action==="open"||action==="clear";
    if(!isJoin&&!session)return action==="logout"?reply(204,null,"text/plain",{"Set-Cookie":cookie("")}):noLease();
    const scoped=["read","write","pulse","stop"].includes(action)||path.startsWith("/app/pages/");
    if(scoped&&request.headers.get("X-MBBS-Reader-Scope")!==session.scope)return reply(403);
    let scope=session?.scope,authTime;
    if(isJoin||["pulse","read","write"].includes(action)){
      const limit=await env.IDENTITY_LIMIT.limit({key:request.headers.get("CF-Connecting-IP")||"local"});
      if(!limit.success)return reply(429,null,"text/plain",{"Retry-After":"60"});
      const identity=await firebaseIdentity(request.headers.get("Authorization"),bundle.apiKey,transport);
      if(!identity)return denied();
      if(!allowed.includes(identity.uid))return reply(403,"This account is outside the device pilot.","text/plain",{"X-MBBS-Pilot":"restricted"});
      scope=await scopeOf(identity.uid);authTime=identity.authTime;
      if(!isJoin&&scope!==session.scope)return reply(403);
    }else{
      // Removing a pilot account also denies its existing cookie, even for assets.
      const scopes=await Promise.all(allowed.map(scopeOf));
      if(!scopes.includes(scope))return denied();
    }
    const device=session?.scope===scope?await digest(session.secret):"";
    const args={device,authTime};
    let fresh;
    if(action==="open"){
      fresh=hex(crypto.getRandomValues(new Uint8Array(32)));
      args.fresh=await digest(fresh);
    }
    if(action==="write"){
      const data=await parseWrite(request);
      if(data.error)return reply(data.error);
      Object.assign(args,data);
    }
    const getStore=key=>env.ACCOUNTS.getByName(key);
    const result=await getStore(scope).perform(action,args);
    if(result.status===429)return reply(429,null,"text/plain",{"Retry-After":String(result.retry)});
    if(action==="asset"){
      if(result.status!==204)return noLease();
      const asset=bundle.files[path];
      return reply(200,path==="/app/"?asset.body.replace("__READER_SCOPE__",scope):asset.body,asset.type);
    }
    const headers={};
    if(action==="open"&&(result.status===204||result.status===409)){
      if(session&&session.scope!==scope){
        const allowedScopes=await Promise.all(allowed.map(scopeOf));
        if(allowedScopes.includes(session.scope))await getStore(session.scope).perform("logout",{device:await digest(session.secret)});
      }
      headers["Set-Cookie"]=cookie(scope+"."+fresh);
    }
    if((action==="logout"||action==="clear")&&result.status===204)headers["Set-Cookie"]=cookie("");
    if(action==="pulse"&&result.status===204)headers["X-MBBS-Membership-Revision"]=bundle.revision;
    return result.body?reply(result.status,JSON.stringify(result.body),"application/json",headers):reply(result.status,null,"text/plain",headers);
  }catch{return unavailable();}
}
