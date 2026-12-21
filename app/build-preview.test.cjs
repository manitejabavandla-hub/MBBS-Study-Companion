const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {spawnSync} = require('node:child_process');

test('preview copies only public assets and rejects other branches', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(),'mbbs-preview-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const files = ['app/index.html','app/app.css','app/app.js','app/study.js','app/review.js','app/activity.js','app/exam.js','app/sync.js','app/assistant.js','app/today.js','app/study.webp','app/sw.js','app/manifest.webmanifest','app/icon.svg','app/180.png','app/192.png','app/512.png','index.html','theory.html','nutrition.html','misc.html','wounds.html','infections.html','ulcer.html','arteries.html','veins.html','lymph.html','skin.html','burns.html','neoplasms.html','surgery.html','paper2/index.html','paper2/thyroid.html','paper2/parathyroid.html','paper2/breast.html','paper2/uppergi.html','paper2/intestine.html','paper2/obstruction.html','paper2/appendix.html','paper2/rectum.html'];
  const excluded = ['app/sandbox/server.mjs','app/sandbox/index.html','app/test.cjs','app/.env','README.md','paper2/build_index.py'];
  for (const name of [...files,...excluded]) {
    const file=path.join(root,name);
    fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,name);
  }
  const script=path.join(root,'app/build-preview.cjs');
  fs.copyFileSync(path.join(__dirname,'build-preview.cjs'),script);
  fs.writeFileSync(path.join(root,'app/recall.json'),'{}');
  fs.copyFileSync(path.join(__dirname,'questions.cjs'),path.join(root,'app/questions.cjs'));
  for(const name of files.filter(n=>n==='theory.html'||n.startsWith('paper2/')&&!n.endsWith('index.html'))){
    fs.writeFileSync(path.join(root,name),'<details class="chapter"><summary><div><span>1</span>Topic</div></summary><details class="entry"><summary><div><span>SAQ 1</span>Title</div></summary><article><li>Answer</li></article></details></details>');
  }
  const run=branch=>spawnSync(process.execPath,[script],{env:{...process.env,CF_PAGES_BRANCH:branch},encoding:'utf8'});
  const out=path.join(root,'app/.preview-dist');
  assert.notEqual(run('main').status,0);
  assert.equal(fs.existsSync(out),false);
  assert.equal(run('web-app').status,0);
  const walk=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.relative(out,path.join(dir,e.name))]);
  assert.deepEqual(walk(out).sort(),[...files,'app/questions-data.js'].sort());
  for(const name of files) assert.equal(fs.readFileSync(path.join(out,name),'utf8'),fs.readFileSync(path.join(root,name),'utf8'));
  fs.writeFileSync(path.join(out,'stale.txt'),'old');
  assert.equal(run('web-app').status,0);
  assert.equal(fs.existsSync(path.join(out,'stale.txt')),false);
  const original=fs.readFileSync(path.join(root,'theory.html'),'utf8');
  fs.unlinkSync(path.join(root,'theory.html'));
  assert.notEqual(run('web-app').status,0);
  assert.equal(fs.readFileSync(path.join(out,'theory.html'),'utf8'),original);
});
