const el=id=>document.getElementById(id);
async function request(path,body){
  const response=await fetch(path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{});
  if(!response.ok) throw Error(({401:'Check your test credentials.',409:'Username taken. Try signing in.',429:'Please wait a minute before trying again.'})[response.status]||'Unable to continue. Reload the sandbox.');
  return response.json();
}
async function refresh(){
  el('resource').textContent='';
  el('account').hidden=el('auth').hidden=true;
  const me=await request('/me');
  el('auth').hidden=!!me.username;
  el('account').hidden=!me.username;
  el('student').textContent=me.username||'';
  el('simulate').hidden=!!me.access;
  el('message').textContent=me.username?'Test session active':'Sign in or create a temporary account.';
  if(me.access) el('resource').textContent=(await request('/private')).text;
}
async function run(action){
  document.querySelectorAll('button').forEach(b=>b.disabled=true);
  try{await action();await refresh()}
  catch(error){el('message').textContent=error.message}
  finally{document.querySelectorAll('button').forEach(b=>b.disabled=false)}
}
el('auth').onsubmit=event=>{
  event.preventDefault();
  const password=el('password').value;
  el('password').value='';
  run(()=>request(event.submitter?.value||'/login',{username:el('username').value,password}));
};
el('logout').onclick=()=>run(()=>request('/logout',{}));
el('simulate').onclick=()=>run(async()=>{
  const {id}=await request('/order',{});
  await request('/simulate',{id});
});
run(async()=>{});
