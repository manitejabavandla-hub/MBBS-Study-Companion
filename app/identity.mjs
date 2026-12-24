// Firebase's end-user lookup verifies the supplied ID token. Only read the
// matching token's claims after the pinned Google endpoint accepts it.
const project="mbbs-study-companion";
export async function firebaseIdentity(header,key,transport=fetch,now=Math.floor(Date.now()/1000),stage=()=>{}){
  stage("session");
  if(!header||header.length>8192)return null;
  const token=/^Bearer ([\w-]+\.[\w-]+\.[\w-]+)$/.exec(header)?.[1];
  if(!token)return null;
  stage("lookup");
  const result=await transport("https://identitytoolkit.googleapis.com/v1/accounts:lookup?key="+encodeURIComponent(key),{
    method:"POST",redirect:"error",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({idToken:token}),signal:AbortSignal.timeout(5500)
  });
  if(result.status===400||result.status===401){stage("session");return null}
  if(!result.ok)throw Error("Firebase unavailable");
  const {users}=await result.json();
  if(!Array.isArray(users)||users.length!==1)return null;
  stage("record");
  const user=users[0];
  if(!user?.localId||user.emailVerified!==true||user.disabled||
    !/^\d{1,12}$/.test(user.validSince??""))return null;
  stage("claims");
  let claim;
  try{
    const body=token.split(".")[1].replaceAll("-","+").replaceAll("_","/");
    claim=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(body),c=>c.charCodeAt(0))));
  }catch{return null;}
  if(claim?.aud!==project||claim.iss!=="https://securetoken.google.com/"+project||
    claim.sub!==user.localId||claim.email_verified!==true||claim.firebase?.tenant||
    !["google.com","password"].includes(claim.firebase?.sign_in_provider)||
    !Number.isSafeInteger(claim.exp)||claim.exp<=now||
    !Number.isSafeInteger(claim.iat)||claim.iat>now+30||claim.iat>=claim.exp||
    !Number.isSafeInteger(claim.auth_time)||claim.auth_time>claim.iat||
    claim.auth_time<Number(user.validSince))return null;
  const identity={uid:user.localId,authTime:claim.auth_time};
  if(['phone','totp'].includes(claim.firebase.sign_in_second_factor))identity.mfa=true;
  return identity;
}
