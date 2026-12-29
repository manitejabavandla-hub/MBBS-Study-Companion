const test=require('node:test'),assert=require('node:assert/strict');
const origin='https://reader.example',project='mbbs-study-companion',now=Math.floor(Date.now()/1000);
const claims={aud:project,iss:'https://securetoken.google.com/'+project,sub:'student',email_verified:true,
  firebase:{sign_in_provider:'password'},iat:now,auth_time:now,exp:now+3600};
const student={localId:'student',validSince:String(now-10),emailVerified:true};
const page='pages/category.json',pack={catalog:{chapters:['one']},pages:{[page]:'private answer'},apiKey:'fixture'};
async function read(key,options={}){
  const {serve}=await import('./reader-service.mjs');
  const token='test.'+Buffer.from(JSON.stringify({...claims,...options.claim})).toString('base64url')+'.fixture';
  const body=options.body?JSON.stringify(options.body):undefined;
  const req=new Request(origin+'/reader/'+key,{method:options.method||'POST',body,headers:{...(body?{'content-type':'application/json','content-length':String(Buffer.byteLength(body))}:{}),
    'x-installation':options.installation||'','cf-connecting-ip':'192.0.2.1',origin:options.origin||origin,authorization:options.anonymous?'':'Bearer '+token}});
  const limits={READER_ORIGIN:origin,LOOKUP_LIMIT:{limit:async()=>({success:true})},STUDENT_LIMIT:{limit:async()=>({success:true})}};
  const result=await serve(req,{...limits,...options.env},options.pack||pack,async(url,init)=>{
    options.onLookup?.();
    assert.equal(url,'https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=fixture');
    assert.equal(JSON.parse(init.body).idToken,token);
    if(options.upstream)return options.upstream(init);
    return Response.json({users:[{...student,...options.user}]},{status:options.status||200});
  });
  assert.equal(result.headers.get('strict-transport-security'),'max-age=31536000');
  assert.equal(result.headers.get('cache-control'),'private, no-store');
  assert.equal(result.headers.get('access-control-allow-origin'),null);
  if(!result.ok)assert.equal(await result.text(),'');
  return result;
}
test('verified readers get only the requested resource',async()=>{
  assert.equal((await read('open',{env:{TEST_ONLY:true}})).status,403);
  assert.equal((await read(page,{env:{TEST_ONLY:true,STAGING_UID:'someone-else'}})).status,403);
  assert.equal((await read('open',{env:{TEST_ONLY:true,STAGING_UID:'student'}})).status,200);
  assert.deepEqual(await (await read('open')).json(),pack.catalog);
  assert.equal(await (await read(page,{claim:{firebase:{sign_in_provider:'google.com'}}})).text(),'private answer');
  assert.equal((await read('pulse')).status,204);
  assert.equal((await read('pages/missing')).status,404);
});
test('anonymous, unverified, revoked, disabled, expired, unrelated and unavailable accounts fail closed',async()=>{
  for(const key of ['open',page,'pulse']){
    for(const options of [{anonymous:true},{status:400},{user:{disabled:true}},{user:{emailVerified:false}},
      {user:{validSince:String(now+1)}},{claim:{exp:now}},{claim:{aud:'other'}},{claim:{sub:'different'}},
      {claim:{email_verified:false}},{claim:{firebase:{sign_in_provider:'anonymous'}}}]){
      assert.equal((await read(key,options)).status,401);
    }
    assert.equal((await read(key,{status:500})).status,503);
    assert.equal((await read(key,{method:'GET'})).status,405);
    assert.equal((await read(key,{origin:'https://other.example'})).status,403);
    assert.equal((await read(key+'?debug')).status,403);
  }
});
test('trusted host, pre-lookup and per-student limits fail closed',async()=>{
  let n=0;
  const onLookup=()=>n++;
  const deny={limit:async()=>({success:false})};
  for(const [env,status] of [[{READER_ORIGIN:'https://wrong.example'},403],[{LOOKUP_LIMIT:null},503],[{LOOKUP_LIMIT:deny},429]]){
    assert.equal((await read('open',{env,onLookup})).status,status);
  }
  assert.equal(n,0);
  const res=await read(page,{env:{STUDENT_LIMIT:deny},onLookup});
  assert.equal(res.status,429);assert.equal(n,1);
  assert.equal(res.headers.get('retry-after'),'60');
});
test('static assets receive no student headers and enforce privacy even without _headers',async()=>{
  const {serve}=await import('./reader-service.mjs');
  const req=new Request(origin+'/app/',{headers:{authorization:'test',cookie:'test'}});
  const env={READER_ORIGIN:origin,ASSETS:{fetch:async r=>{
    assert.equal(r.headers.has('authorization'),false);
    assert.equal(r.headers.has('cookie'),false);
    return new Response('static',{headers:{'Access-Control-Allow-Origin':'*','Set-Cookie':'test'}});
  }}};
  for(const path of ['app-0123456789abcdef.css','workspace-0123456789abcdef.js','notes-0123456789abcdef.ttf','notes.ttf','app.js','index.html','pages/test.json']){
    const asset=await serve(new Request(origin+'/app/'+path),env,pack);
    assert.match(asset.headers.get('cache-control'),path.includes('0123456789abcdef')?/immutable/:/no-store/);
  }
  const result=await serve(req,env,pack);
  assert.equal(result.status,200);
  for(const header of ['access-control-allow-origin','set-cookie'])assert.equal(result.headers.get(header),null);
  for(const header of ['strict-transport-security','permissions-policy','referrer-policy','x-frame-options','x-content-type-options'])assert.ok(result.headers.has(header));
  assert.match(result.headers.get('content-security-policy'),/frame-ancestors 'none'/);
  assert.match(result.headers.get('cache-control'),/no-store/);
});

