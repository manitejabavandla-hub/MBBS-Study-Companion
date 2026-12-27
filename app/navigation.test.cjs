const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {sources,compile}=require('./content.cjs');
const local=process.env.NOTES_ROOT||fs.existsSync(__dirname+'/.sources')&&__dirname+'/.sources'||__dirname+'/..';
const ready=sources(local).then(compile);
const turn=()=>new Promise(resolve=>setImmediate(resolve));
class Node{
  constructor(tag,text=''){
    this.style={setProperty:(k,v)=>this.style[k]=v};this.tag=tag;this.textContent=text;this.children=[];this.dataset={};this.classList={items:new Set(),toggle(k,on){if(on)this.items.add(k);else this.items.delete(k)},contains(k){return this.items.has(k)}};
  }
  append(...args){for(const x of args){x.parent=this;this.children.push(x)}}
  prepend(x){this.children.unshift(x)}
  replaceChildren(...args){this.children=[];this.append(...args)}
  replaceWith(x){this.parent.children[this.parent.children.indexOf(this)]=x}
  get childElementCount(){return this.children.length}
  get text(){return this.textContent+this.children.map(n=>n.text).join(' ')}
  setAttribute(k,v){this[k]=v}
  insertAdjacentHTML(_,html){this.html=html}
  querySelectorAll(){return []}
  addEventListener(name,listener){this['listen'+name]=listener}
  get firstElementChild(){return this.children[0]}
  showModal(){this.open=true}
  close(){this.open=false;this.onclose?.()}
  getAttribute(name){return this[name]??null}
  focus(){}
  getBoundingClientRect(){return {top:60,bottom:60,height:1000}}
}
async function boot(storage={},disk=new Map(),offline=false,hash=''){
  const {catalog,assets}=await ready;
  const file=name=>fs.readFileSync(__dirname+'/'+name,'utf8');
  const ids=Object.fromEntries([...file('index.html').matchAll(/id="(.*?)"/g)].map(m=>[m[1],new Node(m[1])]));
  const events={},calls=[];
  const store={match:async k=>disk.get(k)?.clone(),put:async(k,v)=>disk.set(k,v),delete:async k=>disk.delete(k)};
  const ctx=vm.createContext({readerPrefix:"mbbs-",TextDecoder,TextEncoder,notesCatalog:catalog,location:{hash},history:{},performance,console,MessageChannel,crypto:globalThis.crypto,
    localStorage:{get length(){return Object.keys(storage).length},key:i=>Object.keys(storage)[i],getItem:key=>storage[key]??null,removeItem:k=>delete storage[k],setItem:(k,v)=>storage[k]=v},
    matchMedia:()=>({matches:false}),scrollY:0,scrollTo:(x,y)=>{ctx.scrollY=y},clearTimeout,setTimeout,
    requestAnimationFrame:()=>{},requestIdleCallback:fn=>{ctx.idle=fn},
    document:{documentElement:new Node('html'),fullscreenElement:null,getElementById:k=>ids[k],querySelector:()=>({}),body:new Node('body'),addEventListener(){},
      createElementNS:(_,t)=>new Node(t),createElement:t=>new Node(t)},Option:class extends Node{constructor(t,v){super('option',t);this.value=v}},
    addEventListener:(k,f)=>events[k]=f,caches:{open:async()=>store},navigator:{onLine:!offline},
    fetch:async url=>{calls.push(url);if(!ctx.navigator.onLine)throw Error('offline');return new Response(assets.get(url))}});
  ctx.readCategory=ctx.fetch;
  const run=s=>vm.runInContext(s,ctx);
  run(file('offline.js'));
  run(file('notes.js'));
  run(file('app.js'));
  const settle=async()=>{await Promise.allSettled([...run("pages.values()")]);await turn()};
  const goto=async path=>{ctx.location.hash='#'+path;events.hashchange();await settle()};
  await settle();
  return {settle,ctx,ids,run,goto,calls,storage,disk,catalog};
}
test('home is searchable, year grouped and free of legacy UI, with paper and chapter drilldown',async()=>{
  const a=await boot(),v=a.ids.view;
  assert.equal(v.children[0].text,'Subjects');
  assert.equal(v.children.at(-1).children.length,8);
  const subjects=v.children.at(-1).children.flatMap(n=>n.children);
  assert.equal(subjects.length,14);
  assert.deepEqual(subjects.filter(n=>n.href).map(n=>n.href),['#surgery']);
  assert.equal(v.text.match(/Notes coming soon/g).length,subjects.length-1);
  assert.doesNotMatch(v.text,/Today|Flashcards|Progress|Streak|assistant/i);
  const input=v.children[1];input.value='OBG';input.oninput();assert.match(v.text,/Obstetrics/);
  await a.goto('surgery');
  assert.deepEqual(v.children.at(-1).children.map(n=>n.href),['#surgery/1','#surgery/2']);
  for(const p of [1,2]){
    await a.goto('surgery/'+p);
    const chapters=a.catalog.chapters.filter(c=>c.paper===p);
    assert.equal(v.children.at(-1).children.length,chapters.length);
    for(const c of chapters){
      await a.goto('surgery/'+p+'/'+c.id);
      const links=v.children.at(-1).children;
      assert.equal(links.length,c.groups.length);
      assert.ok(links.every((l,i)=>l.text.includes(c.groups[i].count+' question')&&l.text.includes('marks')));
    }
  }
  assert.equal(a.calls.length,0);
  await a.goto('today');assert.equal(v.children[0].text,'Subjects');
});
test('every category renders complete serial answers at once with references, no unrelated questions',async()=>{
  const a=await boot();
  for(const c of a.catalog.chapters)for(const g of c.groups){
    await a.goto('surgery/'+c.paper+'/'+c.id+'/'+g.type);
    const data=JSON.parse((await ready).assets.get(g.asset)),doc=a.ids.view.children.at(-1);
    assert.equal(doc.children.length,2*g.count+1);
    assert.equal(a.ids.jump.children.length,g.count+1);
    for(const [i,q] of data.questions.entries()){
      const n=doc.children[2*i];
      assert.equal(doc.children[2*i+1].children[0].textContent,'Mark complete');
      assert.equal(n.html,q.answer);assert.equal(n.dataset.id,q.id);
      assert.equal(n.children[0].textContent,q.label);assert.equal(n.children[1].textContent,q.title);
    }
    assert.equal(doc.children.at(-1).html,data.references);
  }
  assert.equal(a.calls.length,a.catalog.chapters.reduce((n,c)=>n+c.groups.length,0));
});
test('a chapter never downloads answers and a cold offline reader cannot access an old cached paper',async()=>{
  const a=await boot();
  await a.goto('surgery/1/ch1');
  assert.equal(a.calls.length,0);
  assert.doesNotMatch(a.ids.view.text,/download|offline/i);
  await a.goto('surgery/1/ch1/LAQ');
  assert.equal(a.calls.length,1);assert.equal(a.disk.size,0);
  const asset=a.catalog.chapters[0].groups[0].asset;
  a.disk.set(asset,await a.ctx.fetch(asset));
  const b=await boot(a.storage,a.disk,true);
  await b.goto('surgery/1/ch1/LAQ');
  assert.match(b.ids.view.text,/Connect to the internet/);
  assert.doesNotMatch(b.ids.view.text,/Hypovolaemic/);
  b.ctx.navigator.onLine=true;
  b.ids.view.children.at(-1).onclick();await b.settle();
  assert.equal(b.run('active.group.type'),'LAQ');
});
test('Resume keeps question anchor and relative offset after reflow and retains previous user data',async()=>{
  const a=await boot({'mbbs-reviews':'unchanged','mbbs-theme':'dark'});
  await a.goto('surgery/1/ch1/LAQ');
  a.run('active.nodes.forEach((n,i)=>n.getBoundingClientRect=()=>({height:1000,top:60+i*1000-scrollY}))');
  a.ctx.scrollY=1350;await a.goto('subjects');
  assert.match(a.ids.view.text,/Continue studying/);
  assert.equal(JSON.parse(a.storage['mbbs-reading']).offset,350);
  const b=await boot(a.storage);
  const resume=b.ids.view.children[1];resume.onclick({});
  await b.goto(resume.href.slice(1));
  assert.equal(b.ctx.scrollY,350);
  b.run('active.nodes[1].getBoundingClientRect=()=>({height:2000,top:60+1000-scrollY});restore({id:active.nodes[1].dataset.id,height:1000,offset:350,ratio:.35})');
  assert.equal(b.ctx.scrollY,1700);
  assert.equal(b.storage['mbbs-reviews'],'unchanged');
  assert.equal(b.ids.theme['aria-label'],'Light mode');
  b.ids.theme.onclick();assert.equal(b.storage['mbbs-theme'],'light');
});
test('a slow request cannot overwrite a newer screen',async()=>{
  const a=await boot();
  a.run("navigate('surgery/1/ch1/LAQ');navigate('subjects')");
  await turn();
  assert.equal(a.ids.view.children[0].text,'Subjects');
  assert.equal(a.run('active'),null);
});
test('index jumps to the selected OR alternative and mixed mark choices remain readable',async()=>{
  const a=await boot();
  const group=a.catalog.chapters[0].groups.find(g=>g.type==='SAQ');
  if(group.marks.includes('3'))assert.equal(group.marks,'3 or 6–7');
  await a.goto('surgery/1/ch1/LAQ');
  a.run('active.nodes.forEach((n,i)=>n.getBoundingClientRect=()=>({height:1200,top:60+i*1200-scrollY}))');
  a.ids.jump.value=a.ids.jump.children[2].value;
  a.ids.jump.onchange();
  assert.equal(a.ctx.scrollY,1200);
  const pos=JSON.parse(a.storage['mbbs-reading']);
  assert.equal(pos.id,a.ids.jump.children[2].value);
  assert.ok(pos.uid);
});
test('even a well-formed changed response fails integrity validation and can be retried',async()=>{
  const a=await boot();
  a.ctx.readCategory=async path=>new Response((await (await a.ctx.fetch(path)).text())+' ');
  await a.goto('surgery/1/ch1/LAQ');
  assert.match(a.ids.view.text,/Retry/);
  assert.equal(a.run('active'),null);
  a.ctx.readCategory=a.ctx.fetch;
  a.ids.view.children.at(-1).onclick();await a.settle();
  assert.equal(a.run('readyPages.size'),1);
  assert.equal(a.calls.length,2);
});
test('seven text sizes persist independently from font and keep the reader anchored',async()=>{
  const a=await boot({'mbbs-textSize':'900'});
  assert.equal(a.ids.fontScale.textContent,'100%');
  await a.goto('surgery/1/ch1/LAQ');
  a.run('active.nodes.forEach((n,i)=>n.getBoundingClientRect=()=>({height:scale*10,top:60+i*scale*10-scrollY}))');
  a.ctx.scrollY=1300;
  await a.ids.larger.onclick();
  assert.equal(a.ctx.scrollY,1430);
  await a.ids.plainFont.onclick();
  const b=await boot(a.storage);
  assert.equal(b.ids.fontScale.textContent,'110%');
  assert.equal(b.ids.plainFont['aria-pressed'],true);
  for(let i=0;i<9;i++)await b.ids.larger.onclick();
  assert.equal(b.ids.larger.disabled,true);
  for(let i=0;i<9;i++)await b.ids.smaller.onclick();
  assert.equal(b.ids.smaller.disabled,true);
  await b.ids.resetSize.onclick();
  assert.equal(b.ids.fontScale.textContent,'100%');
});
test('every category needs a fresh request on re-entry and never writes a paper to disk',async()=>{
  const a=await boot();
  for(const chapter of a.catalog.chapters)for(const g of chapter.groups){
    const path='surgery/'+chapter.paper+'/'+chapter.id+'/'+g.type;
    const start=a.calls.length;
    for(let i=0;i<2;i++){
      await a.goto(path);
      assert.equal(a.run('active.group.asset'),g.asset);
      await a.goto('subjects');
      assert.equal(a.run('pages.size'),0);
    }
    assert.equal(a.calls.length,start+2);
    assert.equal(a.disk.size,0);
  }
});
test('annotation storage is per question and persists literal text and strokes across restarts',async()=>{
  const a=await boot();
  const uid=a.catalog.chapters[0].groups[0].ids[0];
  a.ctx.uid=uid;
  a.run("var draft=makeMark('One two three',4,7);draft.style='yellow';draft.body='<i>literal</i>';draft.lines=[[10,20,30,40]]");
  assert.equal(a.run('storeMark(uid,draft)'),'');
  assert.equal(a.run("annotations('other').length"),0);
  const b=await boot(a.storage);
  b.ctx.uid=uid;
  b.run('var note=annotations(uid)[0]');
  assert.equal(b.run('note.quote'),'two');
  assert.equal(b.run('note.body'),'<i>literal</i>');
  assert.equal(b.run('note.style'),'yellow');
  assert.equal(b.run('note.lines[0].join()'),'10,20,30,40');
  assert.equal(b.run("storeMark(uid,{...note,body:'updated'})"),'');
  assert.match(b.run('storeMark(uid,note,true)'),/changed/);
  assert.equal(b.run('storeMark(uid,annotations(uid)[0],true)'),'');
  assert.equal(a.run('annotations(uid).length'),0);
});
test('anchoring follows unique quotes, protects changed passages and resolves overlaps',async()=>{
  const a=await boot();
  a.run("var text='the original passage',note=makeMark(text,4,12)");
  assert.equal(a.run("locate('new '+text,note)"),8);
  assert.equal(a.run("locate('rewritten',note)"),-1);
  assert.equal(a.run("locate('original or original',note)"),-1);
  assert.equal(a.run('locateOverlap(text,[note],makeMark(text,0,7))===note'),true);
  assert.equal(a.run('locateOverlap(text,[note],makeMark(text,13,text.length))'),undefined);
  assert.equal(a.run("makeMark('   ',0,3)"),null);
  assert.equal(a.run("makeMark('x'.repeat(4001),0,4001)"),null);
});
test('quota failures and unreadable local data cannot silently replace existing notes',async()=>{
  const a=await boot({'mbbs-ink-v1-A':'invalid'});
  a.run("var mark=makeMark('original',0,8)");
  assert.match(a.run("storeMark('A',mark)"),/Could not read/);
  assert.equal(a.storage['mbbs-ink-v1-A'],'invalid');
  assert.match(a.run("storeMark('B',{...mark,style:'noteOnly'})"),/Write/);
  a.ctx.localStorage.setItem=()=>{throw Error('quota')};
  assert.match(a.run("storeMark('B',mark)"),/Not saved/);
});
test('handwriting uses relative pad coordinates, ignores secondary touches and can undo strokes',async()=>{
  const a=await boot(),pad=a.ids.ink;
  pad.width=1080;pad.height=570;
  pad.getBoundingClientRect=()=>({left:20,top:15,width:540,height:285});
  pad.setPointerCapture=()=>{};
  pad.getContext=()=>({beginPath(){},clearRect(){},moveTo(){},lineTo(){},stroke(){}});
  a.run('editor={mark:{lines:[]}}');
  pad.onpointerdown({button:0,pointerId:1,clientX:60,clientY:45});
  pad.onpointermove({pointerId:2,clientX:100,clientY:95});
  pad.onpointermove({pointerId:1,clientX:120,clientY:115});
  pad.onpointerup({pointerId:1});
  assert.equal(a.run('editor.mark.lines[0].join()'),'80,60,200,200');
  a.ids.undoStroke.onclick();
  assert.equal(a.run('editor.mark.lines.length'),0);
});
async function backupFixture(){
  const a=await boot({'mbbs-theme':'dark','unrelated':'unrelated'});
  for(const chapter of a.catalog.chapters.slice(0,2)){
    a.ctx.uid=chapter.groups[0].ids[0];
    assert.equal(a.run("storeMark(uid,{...makeMark('example',0,7),body:'<b>literal</b>',lines:[[3,4,9,12]]})"),'');
  }
  return JSON.parse(a.run('JSON.stringify(backupData())'));
}
test('backup preserves ink and literal text across chapters, merging without replacing edits',async()=>{
  const data=await backupFixture();
  assert.equal(data.entries.length,2);
  assert.doesNotMatch(JSON.stringify(data),/unrelated|mbbs-theme/);
  const a=await boot();
  a.ctx.data=data;
  data.entries.push({uid:'retired',marks:data.entries[1].marks});
  assert.equal(a.run('var plan=restorePlan(data);plan.unavailable'),1);
  assert.equal(a.run('applyRestore(plan)'),2);
  assert.equal(a.run('restorePlan(data).added'),0);
  a.ctx.uid=data.entries[0].uid;
  assert.deepEqual(JSON.parse(a.run('JSON.stringify(annotations(uid))')),data.entries[0].marks);
  assert.equal(a.run("storeMark(uid,{...annotations(uid)[0],body:'edited'})"),'');
  assert.equal(a.run('applyRestore(restorePlan(data))'),0);
  assert.equal(a.run('annotations(uid)[0].body'),'edited');
});
test('invalid backups cannot partially write, stale previews and full storage are recoverable',async()=>{
  const a=await boot(),data=await backupFixture();
  for(const bad of [{start:-1},{style:'foo'},{lines:[[1]]},{lines:[['2',3]]},{quote:''},{id:12},{body:'a'.repeat(2401)}]){
    a.ctx.data=structuredClone(data);
    Object.assign(a.ctx.data.entries[1].marks[0],bad);
    assert.throws(()=>a.run('applyRestore(restorePlan(data))'));
    assert.equal(Object.keys(a.storage).length,0);
  }
  a.ctx.data=data;
  const original=a.ctx.localStorage.setItem;
  a.ctx.localStorage.setItem=(k,v)=>{if(Object.keys(a.storage).length)throw Error('full');original(k,v)};
  assert.equal(a.run('applyRestore(restorePlan(data))'),1);
  a.ctx.localStorage.setItem=original;
  a.run('var pending=restorePlan(data)');
  a.ctx.uid=data.entries[1].uid;
  a.run("storeMark(uid,makeMark('new note',0,3))");
  assert.equal(a.run('applyRestore(pending)'),0);
  assert.equal(a.run('applyRestore(restorePlan(data))'),1);
  assert.equal(a.run('annotations(uid).length'),2);
});
test('focus uses the page edge, exits on tap and never carries over to another route',async()=>{
  const a=await boot();
  await a.goto('surgery/1/ch1/LAQ');
  a.ids.type.onclick();
  a.ids.focusMode.onclick();
  assert.equal(a.ids.readingSettings.open,false);
  assert.equal(a.ids.exitFocus.hidden,false);
  assert.equal(a.run('readingTop()'),0);
  a.ids.view.listenclick({target:{closest:()=>null}});
  assert.equal(a.run('focused'),false);
  assert.equal(a.run('readingTop()'),60);
  a.ids.focusMode.onclick();
  await a.goto('subjects');
  assert.equal(a.ids.exitFocus.hidden,true);
  assert.equal(a.run('focused'),false);
});
test('table and SVG zoom stay bounded and preserve the original content and local paint references',async()=>{
  const a=await boot();
  a.ctx.getComputedStyle=()=>({font:'16px system-ui'});
  const {pan,viewer,zoomValue,zoomIn,zoomOut,fitView,closeViewer}=a.ids;
  Object.assign(pan,{clientHeight:450,clientWidth:300,scrollHeight:800,scrollWidth:900,scrollTop:0,scrollLeft:0});
  const diagram={id:'front',fill:'url(#net)','aria-labelledby':'title',cloneNode(){return Object.assign(new Node('svg'),this)}};
  const table={tagName:'TABLE',cloneNode(){return Object.assign(new Node('table'),this)}};
  for(const [kind,source] of [['diagram',diagram],['table',table]]){
    a.ctx.source=source;a.ctx.kind=kind;
    const container={after(el){this.button=el}};
    a.ctx.container=container;
    a.run('addExpand(container,source,kind)');
    assert.equal(container.button.text,'');
    assert.equal(container.button['aria-label'],'Enlarge '+kind);
    container.button.onclick();
    assert.equal(viewer.open,true);
    assert.equal(zoomValue.textContent,'100%');
    assert.equal(zoomOut.disabled,true);
    for(let i=0;i<10;i++)zoomIn.onclick();
    assert.equal(zoomValue.textContent,'400%');
    assert.equal(zoomIn.disabled,true);
    const copy=pan.firstElementChild;
    assert.equal(copy.style.width,'400%');
    if(kind==='diagram'){
      assert.equal(copy.fill,'url(#viewer-net)');
      assert.equal(copy['aria-labelledby'],'viewer-title');
      assert.equal(diagram.fill,'url(#net)');
      assert.equal(diagram.id,'front');
    }else assert.match(copy.style.fontSize,/\* 4\)/);
    zoomOut.onclick();
    assert.equal(zoomValue.textContent,'300%');
    fitView.onclick();
    assert.equal(pan.scrollTop,0);
    closeViewer.onclick();
    assert.equal(pan.childElementCount,0);
  }
});

