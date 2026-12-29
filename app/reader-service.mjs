import {lease,unrestrictedLease,dualLease,overlapSchema} from './journal.mjs';
import {founder,studyRequest,sampleReading} from './study-service.mjs';
import {firebaseIdentity} from './identity.mjs';

const policy={
  'Strict-Transport-Security':'max-age=31536000',
  'Permissions-Policy':'camera=(), microphone=(), geolocation=(), payment=(), usb=(), display-capture=()',
  'Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY',
  'Cross-Origin-Resource-Policy':'same-origin','Cache-Control':'private, no-store'
};
const reply=(status,body=null)=>new Response(body,{status,headers:{
  ...policy,'Content-Type':'application/json; charset=utf-8',
  ...(status===429?{'Retry-After':'60'}:{}),
  'X-Robots-Tag':'noindex, noarchive',
  'Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'; sandbox"
}});
const samplesReady=new WeakSet();
async function ensureSamples(db){
  if(samplesReady.has(db))return;
  await db.batch([
    db.prepare('CREATE TABLE IF NOT EXISTS reader_samples (owner TEXT NOT NULL, minute INTEGER NOT NULL, chapter TEXT NOT NULL, viewport TEXT NOT NULL, PRIMARY KEY(owner,minute))'),
    db.prepare('CREATE TABLE IF NOT EXISTS answer_flags (owner TEXT NOT NULL, question TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY(owner,question))'),
    db.prepare('CREATE INDEX IF NOT EXISTS flag_time ON answer_flags(created)'),
    db.prepare('CREATE INDEX IF NOT EXISTS sample_time ON reader_samples(minute)')
  ]);
  samplesReady.add(db);
}
const initialized=new WeakSet();
export async function serve(request,env,pack,transport=fetch){
  const paired=env.TEST_ONLY||env.FULL_READER===true||env.PRIVATE_BETA===true;
  const unlimited=env.FULL_READER===true&&env.UNLIMITED_BROWSERS===true;
  let step='request';
  function reject(status,code){
    const response=reply(status);
    if(env.TEST_ONLY||code==='overlap-ended')response.headers.set('X-Reader-Status',code);
    return response;
  }
  try{
    const url=new URL(request.url),path=url.pathname;
    if(url.protocol!=='https:'||url.origin!==env.READER_ORIGIN)return reject(403,'host');
    if(!path.startsWith('/reader/')){
      if(!['GET','HEAD'].includes(request.method))return reply(405);
      // The public build contains only the login document and UI assets.
      const publicRequest=new Request(url.href,{method:request.method});
      const asset=await env.ASSETS.fetch(publicRequest);
      const out=new Response(asset.body,asset);
      for(const [k,v] of Object.entries(policy))out.headers.set(k,v);
      // Only fingerprinted UI assets and handwriting font. Documents and all /reader/ responses stay no-store.
      if(asset.status===200 && !url.search && /^\/app\/(?:(?:account|app|workspace|notes|offline)-[a-f0-9]{16}\.js|app-[a-f0-9]{16}\.css|notes-[a-f0-9]{16}\.ttf)$/.test(path))
        out.headers.set('Cache-Control','private, max-age=31536000, immutable');
      out.headers.delete('Access-Control-Allow-Origin');
      out.headers.delete('Set-Cookie');
      out.headers.append('Content-Security-Policy',"frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'none'");
      return out;
    }
    if(request.method!=='POST')return reply(405);
    const key=path.slice('/reader/'.length),length=Number(request.headers.get('content-length')||0);
    if(request.headers.get('origin')!==url.origin||url.search)return reject(403,'origin');
    if(request.headers.has('transfer-encoding'))return reject(403,'encoding');
    if(key==='flag-answer'){
      if(!pack.catalog.studentEdition||env.READER_INSIGHTS!=='enabled'||env.READER_LEASES!=='enabled')return reply(404);
      if(!Number.isInteger(length)||length<2||length>256||request.headers.get('content-type')!=='application/json')return reply(400);
    }else if(key==='friends'){
      if(!env.TEST_ONLY||env.FRIENDS_PILOT!=='enabled'||env.READER_LEASES!=='enabled')return reply(404);
      if(!Number.isInteger(length)||length<2||length>512||request.headers.get('content-type')!=='application/json')return reply(400);
    }else if(key==='save-progress'||key==='save-journal'){
      if(!Number.isInteger(length)||length<1||length>(key==='save-journal'?1600000:98304)||request.headers.get('content-type')!=='application/json')return reply(400);
    }else if(length!==0)return reject(403,'body');
    const study=['flag-answer','friends','reset-browsers','release-browser','journal','save-journal','progress','save-progress','erase-progress','overview'].includes(key);
    if(!study&&key!=='open'&&key!=='pulse'&&!Object.hasOwn(pack.pages,key))return reply(404);
    const header=request.headers.get('authorization');
    if(!header||header.length>8192)return reject(401,'session');
    // Use only the platform's client address, never forwarded headers supplied by clients.
    step='limits';
    const ip=request.headers.get('cf-connecting-ip');
    if(!ip||!env.LOOKUP_LIMIT||!env.STUDENT_LIMIT)return reject(503,step);
    const address=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('reader:'+ip));
    if(!(await env.LOOKUP_LIMIT.limit({key:Array.from(new Uint8Array(address)).join('-')})).success)return reply(429);
    step='lookup';
    const identity=await firebaseIdentity(header,pack.apiKey,transport,undefined,code=>{step=code});
    if(!identity)return reject(401,step);
    // Decide separately on every request. Never mutate the shared Worker pack.
    if(env.PERSONAL_READER==='1'){
      const owner=env.READER_OWNER_UID;
      if(!owner||identity.uid!==owner){
        if(Object.hasOwn(pack.pages,key))return reply(404);
        pack={catalog:{planner:true,subject:'General Surgery',ref:'planner-only-v1',chapters:[]},pages:{}};
        env={...env,STUDY_PILOT:'disabled'};
      }else if(key==='open'){
        pack={...pack,catalog:{...pack.catalog,personalCopy:true}};
      }
    }
    if(env.TEST_ONLY&&(!env.STAGING_UID||identity.uid!==env.STAGING_UID&&!(env.FRIENDS_PILOT==="enabled"&&identity.uid===env.STAGING_FRIEND_UID)))return reject(403,'account');
    if(env.PRIVATE_BETA===true){
      const uids=typeof env.BETA_UIDS==='string'&&env.BETA_UIDS?env.BETA_UIDS.split(','):[];
      const emails=typeof env.BETA_EMAILS==='string'&&env.BETA_EMAILS?
        env.BETA_EMAILS.split(',').map(s=>s.trim().toLowerCase()):[];
      if(env.TEST_ONLY||env.READER_LEASES!=='enabled'||!env.STUDY_DB||
        uids.length+emails.length>20||uids.some(uid=>!/^[-_A-Za-z0-9]{1,128}$/.test(uid))||
        emails.some(s=>s.length>254||!/^([^@\s*,]+)@[^@\s*,]+\.[^@\s*,]+$/.test(s))||
        !(uids.includes(identity.uid)||emails.includes(identity.email)))return reply(403);
    }
    step='limits';
    if(!(await env.STUDENT_LIMIT.limit({key:identity.uid})).success)return reply(429);
    step='database';
    if(env.STUDY_DB && (env.READER_LEASES==='enabled'||env.STUDY_PILOT==='enabled')){
      const reset=await env.STUDY_DB.prepare('SELECT cutoff FROM reader_resets WHERE owner=?').bind(identity.uid).first();
      if(reset&&identity.authTime<=reset.cutoff)return reject(401,'reset');
    }
    step='lease';
    if(env.READER_LEASES==='enabled'&&key==='open'&&!request.headers.get('x-installation'))return reject(403,'storage');
    if(!unlimited&&paired&&env.READER_LEASES==='enabled'&&key==='open'&&!initialized.has(env.STUDY_DB)){
      await env.STUDY_DB.prepare(overlapSchema).run();
      initialized.add(env.STUDY_DB);
    }
    let access='allowed';
    if(env.READER_LEASES==='enabled'&&!['erase-progress','reset-browsers'].includes(key)){
      const device=request.headers.get('x-installation');
      access=unlimited?await unrestrictedLease(env.STUDY_DB,identity.uid,device,key==='open'):
        paired?await dualLease(env.STUDY_DB,identity.uid,device,key==='open'):
        await lease(env.STUDY_DB,identity.uid,device,key==='open')?'allowed':'denied';
    }
    if(access!=='allowed'){
      if(access==='ended')return reject(403,'overlap-ended');
      if(unlimited||key!=='open')return reply(403);
      const blocked=reply(403);
      blocked.headers.set('X-Reader-Recovery','available');
      return blocked;
    }
    const insights=env.READER_INSIGHTS==="enabled"&&env.STUDY_PILOT==="enabled"&&!!env.STUDY_DB;
    if((key==='open'||key==='overview')&&env.FOUNDER_DIGEST&&identity.email){
      const pair=identity.uid+':'+identity.email;
      const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(pair));
      if(Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')===env.FOUNDER_DIGEST)
        env={...env,FOUNDER_UID:identity.uid};
    }
    if(insights&&(key==='flag-answer'||key==='erase-progress'||key==='overview'&&founder(env,identity)))await ensureSamples(env.STUDY_DB);
    if(study)return studyRequest(key,request,env,identity,pack,reply).catch(()=>reply(503));
    if(key==='pulse'){
      const sample=request.headers.get('X-Reading');
      if(insights&&sample)try{
        await ensureSamples(env.STUDY_DB);
        await sampleReading(env.STUDY_DB,identity.uid,pack.catalog,sample);
      }catch{/* Optional reporting must never interrupt a valid lease. */}
      return reply(204);
    }
    if(key==='open'){
      const response=reply(200,JSON.stringify(pack.catalog));
      if(insights)response.headers.set('X-Insights','optional');
      if(!unlimited&&paired&&env.READER_LEASES==='enabled')response.headers.set('X-Overlap','1800');
      if(!unlimited&&env.READER_LEASES==='enabled')response.headers.set('X-Leases','enabled');
      if(env.TEST_ONLY&&env.FRIENDS_PILOT==='enabled'&&env.READER_LEASES==='enabled')response.headers.set('X-Friends','enabled');
      if(env.STUDY_DB&&env.STUDY_PILOT==='enabled')response.headers.set('X-Study',founder(env,identity)?'founder':env.FOUNDER_DIGEST&&identity.uid===env.FOUNDER_UID?'founder-locked':'student');
      return response;
    }
    const page=pack.pages[key];
    if(Array.isArray(page)){
      // Reassemble pre-serialized arrays only after the same account and lease checks.
      return reply(200,'['+page.map(k=>pack.pages[k].slice(1,-1)).join(',')+']');
    }
    return reply(200,page);
  }catch{return reject(503,step)}
}