test('pilot progress isolation, concurrency, role rejection, aggregate gates and deletion',async()=>{
  const {DatabaseSync}=require('node:sqlite');
  const db=new DatabaseSync(':memory:');
  db.exec(require('node:fs').readFileSync(__dirname+'/study.sql','utf8'));
  const env={STUDY_PILOT:'enabled',FOUNDER_UID:'founder',STUDY_DB:{batch:queries=>Promise.all(queries.map(q=>q.run())),prepare(sql){
    const s=db.prepare(sql);
    return {first:()=>s.get(),bind:(...args)=>({first:()=>s.get(...args),run:()=>({meta:s.run(...args)})})};
  }}};
  const send=(path,opts={})=>read(path,{env,pack:{...pack,catalog:{chapters:[{groups:[{ids:['q']}]}]}},...opts});
  const body={version:0,data:{'complete-v1-q':'1','review-q':'1:20815','day-q':'20812'}};
  assert.equal((await send('progress',{anonymous:true})).status,401);
  for(const data of [{'day-q':'20812'},{...body.data,'day-q':'0'},{...body.data,'day-q':'tomorrow'}]){
    assert.equal((await send('save-progress',{body:{version:0,data}})).status,400);
  }
  for(const k of ['admin','premium','__proto__','review-z','complete-v1-other']){
    assert.equal((await send('save-progress',{body:{version:0,data:{[k]:'1'}}})).status,400);
  }
  assert.equal((await send('save-progress',{body})).status,200);
  assert.equal((await send('save-progress',{body})).status,409);
  const other={user:{localId:'founder'},claim:{sub:'founder'}};
  assert.deepEqual(await (await send('progress',other)).json(),{version:0,data:{}});
  assert.equal((await send('save-progress',{...other,body:{...body,version:1}})).status,409);
  assert.equal((await send('overview')).status,403);
  assert.equal((await send('overview',other)).status,403);
  other.claim.firebase={sign_in_provider:'password',sign_in_second_factor:'totp'};
  assert.deepEqual(await (await send('overview',other)).json(),{limited:true});
  for(let i=1;i<=4;i++){
    const sub='other'+i;
    assert.equal((await send('save-progress',{user:{localId:sub},claim:{sub},body})).status,200);
  }
  assert.deepEqual(await (await send('overview',other)).json(),{profiles:5,finished:5,weekly:5,notebooks:null,active:null,linked:null});
  assert.equal((await send('overview',{user:{...other.user,validSince:String(now-600)},claim:{...other.claim,auth_time:now-400}})).status,403);
  assert.deepEqual((await (await send('progress')).json()).data,body.data);
  const a=crypto.randomUUID(),b=crypto.randomUUID(),c=crypto.randomUUID();
  const note={id:a,version:b,style:'under',quote:'sample',start:1,left:'',right:'',body:'test',lines:[]};
  const ink=[{layout:'pages/test-1234567812345678.json|100|100|1|hand|1',strokes:[{id:a,tool:'pen',color:'blue',width:2,points:[2,3,4,5]}]}];
  const data={'ink-v1-q':JSON.stringify([note]),'page-ink-v1-q':JSON.stringify(ink)};
  const save=data=>send('save-journal',{body:{version:0,data}});
  assert.equal((await save({'ink-v1-q':JSON.stringify([{...note,role:'admin'}])})).status,400);
  assert.equal((await save(data)).status,200);
  assert.equal((await save(data)).status,409);
  assert.deepEqual((await (await send('journal')).json()).data,data);
  assert.deepEqual((await (await send('journal',other)).json()).data,{});
  env.READER_LEASES='enabled';
  const open=installation=>send('open',{installation});
  assert.equal((await open(a)).status,200);
  assert.equal((await open(b)).status,403);
  assert.equal((await send('pulse',{installation:b})).status,403);
  db.exec('UPDATE browsers SET expires=0');
  assert.equal((await open(c)).status,403);
  assert.equal((await open(b)).status,200);
  assert.equal((await send(page,{installation:a})).status,403);
  assert.equal((await send(page,{installation:b})).status,200);
  assert.equal((await send('release-browser',{installation:b})).status,204);
  assert.equal((await send(page,{installation:b})).status,403);
  assert.equal((await open(c)).status,200);
  assert.equal((await send('reset-browsers',{claim:{auth_time:now-400},user:{validSince:String(now-500)}})).status,403);
  assert.equal((await send('reset-browsers')).status,204);
  assert.equal((await open(c)).status,401);
  assert.equal((await send('save-progress',{body})).status,401);
  assert.equal((await send('open',{...other,installation:a})).status,200);
  // Advance only the fixture's reset clock to simulate fresh authentication.
  db.exec('UPDATE reader_resets SET cutoff='+(now-1));
  assert.equal((await open(a)).status,200);
  assert.deepEqual((await (await send('journal',{installation:a})).json()).data,data);
  assert.equal((await send('erase-progress')).status,204);
  assert.equal((await open(a)).status,401);
  db.exec('UPDATE reader_resets SET cutoff='+(now-1));
  delete env.READER_LEASES;
  assert.deepEqual((await (await send('journal')).json()).data,{});
  assert.deepEqual((await (await send('progress')).json()).data,{});
  db.close();
});