test('historical Paper I links and stored reading positions survive permanent IDs and category moves',async()=>{
  const {catalog}=await ready;
  const moved=catalog.chapters.find(c=>c.paper===1&&c.id==='ch12');
  const group=moved?.groups.find(g=>g.anchors.includes('p1-12-vsaq2'));
  if(!group)return; // older author fixtures
  const index=group.anchors.indexOf('p1-12-vsaq2');
  const uid=group.ids[index],old=group.previousAnchors[index],legacy=group.previousLegacy[index];
  const storage={'mbbs-reading':JSON.stringify({key:'surgery/1/ch12/SAQ',id:old,uid,offset:42,height:1000,ratio:.042})};
  const a=await boot(storage);
  a.ctx.uid=uid;
  assert.equal(a.run("storeMark(uid,makeMark('test passage',0,4))"),'');
  const b=await boot(storage);
  const recent=b.run('lastReading()');
  assert.equal(recent.key,'surgery/1/ch12/VSAQ');
  assert.equal(recent.id,'p1-12-vsaq2');
  assert.equal(recent.offset,42);
  await b.goto('surgery/1/ch12/SAQ/'+old);
  assert.equal(b.run('active.group.type'),'VSAQ');
  assert.equal(b.run("active.nodes.some(n=>n.dataset.uid==="+JSON.stringify(uid)+")"),true);
  b.ctx.uid=uid;
  assert.equal(b.run('annotations(uid).length'),1);
  assert.equal(b.run("legacy("+JSON.stringify(legacy)+").anchor"),'p1-12-vsaq2');
});

