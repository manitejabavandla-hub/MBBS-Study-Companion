const {createHash}=require('node:crypto');
const fs=require('node:fs'),path=require('node:path');
const {sources,compile,digest}=require('./content.cjs');
const {release,selectSource,verifyRelease}=require('./notes-release.cjs');
const root=__dirname;
function build(input,out=path.join(root,'.preview-dist')){
  const {catalog,assets}=compile(input);
  if(input.ref===release.ref)verifyRelease(input,catalog);
  if(process.env.STUDENT_EDITION===release.ref&&catalog.ref===release.ref)catalog.studentEdition=true;
  return emit(catalog,assets,out);
}
function emit(catalog,assets,out){
  const text=name=>fs.readFileSync(path.join(root,name),'utf8');
  for(const name of ['manifest.webmanifest','180.png','192.png','512.png','icon.svg'])
    assets.set(name,fs.readFileSync(path.join(root,name)));
  let index=text('index.html');
  if(catalog.studentEdition){
    index=index.replace('Test reader · 23 December 2026','MBBS Companion')
      .replace('<section id="mbbs-account"','<p>General Surgery · Paper I &amp; Paper II'+(catalog.ophRef?' · Ophthalmology':'')+(catalog.entRef?' · ENT':'')+'</p><p>Student notes awaiting medical review. For exam study only.</p><section id="mbbs-account"')
      .replace('your pilot organiser','the developer via @manitejaa.b');
  }
  if(process.env.PERSONAL_READER==='1'){
    index=index.replace('Test reader · 23 December 2026','MBBS Companion').replace('Open reader','Open app')
      .replace('<section id="mbbs-account"','<p>Plan your study week and track revision. General Surgery Papers I &amp; II are available only to the owner during medical review.</p><section id="mbbs-account"')
      .replace('your pilot organiser','the developer via @manitejaa.b')
      .replace('Annotations remain on this device after sign-out. Optional sync is in Profile.', 'Topics and annotations stay on this device after sign-out.');
  }
  if(catalog.planner){
    index=index.replace('Open reader','Open app').replace('<section id="mbbs-account"', '<p>Track your study week and plan revisions. Medical notes are coming soon.</p><section id="mbbs-account"')
      .replace('Test reader · 23 December 2026','Study planner · 24 December 2026')
      .replace(/<p>Settings and recovery copies.*?<\/p>/,'<p>Topics, ratings, exam date and profile photo stay in this browser after sign-out. They are not synced or encrypted by the app. Avoid shared devices. Cloudflare stores device and reset records to enforce account limits. Clearing site data removes local study history.</p>')
      .replace(/Annotations remain.*?Profile\./,'Study topics stay on this device after sign-out.')
      .replace('your pilot organiser','the developer via @manitejaa.b');
  }
  for(const [file,body] of [
    ['app.css',text('app.css').replace('notes.ttf',catalog.font)],
    ['offline.js',text('offline.js')],
    ['notes.js',text('notes.js')],
    ['workspace.js',text('workspace.js')],
    ['app.js',text('app.js')],
    ['account.js',text('account.js')]
  ]){
    const hashed=file.replace('.', '-'+digest(body)+'.');
    assets.set(hashed,body);
    const integrity='sha384-'+createHash('sha384').update(body).digest('base64');
    index=index.replace('"'+file+'"','"'+hashed+'" integrity="'+integrity+'"');
  }
  // Fetch only fingerprinted interface code while Firebase restores the session.
  const hints=[...index.matchAll(/<script defer src="([^"]+)" integrity="([^"]+)"/g)]
    .map(([,src,sri])=>'<link rel="preload" as="script" href="'+src+'" integrity="'+sri+'">');
  index=index.replace('</head>',hints.join('\n')+'\n</head>');
  assets.set('index.html',index);
  const shell=[...assets.keys()].filter(k=>!k.startsWith('pages/')&&!k.endsWith('.txt'));
  const pages=[...assets.keys()].filter(k=>k.startsWith('pages/'));
  const extra={};
  if(catalog.studentEdition&&process.env.PYQ_SOURCE_KEY){
    const data=fs.readFileSync(path.join(root,'pyqs.enc'));
    const dec=require('node:crypto').createDecipheriv('aes-256-gcm',Buffer.from(process.env.PYQ_SOURCE_KEY,'hex'),data.subarray(0,12));
    dec.setAuthTag(data.subarray(-16));
    const docs=JSON.parse(require('node:zlib').inflateSync(Buffer.concat([dec.update(data.subarray(12,-16)),dec.final()])));
    const ids=['General-Surgery','General-Medicine','Obstetrics-and-Gynaecology','Paediatrics','Ophthalmology','ENT'];
    const junior=fs.readFileSync(path.join(root,'junior.enc'));
    const decrypt=require('node:crypto').createDecipheriv('aes-256-gcm',Buffer.from(process.env.JUNIOR_PYQ_KEY,'hex'),junior.subarray(0,12));
    decrypt.setAuthTag(junior.subarray(-16));
    const juniorDocs=JSON.parse(require('node:zlib').inflateSync(Buffer.concat([decrypt.update(junior.subarray(12,-16)),decrypt.final()])));
    for(const id of ['SPM','FMT','Pathology','Pharmacology','Microbiology','Anatomy','Physiology','Biochemistry']){
      ids.push(id);
      docs[id]=juniorDocs[id];
    }
    let totalBytes=0,firstBytes=0;
    catalog.pyqs=ids.map((id,i)=>{
      if(docs[id]?.length!==[60,49,54,25,42,50,43,34,39,34,29,35,35,32][i])throw Error('Incomplete PYQ source');
      const key='pages/pyq-'+id+'.json';
      // Inserted PDF headers clip a translated frame. The PDF also paints
      // corrected contents numbers over old values. SVG separates art and text.
      if(i<6)for(const page of docs[id].slice(0,4)){
        const [art,lines]=page;
        page[0]=art.filter(([kind,,,,x,y,right,bottom])=>
          !(kind==='re'&&x<32&&y>160&&right>560&&bottom>900));
        const number=row=>row[1]>500&&/^\d+$/.test(row[0]);
        page[1]=lines.filter((row,n)=>!number(row)||!lines.slice(n+1).some(other=>
          number(other)&&Math.abs(row[2]-other[2])<1&&Number(other[0])===Number(row[0])+1));
      }
      const chunkSize=10,keys=[];
      for(let n=0;n<docs[id].length;n+=chunkSize){
        const part=key.replace('.json','-'+n+'.json');
        extra[part]=JSON.stringify(docs[id].slice(n,n+chunkSize));
        keys.push(part);
      }
      // Preserve full-book requests from existing sessions and the Surgery index.
      const original=JSON.stringify(docs[id]);
      if(keys.some(k=>assets.has(k))||'['+keys.map(k=>extra[k].slice(1,-1)).join(',')+']'!==original)
        throw Error('Booklet packaging mismatch: '+id);
      totalBytes+=Buffer.byteLength(original);
      firstBytes+=Buffer.byteLength(extra[keys[0]]);
      extra[key]=keys;
      return {key,keys,chunkSize,count:docs[id].length,first:i===0?docs[id][0]:undefined};
    });
    console.log('Protected booklets',ids.length,'pages',catalog.pyqs.reduce((sum,d)=>sum+d.count,0),'first parts bytes',firstBytes,'full bytes',totalBytes);
  }
  const version=digest(shell.map(k=>digest(assets.get(k))).join('')+text('sw.js')+JSON.stringify(catalog));
  assets.set('sw.js',text('sw.js'));
  const apiKey=text('account.js').match(/apiKey: "([A-Za-z0-9_-]+)"/)?.[1];
  if(!apiKey||(!pages.length&&!catalog.planner))throw Error('Missing authentication or pages');
  const pack={apiKey,catalog,pages:Object.fromEntries(pages.map(p=>[p,assets.get(p)]))};
  Object.assign(pack.pages,extra);
  // The deployable static tree MUST contain no answer files, even if a
  // hosting provider accidentally deploys only that tree.
  for(const page of pages)assets.delete(page);
  if(out===path.join(root,'.preview-dist')){
    fs.mkdirSync(path.join(root,'.private'),{recursive:true,mode:0o700});
    fs.writeFileSync(path.join(root,'.private/reader.json'),JSON.stringify(pack),{mode:0o600});
  }
  const tmp=out+'-next';
  fs.rmSync(tmp,{recursive:true,force:true});
  fs.mkdirSync(path.join(tmp,'app'),{recursive:true});
  fs.writeFileSync(path.join(tmp,'_headers'),text('_headers'));
  for(const [file,data] of assets)fs.writeFileSync(path.join(tmp,'app',file),data);
  fs.writeFileSync(path.join(tmp,'index.html'),'<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=./app/"><a href="./app/">MBBS Companion</a>');
  fs.rmSync(out,{recursive:true,force:true});fs.renameSync(tmp,out);
  console.log('Reader',version,'from',catalog.ref,'·',catalog.chapters.length,'chapters ·',pages.length,'reading pages');
  return {catalog,assets,shell,pages,version};
}
async function main(){
  if([process.env.CF_PAGES_BRANCH,process.env.WORKERS_CI_BRANCH].some(b=>b&&b!=='web-app'))throw Error('Preview deployment is restricted to web-app');
  const {local,ref}=selectSource(process.env);
  const input=await sources(local,ref);
  build(input);
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
module.exports=build;

module.exports.planner=()=>emit({planner:true,subject:'General Surgery',ref:'planner-only-v1',chapters:[]},new Map(),path.join(root,'.preview-dist'));