test('reader lease rehearsal: 250 synthetic owners, two slots each, one holder',async()=>{
  const {DatabaseSync}=require('node:sqlite'),{lease}=await import('./journal.mjs');
  const db=new DatabaseSync(':memory:');
  try{
    db.exec(require('node:fs').readFileSync(__dirname+'/study.sql','utf8'));
    const local={prepare(sql){const q=db.prepare(sql);return {bind:(...args)=>({run:()=>({meta:q.run(...args)})})}}};
    for(let i=0;i<250;i++){
      const uid='synthetic'+i,a=crypto.randomUUID(),b=crypto.randomUUID();
      assert.equal(await lease(local,uid,a,true),true);
      assert.equal(await lease(local,uid,b,true),false);
      assert.equal(await lease(local,uid,crypto.randomUUID(),true),false);
      assert.equal(await lease(local,uid,a,false),true);
    }
    assert.equal(db.prepare('SELECT count(*) n FROM browsers').get().n,500);
    assert.equal(db.prepare('SELECT count(*) n FROM browsers WHERE expires>unixepoch()').get().n,250);
  }finally{db.close()}
});

test('staging reports coarse reader failures without identifiers or relaxed checks',async()=>{
  const env={TEST_ONLY:true,STAGING_UID:'student'};
  for(const [options,expected] of [
    [{origin:'https://other.example'},'origin'],
    [{claim:{aud:'other'}},'claims'],
    [{user:{emailVerified:false}},'record'],
    [{status:400},'session'],[{status:503},'lookup-5xx'],
    [{env:{...env,STAGING_UID:'different'}},'account'],
    [{env:{...env,READER_LEASES:'enabled'}},'storage']
  ]){
    const r=await read('open',{env,...options});
    assert.equal(r.ok,false);
    assert.equal(r.headers.get('X-Reader-Status'),expected);
  }
  assert.equal((await read('open',{anonymous:true})).headers.has('X-Reader-Status'),false);
});