test('a new student with no reading history never resolves empty legacy alias slots',async()=>{
  const a=await boot();
  assert.equal(a.run('legacy(null).key'),'subjects');
  assert.equal(a.run('legacy(undefined).key'),'subjects');
  assert.equal(a.run('lastReading()'),null);
});

test('reading location uses logarithmic layout lookups and preserves the exact question offset',async()=>{
  const a=await boot();
  await a.goto('surgery/1/ch1/LAQ');
  const result=a.run(`(()=>{
    let probes=0;
    const original=active.nodes,n=128;
    active.nodes=Array.from({length:n},(_,i)=>({dataset:{uid:'uid'+i,id:'id'+i},getBoundingClientRect(){probes++;return {top:60+i*1000-scrollY,height:1000}}}));
    scrollY=123456;const where=position();
    active.nodes=original;return JSON.stringify({probes,where});
  })()`);
  const {probes,where}=JSON.parse(result);
  assert.ok(probes<=9,'at most nine question bounds for 128 questions');
  assert.equal(where.id,'id123');
  assert.equal(where.offset,456);
});

test('page drawings back up and merge without touching existing annotations or another account',async()=>{
  const a=await boot();
  const g=a.catalog.chapters[0].groups[0],uid=g.ids[0];
  const layout=g.asset+'|794|1000|26|hand|2166136261';
  const stroke={id:'d631a213-35fb-4ac1-8cc6-2d23a650b3a0',tool:'pen',color:'blue',width:4,points:[12,34,90,36]};
  const records=[{layout,strokes:[stroke]}];
  const guest='mbbs-page-ink-v1-'+uid,scope='a'.repeat(64),account='mbbs-account-'+scope+'-page-ink-v1-'+uid;
  a.storage[guest]=JSON.stringify(records);
  a.storage['mbbs-ink-v1-'+uid]='[]';
  const data=JSON.parse(a.run('JSON.stringify(backupData())'));
  assert.deepEqual(data.freehand,[{uid,records}]);
  a.ctx.data=data;
  assert.equal(a.run('restorePlan(data).added'),0);
  a.run("globalThis.readerScope='"+scope+"';document.querySelector=()=>({content:readerScope})");
  assert.equal(a.run('backupData().freehand'),undefined);
  assert.equal(a.run('applyRestore(restorePlan(data))'),1);
  assert.deepEqual(JSON.parse(a.storage[account]),records);
  assert.deepEqual(JSON.parse(a.storage[guest]),records);
  assert.equal(a.storage['mbbs-ink-v1-'+uid],'[]');
  assert.equal(a.run('restorePlan(data).added'),0);
  a.ctx.bad=structuredClone(data);
  a.ctx.bad.freehand[0].records[0].strokes[0].color='<svg>';
  assert.throws(()=>a.run('restorePlan(bad)'));
  a.run("document.querySelector=()=>({content:'invalid'})");
  assert.throws(()=>a.run('backupData()'));
});

