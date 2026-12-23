const {createHash}=require('node:crypto');
const fs=require('node:fs'),path=require('node:path');
const {sources,compile,digest}=require('./content.cjs');
const {release,selectSource,verifyRelease}=require('./notes-release.cjs');
const root=__dirname;
function build(input,out=path.join(root,'.preview-dist')){
  const {catalog,assets}=compile(input);
  if(input.ref===release.ref)verifyRelease(input,catalog);
  const text=name=>fs.readFileSync(path.join(root,name),'utf8');
  for(const name of ['manifest.webmanifest','180.png','192.png','512.png','icon.svg'])
    assets.set(name,fs.readFileSync(path.join(root,name)));
  let index=text('index.html');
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
  assets.set('index.html',index);
  const shell=[...assets.keys()].filter(k=>!k.startsWith('pages/')&&!k.endsWith('.txt'));
  const pages=[...assets.keys()].filter(k=>k.startsWith('pages/'));
  const version=digest(shell.map(k=>digest(assets.get(k))).join('')+text('sw.js')+JSON.stringify(catalog));
  assets.set('sw.js',text('sw.js'));
  const apiKey=text('account.js').match(/apiKey: "([A-Za-z0-9_-]+)"/)?.[1];
  if(!apiKey||!pages.length)throw Error('Missing authentication or pages');
  const pack={apiKey,catalog,pages:Object.fromEntries(pages.map(p=>[p,assets.get(p)]))};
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