test('lookup diagnostics stay fixed and staging-only on upstream failures',async()=>{
  const env={TEST_ONLY:true,STAGING_UID:'student'};
  const ui=require('node:fs').readFileSync(__dirname+'/account.js','utf8');
  for(const [code,upstream] of [
    ['403',()=>new Response('private',{status:403})],
    ['429',()=>new Response('private',{status:429})],
    ['5xx',()=>new Response('private',{status:502})],
    ['http',()=>new Response('private',{status:404})],
    ['json',()=>new Response('private')],
    ['users',()=>Response.json({users:[]})],
    ['users',()=>Response.json({users:[student,student]})],
    ['transport',()=>{throw Error('private')}],
    ['timeout',()=>{throw new DOMException('private','TimeoutError')}]
  ]){
    const r=await read('open',{env,upstream});
    assert.equal(r.status,code==='users'?401:503);
    assert.equal(r.headers.get('X-Reader-Status'),'lookup-'+code);
    assert.ok(ui.includes("'lookup-"+code+"'"));
    const normal=await read('open',{upstream});
    assert.equal(normal.ok,false);
    assert.equal(normal.headers.has('X-Reader-Status'),false);
  }
});

test('lookup deadline cancels a stalled request and clears its timer',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const {firebaseIdentity}=await import('./identity.mjs');
  let stage,signal;
  const stalled=(_,init)=>new Promise((resolve,reject)=>{
    signal=init.signal;
    signal.addEventListener('abort',()=>reject(Error('private')));
  });
  const pending=firebaseIdentity('Bearer test.fixture.test','fixture',stalled,now,s=>{stage=s});
  t.mock.timers.tick(5499);
  assert.equal(signal.aborted,false);
  t.mock.timers.tick(1);
  await assert.rejects(pending,/Firebase unavailable/);
  assert.equal(stage,'lookup-timeout');
  await firebaseIdentity('Bearer test.fixture.test','fixture',async(_,init)=>{
    signal=init.signal;
    return new Response(null,{status:401});
  });
  t.mock.timers.tick(6000);
  assert.equal(signal.aborted,false);
});

test('Firebase request uses Worker-compatible manual redirects and refuses redirect responses',async()=>{
  let mode;
  const result=await read('open',{env:{TEST_ONLY:true,STAGING_UID:'student'},upstream:init=>{
    mode=init.redirect;
    return Response.redirect('https://example.invalid/',307);
  }});
  assert.equal(mode,'manual');
  assert.equal(result.status,503);
  assert.equal(result.headers.get('X-Reader-Status'),'lookup-http');
});

