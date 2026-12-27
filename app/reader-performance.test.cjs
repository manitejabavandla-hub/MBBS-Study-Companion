const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(__dirname+'/app.js','utf8');
const code=source.slice(source.indexOf('const completionPrefix='),source.indexOf('function progressRow('));
test('category summaries count once per group and refresh after local storage sync',()=>{
  const ids=Array.from({length:80},(_,i)=>'q'+i);
  let reads=0,fail=false;
  const group={get ids(){reads++;return ids}};
  const local=new Map([['demo-complete-v1-q0','1']]);
  const context=vm.createContext({readerPrefix:'demo-',catalog:{chapters:[{groups:[group]}]},localStorage:{getItem(k){if(fail)throw Error('storage');return local.get(k)}}});
  vm.runInContext(code,context);
  context.group=group;reads=0;
  assert.equal(vm.runInContext('Array.from({length:80},()=>categorySummary(group)).every(s=>s==="1 of 80 complete")',context),true);
  assert.equal(reads,1);
  local.set('demo-complete-v1-q1','1');
  assert.equal(vm.runInContext('loadProgress();categorySummary(group)',context),'2 of 80 complete');
  assert.equal(vm.runInContext('completed.add("q2");categorySummaries=new WeakMap();categorySummary(group)',context),'3 of 80 complete');
  fail=true;
  assert.equal(vm.runInContext('loadProgress();categorySummary(group)',context),'Progress unavailable');
});
