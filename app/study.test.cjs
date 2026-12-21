const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const file=name=>fs.readFileSync(__dirname+'/'+name,'utf8');
const paths=['theory.html',...['thyroid','parathyroid','breast','uppergi','intestine','obstruction','appendix','rectum'].map(x=>'paper2/'+x+'.html')];
const rows=require('./questions.cjs')(__dirname+'/..',paths);
function node(tag){
  return {tagName:tag?.toUpperCase(),children:[],value:'',append(...a){this.children.push(...a)},
    replaceChildren(...a){this.children=a},setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]},
    addEventListener(){},focus(){},scrollIntoView(){this.scrolled=true}};
}
function setup(storage={}){
  const html=file('index.html'),events={};
  const ids=Object.fromEntries([...html.matchAll(/id="(.*?)"/g)].map(m=>[m[1],node()]));
  const filters=[node(),node(),node()];
  ids.qSort.value='top';ids.paper.value='all';
  const ctx=vm.createContext({document:{createElement:node,getElementById:k=>ids[k],hidden:false,addEventListener(){},
    querySelectorAll:s=>s.includes('paper-filter')?filters:[],body:{classList:{toggle(){}}}},
    navigator:{onLine:true},history:{replaceState(){}},location:{hash:''},scrollTo(){},setInterval(){},clearInterval(){},
    addEventListener:(k,f)=>(events[k]??=[]).push(f),crypto:globalThis.crypto,URL,Blob,TextEncoder,TextDecoder,
    localStorage:{getItem:k=>storage[k]??null,setItem:(k,v)=>storage[k]=v},examQuestions:rows});
  ctx.window=ctx;
  const run=s=>vm.runInContext(s,ctx);
  for(const [,script] of html.matchAll(/<script defer src="([^"]+)"/g))if(script!=='questions-data.js')run(file(script));
  const goto=hash=>{ctx.location.hash=hash;for(const fn of events.hashchange)fn()};
  return {ctx,ids,run,goto,storage};
}
test('year groups and aliases lead to chapters or personal decks',()=>{
  const {goto,run,ids}=setup();
  goto('#subjects');
  assert.equal(run('new Set(subjectNames).size'),21);
  assert.equal(ids.chapters.hidden,true);
  ids.subjectSearch.value='OBG';ids.subjectSearch.oninput();
  assert.equal(ids.subjectList.children[1].children[0].children[0].textContent,'Obstetrics & Gynaecology');
  goto('#home');
  assert.equal(ids.chapters.hidden,false);
});
test('HAQ filters combine, reset, paginate and reveal the correct answer',()=>{
  const {ids,goto}=setup();
  goto('#haqs');
  assert.equal(ids.questionList.children.length,15);
  ids.moreQ.onclick();
  assert.equal(ids.questionList.children.length,30);
  ids.qType.value='SAQ';ids.qPaper.value='2';ids.findQ.value='storm thyroid';ids.findQ.oninput();
  assert.equal(ids.questionList.children.length,1);
  const q=rows.find(x=>x.title==='Thyroid storm');
  const link=ids.questionList.children[0].children.at(-1).children[0];
  assert.equal(link.href,'#answer/'+q.id);
  goto(link.href);
  const frame=ids.page.children[0];
  const entry=node('details');
  entry.parentElement=node('details');
  entry.querySelector=()=>({textContent:q.label+q.title});
  frame.isConnected=true;
  frame.contentDocument={querySelector:()=>true,querySelectorAll:()=>({[q.position]:entry}),addEventListener(){}};
  frame.onload();
  assert.ok(entry.open&&entry.parentElement.open&&entry.scrolled);
  assert.equal(ids.back.href,'#haqs');
  goto('#haqs');ids.resetQ.onclick();
  assert.equal(ids.qCount.textContent,'203 of 203 HAQs');
  goto('#answer/invalid');assert.equal(ids.reader.hidden,true);
});
test('IST midnight, retry minutes, increasing intervals and calendar alarms',()=>{
  const {run,ids}=setup();
  const before=Date.parse('2026-12-21T18:29:59Z');
  assert.equal(run("dueTime(schedule(null,'Hard',"+before+"))"),Date.parse('2026-12-22T02:30:00Z'));
  assert.equal(run("dueTime(schedule(null,'Hard',"+(before+1000)+"))"),Date.parse('2026-12-23T02:30:00Z'));
  assert.equal(run("dueTime(schedule(null,'Again',100))"),600100);
  assert.equal(run("schedule({interval:2},'Good',0).interval"),5);
  assert.equal(run("schedule({interval:250},'Easy',0).interval"),365);
  assert.equal(run("schedule({interval:2},'Again',0).interval"),0);
  assert.match(run('calendarText(true,'+before+')'),/DTSTART:20261222T023000Z[\s\S]*RRULE:FREQ=DAILY[\s\S]*TRIGGER:PT0S/);
  ids.reviewTime.value='09:30';ids.reviewTime.onchange();
  assert.match(run('calendarText(true,'+before+')'),/DTSTART:20261222T040000Z/);
});
test('HAQ to card, reveal, grade and restore after reload',()=>{
  const {ids,run,goto,storage}=setup();
  goto('#haqs');
  ids.questionList.children[0].children.at(-1).children[1].onclick();
  goto('#review');
  assert.equal(run('active.stars'),7);
  const face=ids.session.children[0];
  face.children.at(-1).onclick();
  face.children.at(-1).children[2].onclick();
  const restored=setup(storage);
  assert.equal(restored.run('queue(bank).later.length'),1);
  assert.equal(restored.run('queue(bank).fresh.length'),202);
  assert.match(restored.run('calendarText(false)'),/BEGIN:VEVENT/);
  assert.doesNotMatch(restored.run('calendarText(false)'),/thyroid|RRULE/i);
});
test('personal cards in other subjects, overdue reminders and settings',()=>{
  const {goto,ids,storage,run}=setup();
  goto('#review/1');ids.addCard.onclick();
  assert.equal(ids.cardSubject.value,'General Medicine');
  ids.front.value='Example';ids.reverse.value='Student content';
  ids.editor.onsubmit({preventDefault(){}});
  assert.equal(run('myCards().length'),1);
  run('reviews[active.id]={retry:1,interval:0,updated:1}; saveStudy()');
  goto('#home');
  assert.equal(ids.badge.textContent,1);
  assert.equal(ids.reminder.hidden,false);
  ids.alerts.checked=false;ids.alerts.onchange();
  assert.equal(setup(storage).ids.reminder.hidden,true);
});