test('friend API stays off without explicit staging enrollment and an active lease',async()=>{
  const body={action:'list'};
  const env={TEST_ONLY:true,STAGING_UID:'student',STAGING_FRIEND_UID:'peer',READER_LEASES:'enabled',FRIENDS_PILOT:'enabled'};
  assert.equal((await read('friends',{body,env:{...env,TEST_ONLY:false}})).status,404);
  assert.equal((await read('friends',{body,env:{...env,FRIENDS_PILOT:''}})).status,404);
  assert.equal((await read('friends',{body,env:{...env,READER_LEASES:''}})).status,404);
  assert.equal((await read('friends',{body,env,user:{localId:'other'},claim:{sub:'other'}})).status,403);
});

for(const full of [false,true])test((full?'full reader':'staging')+' permits two overlapping browsers, signs out the older one and preserves the newer lease',async t=>{
  const {DatabaseSync}=require('node:sqlite');
  const db=new DatabaseSync(':memory:');t.after(()=>db.close());
  db.exec(require('node:fs').readFileSync(__dirname+'/study.sql','utf8'));
  let clock=10000;db.function('unixepoch',()=>clock);
  const prepare=sql=>{
    const s=db.prepare(sql);
    const bind=(...args)=>{
      const values=sql.includes('?1')?[Object.fromEntries(args.map((v,i)=>[String(i+1),v]))]:args;
      return {first:()=>s.get(...values),run:()=>sql.startsWith('SELECT')?{results:s.all(...values)}:{meta:s.run(...values)}};
    };
    return {bind,run:()=>s.run()};
  };
  const env={...full?{FULL_READER:true}:{TEST_ONLY:true,STAGING_UID:'student'},READER_LEASES:'enabled',STUDY_DB:{prepare,batch:qs=>qs.map(q=>q.run())}};
  const [a,b,c]=Array.from({length:3},()=>crypto.randomUUID());
  const call=(installation,key='pulse')=>read(key,{installation,env});
  const ok=async(d,k)=>assert.ok((await call(d,k)).ok);
  await ok(a,'open');clock+=20;await ok(b,'open');
  assert.equal((await call(c,'open')).status,403);
  for(let i=1;i<30;i++){
    clock+=60;await ok(a,i===10?'open':'pulse');await ok(b,i===20?'open':'pulse');
  }
  clock+=59;await ok(a);await ok(b);
  clock++;await ok(b);
  for(const key of ['pulse','open',page])assert.equal((await call(a,key)).headers.get('X-Reader-Status'),'overlap-ended');
  await ok(b,'release-browser');await ok(a,'open');await ok(b,'open');
  clock+=60;await ok(b);clock+=31;await ok(b);
  assert.equal(db.prepare('SELECT count(*) n FROM reader_overlap').get().n,0);
  await ok(a,'open');
  assert.equal(db.prepare('SELECT older FROM reader_overlap').get().older,b);
  await ok(a,'release-browser');await ok(c,'open');
  await ok(c,'reset-browsers');
  assert.equal(db.prepare('SELECT count(*) n FROM reader_overlap').get().n,0);
});
test('closed pilot checks enrollment on every private request and requires active leases',async t=>{
  const {DatabaseSync}=require('node:sqlite');
  const db=new DatabaseSync(':memory:');t.after(()=>db.close());
  db.exec(require('node:fs').readFileSync(__dirname+'/study.sql','utf8'));
  const prepare=sql=>{
    const s=db.prepare(sql);
    const bind=(...args)=>{
      const values=sql.includes('?1')?[Object.fromEntries(args.map((v,i)=>[String(i+1),v]))]:args;
      return {first:()=>s.get(...values),run:()=>sql.startsWith('SELECT')?{results:s.all(...values)}:{meta:s.run(...values)}};
    };
    return {bind,run:()=>s.run()};
  };
  const env={PRIVATE_BETA:true,READER_LEASES:'enabled',STUDY_DB:{prepare,batch:qs=>qs.map(q=>q.run())}};
  const installation=crypto.randomUUID();
  for(const BETA_UIDS of [undefined,'','other','student,','student,*',Array(21).fill('student').join(',')]){
    assert.equal((await read('open',{installation,env:{...env,BETA_UIDS}})).status,403);
  }
  env.BETA_UIDS='student,peer';
  assert.equal((await read('open',{installation,env})).headers.get('X-Overlap'),'1800');
  assert.equal((await read(page,{installation,env})).status,200);
  const byEmail={...env,BETA_UIDS:undefined,BETA_EMAILS:' Pilot@Example.org '};
  const user={email:'pilot@example.org'};
  for(const provider of ['google.com','password']){
    const opts={installation,env:byEmail,user,claim:{firebase:{sign_in_provider:provider}}};
    assert.equal((await read(page,opts)).status,200);
    assert.equal((await read(page,{...opts,user:{email:'other@example.org'}})).status,403);
    assert.equal((await read(page,{...opts,user:{...user,emailVerified:false}})).status,401);
    assert.equal((await read(page,{...opts,env:{...byEmail,BETA_EMAILS:'*'}})).status,403);
  }
  env.BETA_UIDS='peer';
  for(const key of [page,'open','pulse','progress','journal'])assert.equal((await read(key,{installation,env})).status,403);
});
test('personal medical edition requires an exact verified owner on every request',async()=>{
  const env={PERSONAL_READER:'1',READER_OWNER_UID:'student'};
  const owner={env,user:{email:'Owner@example.org'}};
  assert.equal((await (await read('open',owner)).json()).personalCopy,true);
  assert.equal(await (await read(page,owner)).text(),'private answer');
  for(const options of [{env,user:{localId:'other',email:'owner@example.org'},claim:{sub:'other'}},{env:{PERSONAL_READER:'1'},user:{email:'owner@example.org'}}]){
    const res=await read('open',options);
    assert.equal(res.headers.has('X-Study'),false);
    assert.deepEqual((await res.json()).chapters,[]);
    assert.equal((await read(page,options)).status,404);
  }
  assert.equal((await read(page,{env,user:{email:'owner@example.org',emailVerified:false}})).status,401);
  assert.equal(await (await read(page,owner)).text(),'private answer');
});

