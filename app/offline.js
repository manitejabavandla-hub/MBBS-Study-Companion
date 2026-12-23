// Verify server responses before parsing or displaying any medical HTML.
async function verifiedCategory(response,group){
  if(!response.ok||response.redirected)throw Error('Notes unavailable');
  const bytes=await response.arrayBuffer();
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  const actual=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
  if(group.sha256!==actual||!group.asset.endsWith('-'+actual.slice(0,16)+'.json'))throw Error('Wrong edition');
  return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
}
