const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const src=file=>require('node:fs').readFileSync(__dirname+'/'+file+'.js','utf8');
const w=src('workspace'),a=src('app');
test('revision keeps priority order and distributes every question once',()=>{
  const plan=vm.runInNewContext(w.slice(w.indexOf('function examBatches('))+';examBatches');
  for(const n of [0,1,11])for(const days of [0,3,20]){
    const q=Array.from({length:n},(_,i)=>i),groups=plan(q,days);
    assert.deepEqual([...groups.flat()],q);
    assert.equal(groups.length,Math.min(n,days||1));
  }
});
test('booklet search preserves page indices and handles sparse chunks',()=>{
  const find=vm.runInNewContext(a.slice(a.indexOf('function bookletMatches('),a.indexOf('async function showPyqs'))+';bookletMatches');
  const pages=[,,[0,[['One-two'],['Three']]]];
  assert.equal(find(pages,'THREE one')[0][0],2);
  assert.equal(find(pages,'...').length,0);
  assert.equal(find(pages,'one missing').length,0);
});
test('reconnect respects opt-out and retries once',()=>{
  let online,count=0,opt='1';
  const retry=vm.runInNewContext(w.slice(w.indexOf('const reconnectJobs'),w.indexOf('function studyCloud('))+';retryOnline',{addEventListener:(_,fn)=>online=fn,active:false,document:{documentElement:{dataset:{}}},read:()=>opt});
  const queue=()=>retry('journal',{isConnected:true},()=>count++);
  queue();opt='0';online();assert.equal(count,0);
  opt='1';queue();queue();online();online();assert.equal(count,1);
});