test('founder reports shield small groups, deduplicate readings and restrict categories',async()=>{
  const {DatabaseSync}=require('node:sqlite'),db=new DatabaseSync(':memory:');
  db.exec(require('node:fs').readFileSync(__dirname+'/study.sql','utf8'));
  const {sampleReading,studyRequest}=await import('./study-service.mjs');
  const binding={prepare(sql){const s=db.prepare(sql);return {first:()=>s.get(),all:()=>({results:s.all()}),run:()=>s.run(),bind:(...a)=>({run:()=>s.run(...a)})}},
    batch:q=>q.forEach(x=>x.run())};
  const env={STUDY_DB:binding,READER_INSIGHTS:'enabled',STUDY_PILOT:'enabled',FOUNDER_UID:'boss'};
  const catalog={chapters:[{paper:1,id:'demo',title:'Demo'}]};
  const report=()=>studyRequest('overview',{},env,{uid:'boss',authTime:now,mfa:true},{catalog},(_,s)=>JSON.parse(s));
  for(let i=0;i<5;i++){
    for(const device of ['one','two'])db.prepare('INSERT INTO browsers VALUES (?,?,unixepoch()+90)').run('private'+i,device);
    for(const h of ['invalid|surgery/1/demo','small|secret','small|surgery/1/demo','medium|surgery/1/demo'])
      await sampleReading(binding,'private'+i,catalog,h);
    if(i===3)assert.deepEqual(await report(),{limited:true});
  }
  db.exec("INSERT INTO reader_samples SELECT owner,minute-12000,chapter,'large' FROM reader_samples");
  const stats=await report();
  assert.equal(stats.active,5);assert.equal(stats.linked,5);
  const {days,peakHours,...reading}=stats.reading;
  assert.equal(peakHours.length,2);
  assert.ok(peakHours.every(([h,n,m])=>h>=0&&h<24&&n===5&&m===5));
  assert.deepEqual(reading,{daily:5,weekly:5,monthly:5,returning:5,average:2,sampledMinutes:10,chapters:[['Demo',5]],screens:[['large',5],['small',5]]});
  assert.equal(days.length,7);
  assert.deepEqual(days.at(-1).slice(1),[5,5]);
  assert.ok(days.slice(0,-1).every(d=>d[1]===null&&d[2]===null));
  assert.equal(days.at(-1)[0],new Date(Date.now()+19800000).toISOString().slice(0,10));
  assert.doesNotMatch(JSON.stringify(stats),/private|secret/);
  db.exec("INSERT INTO reader_samples SELECT owner,minute-1440,chapter,viewport FROM reader_samples WHERE minute=unixepoch()/60 AND owner!='private0'");
  assert.deepEqual((await report()).reading.days.at(-2).slice(1),[null,null]);
  db.exec("INSERT INTO reader_samples SELECT owner,minute-1440,chapter,viewport FROM reader_samples WHERE minute=unixepoch()/60 AND owner='private0'");
  assert.deepEqual((await report()).reading.days.at(-2).slice(1),[5,5]);
  db.exec("DELETE FROM reader_samples WHERE owner='private0'");
  assert.equal((await report()).reading.monthly,null);
  assert.equal((await report()).reading.peakHours,undefined);
});

