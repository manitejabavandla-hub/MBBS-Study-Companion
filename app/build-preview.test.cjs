const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {spawnSync}=require('node:child_process');
const build=require('./build-preview.cjs'),{sources}=require('./content.cjs');
const local=process.env.NOTES_ROOT||fs.existsSync(__dirname+'/.sources')&&__dirname+'/.sources'||__dirname+'/..';
test('only web-app deploys and only hashed reader assets and install files are published',async t=>{
  const out=fs.mkdtempSync(path.join(__dirname,'.preview-dist-next-'));
  t.after(()=>fs.rmSync(out,{force:true,recursive:true}));
  const denied=spawnSync(process.execPath,[__dirname+'/build-preview.cjs'],{env:{...process.env,WORKERS_CI_BRANCH:'main',NOTES_ROOT:local}});
  assert.notEqual(denied.status,0);assert.match(denied.stderr.toString(),/restricted/);
  const input=await sources(local);
  const {assets,shell,pages,version}=build(input,out);
  const index=assets.get('index.html');
  const accountDetails='<details id="account-identifier" hidden><summary>Account ID</summary>';
  assert.ok(index.includes(accountDetails));
  assert.doesNotMatch(index.replace(accountDetails,''),/<iframe|<details|Today|dock|dashboard|flashcard|assistant|sync\.js/i);
  const firebaseHints=[
    '<link rel="modulepreload" crossorigin="anonymous" href="https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js">',
    '<link rel="modulepreload" crossorigin="anonymous" href="https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js">',
    '<link rel="preconnect" href="https://identitytoolkit.googleapis.com" crossorigin>',
    '<link rel="preconnect" href="https://mbbs-study-companion.firebaseapp.com">',
    '<link rel="preconnect" href="https://accounts.google.com">'
  ];
  let localIndex=index;
  for(const hint of firebaseHints){
    assert.ok(localIndex.includes(hint),hint);
    localIndex=localIndex.replace(hint,'');
  }
  for(const [,href] of localIndex.matchAll(/(?:src|href)="([^"#]+)"/g))assert.ok(shell.includes(href),href);
  for(const name of assets.keys())assert.ok(!/sandbox|recall|study.webp|\.test\.|\.md|\.cjs|theory.html|questions-data/.test(name));
  assert.equal(pages.length,new Set(pages).size);
  assert.equal(assets.get('manifest.webmanifest').toString().includes('"standalone"'),true);
  assert.ok(assets.get('font-license.txt').includes('SIL OPEN FONT LICENSE'));
  assert.match(index,/account-[a-f0-9]{16}\.js" integrity="sha384-/);
  assert.match(index,/id="account-google"/);
  assert.match(index,/id="account-password"/);
  assert.doesNotMatch(index,/catalog-|download|exportNotes/i);
  for(const [file,body] of assets){
    assert.doesNotMatch(file,/pages\/|catalog-|reader\.json/);
    if(file.endsWith('.js'))assert.doesNotMatch(body,/downloadPaper|\.download\s*=|createObjectURL|exportNotes|showSaveFilePicker/);
  }
  for(const page of pages)assert.ok(!fs.existsSync(path.join(out,'app',page)));
  const first=input.pages[0],html=first.html;
  first.html=html.replace('<article>','<article> ');
  const revision=build(input,out);
  assert.notEqual(revision.version,version);
  assert.notEqual(revision.pages[0],pages[0]);assert.equal(revision.pages[1],pages[1]);
  first.html='broken';
  assert.throws(()=>build(input,out));
  assert.ok(!fs.existsSync(path.join(out,'app',revision.pages[0])));
});
test('discovery uses one pinned revision for both papers and follows new directory links',async t=>{
  const sample=await sources(local);
  const ref='1'.repeat(40),paths=[];
  t.mock.method(globalThis,'fetch',async url=>{
    if(url.endsWith('/commits/main'))return Response.json({sha:ref});
    assert.ok(url.includes('/'+ref+'/'));
    const file=url.split('/'+ref+'/')[1];
    paths.push(file);
    return new Response(file==='paper2/index.html'?'<a href="test.html">A</a><a href="new.html">B</a>':sample.pages[0].html);
  });
  const src=await sources();
  assert.deepEqual(paths,['theory.html','paper2/index.html','paper2/test.html','paper2/new.html']);
  assert.equal(src.ref,ref);
});
