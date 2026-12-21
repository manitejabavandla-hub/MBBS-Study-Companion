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
  const ctx=vm.createContext({document:{createElementNS:(_,tag)=>node(tag),createElement:node,getElementById:k=>ids[k],hidden:false,addEventListener(){},
    querySelectorAll:s=>s.includes('paper-filter')?filters:[],body:{classList:{toggle(){}}}},
    navigator:{onLine:true},history:{replaceState(){}},location:{hash:''},scrollTo(){},setInterval(){},clearInterval(){},
    addEventListener:(k,f)=>(events[k]??=[]).push(f),crypto:globalThis.crypto,URL,Blob,ArrayBuffer,TextEncoder,TextDecoder,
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
test('progress merges in both directions, including unmarks, personal edits and deletions',()=>{
  const a=setup({'mbbs-saved':'["burns.html"]'}),b=setup();
  b.run("toggle(done,'veins.html');reviews[bank[0].id]=schedule(null,'Hard',1000)");
  a.run("personal['my-00000000-0000-0000-0000-000000000000']={id:'my-00000000-0000-0000-0000-000000000000',subject:surgery,title:'😀',answer:'Hello',updated:1}");
  const merge=(x,y)=>{y.ctx.received=x.run('snapshot()');y.run('mergeProgress(parseProgress(received))')};
  merge(a,b);merge(b,a);
  assert.equal(a.run('done.size'),1);
  assert.equal(b.run('saved.size'),1);
  assert.equal(a.run('reviews[bank[0].id].interval'),1);
  assert.equal(b.run('myCards()[0].title'),'😀');
  b.run("toggle(saved,'burns.html');const id=myCards()[0].id;personal[id]={id,deleted:true,updated:5}");
  merge(b,a);merge(a,b);
  assert.equal(a.run('saved.size'),0);
  assert.equal(a.run('myCards().length'),0);
  assert.equal(setup(a.storage).run('myCards().length'),0);
});
test('rejects malformed or oversize snapshots before applying changes',()=>{
  const a=setup(),before=a.run('snapshot()');
  for(const obj of [{marks:{'saved/other':{value:true,updated:0}}},{personal:{bad:{}}},{reviews:{bad:{}}},{format:'other'}]){
    a.ctx.bad=JSON.stringify({...JSON.parse(before),...obj});
    assert.throws(()=>a.run('mergeProgress(parseProgress(bad))'));
    assert.equal(a.run('snapshot()'),before);
  }
  assert.throws(()=>a.run("parseProgress(' '.repeat(progressLimit+1))"));
});
test('connected channels transmit chunked changes including Unicode and stop at disconnect',()=>{
  const a=setup(),b=setup();
  function connect(x,y){
    x.ctx.link={label:'mbbs',readyState:'open',bufferedAmount:0,send:chunk=>{
      y.ctx.link.onmessage({data:typeof chunk==='string'?chunk:chunk.buffer});
    }};
    x.run('attachChannel(link)');
  }
  connect(a,b);connect(b,a);
  a.run("for(let i=0;i<20;i++){const id='my-'+crypto.randomUUID();personal[id]={id,subject:surgery,title:'Study',answer:'🏥'.repeat(700),updated:1}};saveStudy()");
  assert.equal(b.run('myCards().length'),20);
  assert.equal(b.run('myCards()[0].answer'),'🏥'.repeat(700));
  b.run("toggle(saved,'burns.html')");
  assert.equal(a.run('saved.size'),1);
  a.run("disconnect();toggle(done,'burns.html')");
  assert.equal(b.run('done.size'),0);
});
test('offline passage search keeps sources, unknown queries and recall exercises local',()=>{
  const a=setup();
  assert.equal(a.run("findPassages('what is thyroid storm')[0].q.title"),'Thyroid storm');
  assert.match(a.run("findPassages('clinical features of appendicitis')[0].q.title"),/appendicitis/i);
  assert.equal(a.run("findPassages('nonexistenttopic').length"),0);
  a.ids.ask.value='thyroid storm';a.ids.askForm.onsubmit({preventDefault(){}});
  const sheet=a.ids.matches.children[0];
  sheet.children[4].children[0].onclick();
  const exercise=sheet.children[5];
  assert.match(exercise.children[0].textContent,/_____/);
  exercise.children[1].value='?';
  exercise.children[2].onclick();
  assert.match(exercise.children[3].textContent,/Review the excerpt/);
  assert.match(sheet.children.at(-1).children[0].href,/^#answer\//);
});
test('optional on-device viva uses only published excerpts and releases the model',async()=>{
  const a=setup();
  let sent,closed=false;
  a.ctx.LanguageModel={availability:async()=>'available',create:async()=>({
    prompt:async text=>{sent=text;return 'Practice question?'},destroy(){closed=true}
  })};
  await a.run('checkAI()');
  assert.equal(a.run('aiReady'),true);
  await a.run("viva(findPassages('thyroid storm')[0],$('ask'),$('matches'))");
  assert.match(sent,/Thyroid storm/i);
  assert.ok(closed);
  assert.match(a.ids.matches.textContent,/Practice question/);
  a.ctx.LanguageModel={availability:async()=>'downloadable'};
  await a.run('checkAI()');
  assert.equal(a.run('aiReady'),false);
});
test('review alert clears an unrelated subject filter and answer links return to their tool',()=>{
  const a=setup();
  a.goto('#review/1');
  a.goto('#home');
  a.ids.reminder.onclick();
  a.goto('#review');
  assert.equal(a.ids.deck.value,'');
  a.goto('#tools');
  a.ids.ask.value='thyroid storm';a.ids.askForm.onsubmit({preventDefault(){}});
  const link=a.ids.matches.children[0].children.at(-1).children[0];
  link.onclick();a.goto(link.href);
  assert.equal(a.ids.back.href,'#tools');
});
test('manual viva prompt uses published content only and requires an explicit copy',async()=>{
  const a=setup();
  let copied='';
  a.ctx.navigator.clipboard={writeText:async s=>{copied=s}};
  a.ids.ask.value='thyroid storm privatequery';
  a.run("const example=findPassages('thyroid storm')[0]");
  assert.equal(copied,'');
  await a.run("copyStudyPrompt(example,$('matches'))");
  assert.match(copied,/Thyroid storm/);
  assert.doesNotMatch(copied,/privatequery/);
  assert.match(a.ids.matches.textContent,/Copied/);
});
test('daily activity rolls over at midnight IST and a missed day ends the streak',()=>{
  const {run,storage}=setup();
  const before=Date.parse('2026-12-21T18:29:59Z');
  run('logReview('+before+');logReview('+before+');logReview('+(before+1000)+')');
  const restored=setup(storage);
  const stats=restored.run('activitySummary('+(before+1000)+')');
  assert.equal(stats.streak,2);
  assert.equal(stats.total,3);
  assert.equal(stats.count,1);
  assert.equal(restored.run('activitySummary('+(before+1000)+'+DAY).streak'),2);
  assert.equal(restored.run('activitySummary('+(before+1000)+'+2*DAY).streak'),0);
});
test('weekly activity merges per device without double counting and accepts older backups',()=>{
  const a=setup(),b=setup();
  a.run('logReview(Date.now());logReview(Date.now())');
  b.run('logReview(Date.now())');
  b.ctx.data=a.run('snapshot()');
  b.run('mergeProgress(parseProgress(data));mergeProgress(parseProgress(data))');
  assert.equal(b.run('activitySummary(Date.now()).count'),3);
  b.run("mergeProgress(parseProgress(JSON.stringify({format:'mbbs-study-1',marks:{},personal:{},reviews:{}})))");
  assert.equal(b.run('activitySummary(Date.now()).count'),3);
  assert.throws(()=>b.run("parseProgress(JSON.stringify({...JSON.parse(data),activity:{bad:23}}))"));
});
test('Today opens with real counts, saved chapters and last-read resume',()=>{
  const {ids,goto,run}=setup({'mbbs-saved':'["burns.html"]','mbbs-recent':'paper2/thyroid.html'});
  assert.equal(ids.today.hidden,false);
  assert.equal(ids.chapters.hidden,true);
  assert.equal(ids.continue.href,'#read/paper2/thyroid.html');
  assert.equal(ids.quickSavedCount.textContent,'1 chapter');
  assert.equal(ids.quickHAQ.textContent,'203 questions');
  assert.equal(ids.goalCount.textContent,'0 of 10 reviews');
  assert.equal(ids.featuredSubjects.children.length,3);
  assert.equal(ids.bars.children.length,7);
  ids.quickSaved.onclick();goto('#home');
  assert.equal(ids.results.textContent,'1 of 21 sections shown');
  goto('#today');ids.featuredSubjects.children[0].onclick();goto('#home');
  assert.equal(ids.results.textContent,'21 of 21 sections shown');
  assert.equal(run('new Set(subjectSymbols).size'),21);
});
test('custom goal and name persist, percent caps at 100, and an exact HAQ resumes',()=>{
  const q=rows.find(x=>x.title==='Thyroid storm');
  const {ids,run,storage}=setup({'mbbs-recent':q.path,'mbbs-recentQuestion':q.id});
  assert.equal(ids.continue.href,'#answer/'+q.id);
  assert.equal(ids.focusTitle.textContent,q.title);
  ids.firstName.value='  Student  ';ids.goalInput.value='2';
  ids.preferences.close=()=>{};
  ids.settings.onsubmit({preventDefault(){}});
  run('logReview(Date.now())');
  const b=setup(storage);
  assert.equal(b.ids.greeting.textContent,'Hello, Student');
  assert.equal(b.ids.goalPercent.textContent,'50%');
  b.run('logReview(Date.now());logReview(Date.now());showToday()');
  assert.equal(b.ids.goalPercent.textContent,'100%');
  assert.equal(b.ids.weeklyTotal.textContent,3);
  assert.equal(b.ids.streak.textContent,'1 day streak');
  assert.equal(b.run("goalValue('-5')"),10);
  assert.doesNotMatch(b.run('snapshot()'),/Student/);
});
test('review shortcut starts the next due item even after a different deck was selected',()=>{
  const a=setup();
  a.goto('#review/1');
  a.run('reviews[bank[4].id]=schedule(null,"Again",Date.now()-700000)');
  a.goto('#today');
  assert.equal(a.ids.quickCards.textContent,'1 due');
  a.ids.reviewNow.onclick();a.goto('#review');
  assert.equal(a.run('active.id'),rows[4].id);
  const face=a.ids.session.children[0];
  face.children.at(-1).onclick();
  face.children.at(-1).children[2].onclick();
  a.goto('#today');
  assert.equal(a.ids.goalCount.textContent,'1 of 10 reviews');
  assert.equal(a.ids.goalPercent.textContent,'10%');
});
test('three thyroid prompts have separate schedules and retain a revealed card across the reader',()=>{
  const a=setup();
  a.run('practiceQuestion(bank.find(q=>q.stars===7))');
  a.goto('#review');
  const grade=()=>{
    const face=a.ids.session.children[0];
    face.children.at(-1).onclick();
    face.children.at(-1).children[2].onclick();
  };
  assert.match(a.run('active.title'),/two hormones/);
  grade();
  assert.equal(a.run('active.title'),'What is a goitre?');
  const face=a.ids.session.children[0];
  face.children.at(-1).onclick();
  assert.match(a.run('active.answer'),/^Goitre is/);
  const source=a.ids.session.children[1].children.at(-1);
  source.onclick();a.goto(source.href);a.goto('#review');
  assert.equal(a.ids.session.children[0],face);
  face.children.at(-1).children[1].onclick();
  assert.match(a.run('active.title'),/Graves/);
  grade();
  assert.equal(a.run('active'),null);
  assert.equal(a.run('queue(allCards()).later.length'),3);
  assert.equal(a.run("activitySummary(Date.now()).count"),3);
  const b=setup();
  b.ctx.data=a.run('snapshot()');
  b.run('mergeProgress(parseProgress(data))');
  assert.equal(b.run('queue(allCards()).later.length'),3);
});
test('new session covers five distinct cards and ending early leaves ungraded cards untouched',()=>{
  const a=setup();
  a.ids.reviewNow.onclick();a.goto('#review');
  assert.equal(a.run('new Set(round.cards.map(c=>c.id)).size'),5);
  a.ids.session.children[1].children[0].onclick();
  assert.equal(a.run('queue(allCards()).fresh.length'),239);
  assert.equal(a.run('round'),null);
  assert.equal(a.ids.review['data-studying'],undefined);
});
test('marks respect explicit 3m SAQs and mixed marks without interpreting a question number as marks',()=>{
  const a=setup();
  a.goto('#haqs');
  a.ids.findQ.value='thyroid storm';
  a.ids.mark3.onclick();
  assert.equal(a.ids.questionList.children.length,1);
  a.ids.mark6.onclick();
  assert.equal(a.ids.qCount.textContent,'0 of 203 HAQs');
  assert.match(a.ids.questionList.children[0].textContent,/No matching/);
  a.ids.findQ.value='tetanus';a.ids.findQ.oninput();
  assert.match(a.ids.questionList.children[0].children[1].textContent,/Tetanus/);
  a.ids.mark15.onclick();
  assert.match(a.ids.questionList.children[0].children[1].textContent,/Tetanus/);
  assert.equal(a.run("groupsFor({type:'SAQ',label:'SAQ 3'})[0]"),'6');
  assert.equal(a.run("groupsFor({type:'SAQ',label:'SAQ 15'})[0]"),'6');
  assert.equal(a.run("groupsFor({type:'SAQ',label:'SAQ · 6 / 3 marks / 1'}).join()"),'6,3');
  a.ids.resetQ.onclick();assert.equal(a.ids.qCount.textContent,'203 of 203 HAQs');
});
test('quick revision respects filters, puts weak HAQs first and excludes completed by default',()=>{
  const a=setup();
  a.goto('#haqs');
  const items=a.ids.questionList.children;
  const completed=items[0].children[0].children[1],weak=items[4].children[0].children[1];
  const id=a.run('filteredRows()[4].id');
  completed.value='Completed';completed.onchange();
  weak.value='Weak';weak.onchange();
  assert.match(a.ids.examStats.textContent,/1 of 203 completed · 1 weak/);
  a.ids.sprint.onclick();a.goto('#review');
  assert.equal(a.run('active.source.id'),id);
  assert.equal(a.run('round.cards.length'),10);
  assert.equal(a.run("round.cards.some(c=>statusOf(c.source)==='Completed')"),false);
  const b=setup(a.storage);
  b.goto('#haqs');b.ids.qState.value='Weak';b.ids.qState.onchange();
  assert.equal(b.ids.qCount.textContent,'1 of 203 HAQs');
  b.ids.sprint.onclick();b.goto('#review');
  assert.equal(b.run('round.cards.length'),1);
});
test('HAQ statuses merge by timestamp and legacy snapshots remain readable',()=>{
  const a=setup(),b=setup();
  a.run("mastery[bank[5].id]={updated:15,value:'Weak'}");
  b.run("mastery[bank[5].id]={updated:10,value:'Completed'}");
  b.ctx.data=a.run('snapshot()');
  b.run('mergeProgress(parseProgress(data))');
  assert.equal(b.run('statusOf(bank[5])'),'Weak');
  assert.throws(()=>b.run("parseProgress(data.replace('Weak','Unknown'))"));
  assert.equal(setup(b.storage).run('statusOf(bank[5])'),'Weak');
});
test('countdown uses IST, handles midnight, and stays device-local',()=>{
  const a=setup();
  const now=Date.parse('2026-12-21T18:29:59Z');
  assert.equal(a.run("examDays('2026-12-22',"+now+")"),1);
  assert.equal(a.run("examDays('2026-12-22',"+(now+1000)+")"),0);
  assert.equal(a.run("examDays('2027-02-29',0)"),null);
  a.ids.examDialog.close=()=>{};
  a.ids.examDate.value='2099-01-02';a.ids.examForm.onsubmit({preventDefault(){}});
  assert.equal(setup(a.storage).ids.todayExam.hidden,false);
  assert.doesNotMatch(a.run('snapshot()'),/2099-01-02/);
  a.ids.removeExam.onclick();assert.equal(a.ids.todayExam.hidden,true);
});