test('production-style founder pin matches verified UID and email, requires fresh MFA and never leaks roles',async()=>{
  const env={STUDY_PILOT:'enabled',STUDY_DB:{prepare:()=>({bind:()=>({first:()=>null})})},
    FOUNDER_DIGEST:require('node:crypto').createHash('sha256').update('student:owner@example.org').digest('hex')};
  const user={email:'Owner@example.org'}, claim={firebase:{sign_in_provider:'google.com',sign_in_second_factor:'totp'}};
  const mode=async opts=>(await read('open',{env,...opts})).headers.get('X-Study');
  assert.equal(await mode({user}),'founder-locked');
  assert.equal(await mode({user,claim}),'founder');
  assert.equal(await mode({user:{email:'other@example.org'},claim}),'student');
  assert.equal(await mode({user:{...user,localId:'other'},claim:{...claim,sub:'other'}}),'student');
  assert.equal((await read('overview',{env,user})).status,403);
  assert.equal(env.FOUNDER_UID,undefined);
});

test('unlimited production browsers remain active beyond 30 minutes and respect resets',async t=>{
  const db=new (require('node:sqlite').DatabaseSync)(':memory:');t.after(()=>db.close());
  db.exec(require('node:fs').readFileSync(__dirname+'/study.sql','utf8'));
  let clock=now;db.function('unixepoch',()=>clock);
  const env={FULL_READER:true,UNLIMITED_BROWSERS:true,READER_LEASES:'enabled',STUDY_DB:{
    prepare(sql){const s=db.prepare(sql);return {bind:(...a)=>({first:()=>s.get(...a),run:()=>({meta:s.run(...a)})})}},
    batch:qs=>qs.map(q=>q.run())}};
  const devices=Array.from({length:6},()=>crypto.randomUUID());
  // A production upgrade must accept browser three with both old slots still active.
  db.exec((await import('./journal.mjs')).overlapSchema);
  const insert=db.prepare('INSERT INTO browsers VALUES (?,?,?)');
  for(const id of devices.slice(0,2))insert.run('student',id,clock+90);
  db.prepare('INSERT INTO reader_overlap VALUES (?,?,?,?)').run('student',devices[0],devices[1],clock+60);
  const third=await read('open',{installation:devices[2],env});
  assert.equal(third.status,200);
  assert.equal(third.headers.get('X-Reader-Recovery'),null);
  for(const installation of devices.slice(0,2))assert.equal((await read('pulse',{installation,env})).status,204);
  for(const installation of devices){
    const r=await read('open',{installation,env});
    assert.equal(r.status,200);
    for(const h of ['X-Leases','X-Overlap','X-Reader-Recovery'])assert.equal(r.headers.get(h),null);
  }
  for(let i=0;i<32;i++){
    clock+=60;
    for(const installation of devices)assert.equal((await read('pulse',{installation,env})).status,204);
  }
  for(const installation of devices)assert.equal((await read(page,{installation,env})).status,200);
  assert.equal((await read(page,{installation:crypto.randomUUID(),env})).status,403);
  db.prepare('INSERT INTO reader_resets VALUES (?,?)').run('student',clock);
  assert.equal((await read('open',{installation:devices[0],env})).status,401);
});