test('malformed direct ink backups and stale restore previews do not overwrite saved drawings',async()=>{
  const a=await boot(),g=a.catalog.chapters[0].groups[0],uid=g.ids[0];
  const layout=g.asset+'|794|1000|26|hand|2166136261';
  const stroke={id:'d631a213-35fb-4ac1-8cc6-2d23a650b3a0',tool:'pen',color:'blue',width:4,points:[12,34,90,36]};
  const backup={format:'mbbs-annotations-v1',entries:[],freehand:[{uid,records:[{layout,strokes:[stroke]}]}]};
  a.ctx.data=backup;
  const key='mbbs-page-ink-v1-'+uid;
  a.run('var inkPlan=restorePlan(data)');
  a.storage[key]='[]';
  assert.equal(a.run('applyRestore(inkPlan)'),0);
  assert.equal(a.storage[key],'[]');
  assert.equal(a.run('applyRestore(restorePlan(data))'),1);
  const saved=a.storage[key];
  a.ctx.data.freehand[0].records[0].strokes[0].points=[0,Infinity];
  assert.throws(()=>a.run('restorePlan(data)'));
  assert.equal(a.storage[key],saved);
});

test('drawing input distinguishes stylus, touch and mouse without guessing the pencil brand',async()=>{
  const a=await boot();
  assert.equal(a.run("pageInk.acceptsPointer('pen','pen')"),true);
  for(const type of ['touch','mouse',''])assert.equal(a.run(`pageInk.acceptsPointer(${JSON.stringify(type)},'pen')`),false);
  assert.equal(a.run("pageInk.acceptsPointer('touch','touch')"),true);
  assert.equal(a.run("pageInk.acceptsPointer('pen','touch')"),false);
  assert.equal(a.run("pageInk.acceptsPointer('mouse','all')"),true);
});

