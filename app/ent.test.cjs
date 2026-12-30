const test=require('node:test'),assert=require('node:assert/strict');
const {compile}=require('./content.cjs');
function fixture(paper,uid,type='SAQ'){
  return {paper,file:paper+'/theory.html',html:`<!-- Copyright Test SIL OPEN FONT LICENSE -->data:font/ttf;base64,YQ==
<details class="chapter" id="unit"><summary><div><span>CHAPTER 1</span>Test chapter</div></summary>
<details class="group"><summary>${type}</summary>
<details class="entry" id="${uid}"><summary><div><span>${type} 1</span>Sample prompt</div></summary>
<article><p data-question-id="${uid}" data-answer-marks="6">Example body</p></article></details></details>
<details class="ref"><summary>References</summary><article>Sample reference</article></details></details>`};
}
const surgery=fixture(1,'sample'),ent=fixture('ent','ent-unit-sample');
const build=(...pages)=>compile({pages,ref:'test'});
test('ENT has isolated routes and preserves Surgery page bytes and metadata',()=>{
  const before=build(surgery),after=build(surgery,ent);
  for(const [key,bytes] of before.assets)assert.deepEqual(after.assets.get(key),bytes);
  assert.deepEqual(after.catalog.chapters[0],before.catalog.chapters[0]);
  const group=after.catalog.chapters[1].groups[0];
  assert.equal(JSON.parse(after.assets.get(group.asset)).key,'ent/1/unit/SAQ');
  assert.deepEqual(group.ids,['ent-unit-sample']);
  assert.deepEqual(build(fixture('ent','ent-unit-sample','LAQ')).catalog.chapters[0].groups[0].ids,group.ids);
});
test('reject missing, changed or duplicate ENT identity and missing marks',()=>{
  for(const html of [ent.html.replace('data-question-id','class'),ent.html.replace('ent-unit-sample','another'),ent.html.replace('data-answer-marks','class')])
    assert.throws(()=>build({...ent,html}),/ENT/);
  assert.throws(()=>build(ent,ent),/Duplicate content IDs/);
});
test('Library routes resolve across categories and preserve the original PYQ route',()=>{
  const js=require('node:fs').readFileSync(__dirname+'/app.js','utf8');
  const catalog=build(surgery,ent).catalog;
  catalog.pyqs=Array(6).fill({count:1});
  const resolve=require('node:vm').runInNewContext(
    js.slice(js.indexOf('const hasEnt='),js.indexOf('const read='))+
    js.slice(js.indexOf('function resolveKey('),js.indexOf('function lastReading('))+';resolveKey',{catalog});
  assert.equal(resolve('ent/1').paper,'ent');
  assert.equal(resolve('ent/1/unit').c.title,'Test chapter');
  assert.equal(resolve('ent/1/unit/LAQ/ent-unit-sample').key,'ent/1/unit/SAQ');
  assert.equal(resolve('surgery/1/unit/SAQ').paper,1);
  assert.equal(resolve('surgery/ent/unit').key,'subjects');
  catalog.chapters.pop();
  assert.equal(resolve('ent/1').key,'subjects');
  assert.equal(resolve('pyqs/5').pyq,5);
});
test('Ophthalmology keeps its own question routes and PYQ booklet',()=>{
  const oph=fixture('oph','oph-unit-sample');
  const {catalog,assets}=build(surgery,ent,oph);
  const group=catalog.chapters[2].groups[0];
  assert.equal(JSON.parse(assets.get(group.asset)).key,'oph/1/unit/SAQ');
  assert.throws(()=>build(surgery,fixture('oph','ent-unit-sample')),/Ophthalmology/);
  catalog.pyqs=Array(6).fill({count:1});
  const js=require('node:fs').readFileSync(__dirname+'/app.js','utf8');
  const resolve=require('node:vm').runInNewContext(
    js.slice(js.indexOf('const hasEnt='),js.indexOf('const read='))+
    js.slice(js.indexOf('function resolveKey('),js.indexOf('function lastReading('))+';resolveKey',{catalog});
  assert.equal(resolve('oph/1/unit/SAQ/oph-unit-sample').anchor,'oph-unit-sample');
  assert.equal(resolve('oph/1').paper,'oph');
  assert.equal(resolve('ent/1').paper,'ent');
  assert.equal(resolve('oph/2').key,'subjects');
  catalog.chapters.pop();
  assert.equal(resolve('oph/1').key,'subjects');
  assert.equal(resolve('pyqs/4').pyq,4);
});