test('answer review requests are limited, private, deduplicated and erased with account data',async()=>{
  const {DatabaseSync}=require('node:sqlite'),db=new DatabaseSync(':memory:');
  db.exec(require('node:fs').readFileSync(__dirname+'/study.sql','utf8'));
  const {studyRequest}=await import('./study-service.mjs');
  const binding={prepare(sql){
    const s=db.prepare(sql);
    const make=(...args)=>({first:()=>s.get(...args),all:()=>({results:s.all(...args)}),run:()=>({meta:s.run(...args)})});
    return {...make(),bind:make};
  },batch:ops=>ops.map(op=>op.run())};
  const env={STUDY_DB:binding,READER_INSIGHTS:'enabled',STUDY_PILOT:'enabled',READER_LEASES:'enabled',FOUNDER_UID:'boss'};
  const ids=Array.from({length:11},(_,i)=>'q'+i);
  const catalog={studentEdition:true,chapters:[{groups:[{ids}]}]};
  const send=(uid,body={question:'q0'},key='flag-answer')=>studyRequest(key,{json:async()=>body},env,
    {uid,authTime:now,mfa:uid==='boss'},{catalog},(status,data)=>({status,data:data&&JSON.parse(data)}));
  assert.equal((await read('flag-answer',{anonymous:true,body:{question:'q0'},env,pack:{catalog,pages:{}}})).status,401);
  for(const body of [{question:'missing'},{question:'q0',owner:'boss'},{question:['q0']},null])
    assert.equal((await send('student',body)).status,400);
  for(let i=0;i<5;i++)db.prepare('INSERT INTO browsers VALUES (?,?,unixepoch()+90)').run('user'+i,'test');
  const overview=async()=> (await send('boss',{},'overview')).data.flags;
  for(let i=0;i<4;i++)await send('user'+i);
  assert.deepEqual(await overview(),[]);
  for(let i=0;i<2;i++)assert.equal((await send('user4')).status,200);
  assert.deepEqual(await overview(),[{question:'q0',reports:5}]);
  assert.equal((await send('user4',{},'overview')).status,403);
  for(const question of ids.slice(1,10))assert.equal((await send('user4',{question})).status,200);
  assert.equal((await send('user4',{question:'q10'})).status,429);
  assert.equal((await send('user4',{},'erase-progress')).status,204);
  assert.equal(db.prepare("SELECT count(*) AS n FROM answer_flags WHERE owner='user4'").get().n,0);
  db.exec('UPDATE answer_flags SET created=unixepoch()-2592001');
  await send('new');
  assert.equal(db.prepare('SELECT count(*) AS n FROM answer_flags').get().n,1);
  db.close();
});

test('booklet parts and legacy full books share account checks and preserve page order',async()=>{
  const full='pages/pyq-test.json',keys=['pages/pyq-test-0.json','pages/pyq-test-10.json'];
  const source={...pack,pages:{[full]:keys,[keys[0]]:'[["first"],["middle"]]',[keys[1]]:'[["last"]]'}};
  for(const key of [full,...keys]){
    for(const denied of [{anonymous:true},{user:{disabled:true}},{user:{emailVerified:false}}]){
      assert.equal((await read(key,{pack:source,...denied})).ok,false);
    }
  }
  assert.deepEqual(await (await read(full,{pack:source})).json(),[['first'],['middle'],['last']]);
  assert.deepEqual(await (await read(keys[1],{pack:source})).json(),[['last']]);
});