test('manual completion persists by stable ID, rolls up across categories and can be undone',async()=>{
  const a=await boot(),groups=a.catalog.chapters.flatMap(c=>c.groups.map(g=>({c,g})));
  const tracked=[];
  for(const type of ['LAQ','SAQ','VSAQ']){
    const {c,g}=groups.find(x=>x.g.type===type);
    const route='surgery/'+c.paper+'/'+c.id;
    await a.goto(route+'/'+type);
    const footer=a.ids.view.children.at(-1).children[1];
    assert.equal(footer.children[0]['aria-pressed'],'false');
    footer.children[0].onclick();
    tracked.push({c,g});
    assert.equal(footer.children[0]['aria-pressed'],'true');
    assert.equal(footer.children[1].text,'1 of '+g.count+' complete');
    await a.goto(route);
    assert.match(a.ids.view.children.at(-1).children[c.groups.indexOf(g)].text,/1 of \d+ complete/);
    await a.goto('surgery/'+c.paper);
    const index=a.catalog.chapters.filter(ch=>ch.paper===c.paper).indexOf(c);
    assert.ok(a.ids.view.children.at(-1).children[index].text.includes(tracked.filter(x=>x.c===c).length+' of '));
  }
  const b=await boot(a.storage);
  await b.goto('surgery');
  for(const p of [1,2])assert.ok(b.ids.view.children.at(-1).children[p-1].text.includes(tracked.filter(x=>x.c.paper===p).length+' of '));
  for(const {c,g} of tracked){
    await b.goto('surgery/'+c.paper+'/'+c.id+'/'+g.type);
    const button=b.ids.view.children.at(-1).children[1].children[0];
    assert.equal(button['aria-pressed'],'true');
    button.onclick();
    assert.equal(button['aria-pressed'],'false');
  }
  assert.equal(b.run('completed.size'),0);
});
test('storage failure never claims a question is complete',async()=>{
  const a=await boot();
  await a.goto('surgery/1/ch1/LAQ');
  a.ctx.localStorage.setItem=()=>{throw Error('quota')};
  const footer=a.ids.view.children.at(-1).children[1];
  footer.children[0].onclick();
  assert.equal(footer.children[0]['aria-pressed'],'false');
  assert.match(footer.children[1].text,/Could not save/);
});
test('revision lists use exact question links, preserve completion and fetch no answers until opened',async()=>{
  const a=await boot();
  const totals=a.catalog.chapters.flatMap(c=>c.groups.flatMap(g=>g.ids)).length;
  const rows=()=>a.ids.view.children.at(-1).children;
  await a.goto('revision/todo');
  assert.equal(rows().length,totals);
  for(const item of rows())assert.ok(a.run('resolveKey('+JSON.stringify(item.href.slice(1))+').anchor'));
  assert.equal(a.calls.length,0);
  const target=rows()[1].href;
  await a.goto(target.slice(1));
  const controls=rows()[3].children;
  controls[2].onclick();
  assert.equal(controls[0]['aria-pressed'],'false');
  controls[0].onclick();
  await a.goto('revision/marked');
  assert.equal(rows().length,1);
  assert.equal(rows()[0].href,target);
  assert.match(rows()[0].text,/Completed/);
  await a.goto('revision/todo');
  assert.equal(rows().length,totals-1);
  await a.goto('revision/done');
  assert.equal(rows().length,1);
  assert.equal(rows()[0].href,target);
  await a.goto(target.slice(1));
  rows()[3].children[2].onclick();
  assert.equal(rows()[3].children[0]['aria-pressed'],'true');
  await a.goto('revision/marked');
  assert.equal(rows().length,0);
  assert.equal(a.calls.length,2);
});
