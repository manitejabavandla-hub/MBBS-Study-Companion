const subjects=[
  ['Final year',['General Surgery','General Medicine','Obstetrics & Gynaecology','Paediatrics','Ophthalmology','Otorhinolaryngology (ENT)']],
  ['Third year',['Community Medicine','Forensic Medicine & Toxicology']],
  ['Second year',['Pathology','Pharmacology','Microbiology']],
  ['First year',['Anatomy','Physiology','Biochemistry']]
];
const subjectNames=subjects.flatMap(([,names])=>names);
const surgery=subjectNames[0];
const aliases={'Otorhinolaryngology (ENT)':'ear nose throat','Obstetrics & Gynaecology':'obg obgyn obstetrics gynecology','Community Medicine':'psm spm preventive social medicine','Forensic Medicine & Toxicology':'fmt','Paediatrics':'pediatrics'};
const subjectSymbols=[
  'M3 20q4 1 7-2L21 6a2 2 0 0 0-3-3L7 15Z M9 13l4 3',
  'M4 3H2v5a5 5 0 0 0 10 0V3h-2M7 13v3a6 6 0 0 0 12 0v-3m0 0a3 3 0 1 0 0-6 3 3 0 1 0 0 6',
  'M12 2a7 7 0 1 0 0 14 7 7 0 1 0 0-14M12 16v6m-3-2h6',
  'M12 4a9 9 0 1 0 .1 0M12 4c-3 0-3 4 0 4m-4 4h.2m7.6 0h.2M9 16q3 3 6 0',
  'M1 12Q12-4 23 12 12 28 1 12Zm11-4a4 4 0 1 0 0 8 4 4 0 1 0 0-8',
  'M5 9a7 7 0 1 1 12 5l-4 6a4 4 0 0 1-7-2m3-9q2-6 6-1c2 4-4 3-4 7',
  'M9 3a4 4 0 1 0 0 8 4 4 0 1 0 0-8M2 21v-2a7 6 0 0 1 14 0v2m0-17a4 4 0 0 1 0 7m3 3q4 1 3 7',
  'M12 3v18M6 21h12M3 6h18M6 6l-4 9q4 4 8 0L6 6m12 0-4 9q4 4 8 0l-4-9',
  'M8 3h5v9H8zM4 16h11M3 21h18M14 7c9 1 9 13 0 14M10 12v4',
  'M5 11 11 5a6 6 0 0 1 8 8l-6 6a6 6 0 0 1-8-8ZM8 8l8 8',
  'M12 5a7 7 0 1 0 .1 0M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2M9 11h.2m5 3h.2',
  'M12 2a2.5 2.5 0 1 0 .1 0M3 8l9 2 9-2M12 10v4l-5 8m5-8 5 8',
  'M1 13h5l3-9 5 16 3-10 2 3h4',
  'M8 2h8m-6 0v7L3 20q0 2 2 2h14q2 0 2-2L14 9V2M7 15h10'
];
function subjectIcon(index){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  const path=document.createElementNS(svg.namespaceURI,'path');
  path.setAttribute('d',subjectSymbols[index]);
  svg.setAttribute('viewBox','0 0 24 24');
  svg.setAttribute('aria-hidden','true');
  svg.setAttribute('class','glyph '+['blue','aqua','pink','gold','violet'][index%5]);
  svg.append(path);
  return svg;
}

const $=id=>document.getElementById(id);
const view=$('view'),catalog=globalThis.notesCatalog;
const readerPrefix=globalThis.readerPrefix;
const pages=new Map(),readyPages=new Set(),positions=new Map();
const hasEnt=()=>!catalog.planner&&catalog.chapters.some(c=>c.paper==='ent');
const hasOph=()=>!catalog.planner&&catalog.chapters.some(c=>c.paper==='oph');
const extraPapers=()=>[...(hasEnt()?['ent']:[]),...(hasOph()?['oph']:[])];
const subjectFor=p=>p==='ent'?subjectNames[5]:p==='oph'?subjectNames[4]:surgery;
const paperName=p=>p==='oph'?'Ophthalmology Theory':p==='ent'?'ENT Theory':p===1?'Paper I':'Paper II';
const chapterKey=c=>['ent','oph'].includes(c.paper)?c.paper+'/1/'+c.id:'surgery/'+c.paper+'/'+c.id;
const readingKey=(c,g)=>chapterKey(c)+'/'+g.type;
const read=key=>{try{return localStorage.getItem(readerPrefix+key)}catch{return null}};
function write(key,value){try{localStorage.setItem(readerPrefix+key,value)}catch{}}
function el(tag,text='',cls=''){
  const n=document.createElement(tag);
  if(cls)n.className=cls;
  if(text)n.textContent=text;
  return n;
}
function link(key,text,cls){
  const a=el('a',text,cls);
  a.href='#'+key;
  return a;
}
function setTheme(dark){
  document.body.classList.toggle('dark',dark);
  $('theme').setAttribute('aria-label',dark?'Light mode':'Dark mode');
  document.querySelector('meta[name="theme-color"]').content=dark?'#101114':'#f5f5f7';
}
setTheme(read('theme')?read('theme')==='dark':matchMedia('(prefers-color-scheme: dark)').matches);
$('theme').onclick=()=>{
  const dark=!document.body.classList.contains('dark');
  setTheme(dark);write('theme',dark?'dark':'light');
};
const scales=[85,90,100,110,125,140,160];
let scale=scales.includes(Number(read('textSize')))?Number(read('textSize')):100;
function setFont(standard){
  document.body.classList.toggle('standard',standard);
  document.body.style.setProperty('--scale',scale/100);
  $('plainFont').setAttribute('aria-pressed',standard);
  $('handFont').setAttribute('aria-pressed',!standard);
  $('fontScale').textContent=scale+'%';
  $('smaller').disabled=scale===scales[0];
  $('larger').disabled=scale===scales.at(-1);
  $('resetSize').disabled=scale===100;
}
async function changeFont(value,standard=document.body.classList.contains('standard')){
  const where=position(),key=current;
  if(!scales.includes(value))return;
  scale=value;setFont(standard);
  write('readingFont',standard?'standard':'hand');
  write('textSize',String(scale));
  await fontReady();
  if(key===current&&where){restore(where);remember()}
}
setFont(read('readingFont')==='standard');
$('type').onclick=()=>$('readingSettings').showModal();
$('fontDone').onclick=()=>$('readingSettings').close();
$('handFont').onclick=()=>changeFont(scale,false);
$('plainFont').onclick=()=>changeFont(scale,true);
$('smaller').onclick=()=>changeFont(scales[scales.indexOf(scale)-1]);
$('larger').onclick=()=>changeFont(scales[scales.indexOf(scale)+1]);
$('resetSize').onclick=()=>changeFont(100);
function resolveKey(path){
  if(globalThis.study&&path==='revision/marked')path='due';
  if(globalThis.study && Object.hasOwn(study.names,path))return {key:path,workspace:true};
  const [name,p,id,type,anchor,...more]=path.split('/');
  if(name==='pyqs'&&/^(?:[0-9]|1[0-3])$/.test(p)&&catalog.pyqs?.[p]&&id===undefined)return {key:path,pyq:Number(p)};
  if(name==='revision'&&['marked','todo','done'].includes(p)&&id===undefined)return {key:path,filter:p};
  if(name==='answer')return legacy(p);
  const extra=extraPapers().includes(name);
  if(catalog.planner||(!extra&&name!=='surgery')||more.length)return {key:'subjects'};
  if(!p&&!extra)return {key:'surgery'};
  if(extra?p!=='1':p!=='1'&&p!=='2')return {key:'subjects'};
  const paper=extra?name:Number(p);
  const c=catalog.chapters.find(ch=>ch.paper===paper&&ch.id===id);
  if(!c)return {paper,key:extra?name+'/1':'surgery/'+paper};
  // A published question can move to another category without losing old links.
  if(anchor){
    for(const group of c.groups){
      let i=group.anchors.indexOf(anchor);
      if(i<0)i=group.previousAnchors?.indexOf(anchor)??-1;
      if(i>=0)return {paper,c,group,key:readingKey(c,group),anchor:group.anchors[i]};
    }
  }
  const group=c.groups.find(g=>g.type===type);
  if(!group)return {paper,c,key:chapterKey(c)};
  return {paper,c,group,key:readingKey(c,group)};
}
function legacy(id){
  if(typeof id!=='string'||!id)return {key:'subjects'};
  for(const c of catalog.chapters)for(const group of c.groups){
    let index=group.legacy.indexOf(id);
    if(index<0)index=group.previousLegacy?.indexOf(id)??-1;
    if(index>=0)return {key:readingKey(c,group),paper:c.paper,c,group,anchor:group.anchors[index]};
  }
  return {key:'subjects'};
}
function lastReading(){
  try{
    const prev=JSON.parse(read('reading'));
    const r=resolveKey(prev.key);
    if(r.c){
      // Resolve by stable storage UID across categories before falling back to
      // the previous anchor. Never reset or copy the student's stored ink.
      for(const group of r.c.groups){
        const index=group.ids.indexOf(prev.uid);
        if(index>=0)return {...r,group,key:readingKey(r.c,group),id:group.anchors[index],offset:prev.offset,ratio:prev.ratio,height:prev.height};
      }
      if(typeof prev.id==='string'&&prev.id){
        const found=resolveKey(chapterKey(r.c)+'/'+(r.group?.type||'LAQ')+'/'+prev.id);
        if(found.anchor)return {...found,id:found.anchor,offset:prev.offset,ratio:prev.ratio,height:prev.height};
      }
    }
  }catch{}
  const old=legacy(read('recentQuestion'));
  if(old.group)return {...old,id:old.anchor,offset:0};
  return null;
}

let search='',current='',active=null,revision=0,timer,resumeTarget;
const groupNames={LAQ:'Long answers',SAQ:'Short answers',VSAQ:'Very short answers'};
function row(key,title,description='',badge=''){
  const a=key?link(key,'','row'):el('div','','row');
  if(badge)a.append(el('span',badge,'number'));
  const text=el('div');
  text.append(el('strong',title));
  if(description)text.append(el('small',description));
  a.append(text);
  return a;
}
function subjectsView(){
  view.append(el('h1','Subjects'));
  const recent=lastReading();
  if(recent){
    const resume=link(recent.key,'','resume');
    const info=el('div');
    info.append(el('small','Continue studying'),el('strong',recent.c.title),
      el('span',subjectFor(recent.paper)+' · '+paperName(recent.paper)+' · '+recent.group.type+'s'));
    resume.append(info,el('b','Resume ›'));
    resume.onclick=e=>{if(!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey)resumeTarget=recent};
    view.append(resume);
  }
  const input=el('input'),list=el('div');
  input.type='search';
  input.placeholder='Find a subject, e.g. ENT or OBG';
  input.setAttribute('aria-label','Find a subject');
  input.value=search;
  const filter=()=>{
    search=input.value;
    const term=search.trim().toLowerCase();
    list.replaceChildren();
    for(const [year,names] of subjects){
      const grid=el('div','','grid');
      for(const name of names){
        if(!(name+' '+(aliases[name]||'')).toLowerCase().includes(term))continue;
        const i=subjectNames.indexOf(name);
        if((i===5&&hasEnt())||(i===4&&hasOph())){
          const ent=row(i===5?'ent/1':'oph/1',name,catalog.pyqs?.[i]?'Theory · PYQs':'Theory');
          ent.prepend(subjectIcon(i));grid.append(ent);continue;
        }
        const a=row(i===0&&!catalog.planner?'surgery':catalog.pyqs?.[i]?'pyqs/'+i:'',name,i===0&&!catalog.planner?(catalog.pyqs?'Paper I · Paper II · PYQs':'Paper I & Paper II'):catalog.pyqs?.[i]?'PYQs · '+catalog.pyqs[i].count+' pages':'Notes coming soon');
        a.prepend(subjectIcon(i));grid.append(a);
      }
      if(grid.childElementCount)list.append(el('h2',year),grid);
    }
    if(!list.childElementCount)list.append(el('p','No matching subjects.'));
  };
  input.oninput=filter;
  view.append(input,list);filter();
}
// Store only a completion bit per stable question, independent of reading position and ink.
const completionPrefix=readerPrefix+'complete-v1-';
const revisionPrefix=readerPrefix+'revision-v1-';
const marked=new Set(),completed=new Set();
const progressViews=[];
let progressAvailable=true;
// Every footer in a category displays the same completion count.
let categorySummaries=new WeakMap();
function loadProgress(){
  categorySummaries=new WeakMap();
  completed.clear();marked.clear();
  try{
    for(const c of catalog.chapters)for(const g of c.groups)for(const id of g.ids){
      if(localStorage.getItem(revisionPrefix+id)==='1')marked.add(id);
      if(localStorage.getItem(completionPrefix+id)==='1')completed.add(id);
    }
    progressAvailable=true;
  }catch{completed.clear();marked.clear();progressAvailable=false}
}
loadProgress();
function summary(groups){
  if(!progressAvailable)return 'Progress unavailable';
  const ids=new Set(groups.flatMap(g=>g.ids));
  let count=0;
  for(const id of ids)if(completed.has(id))count++;
  return count+' of '+ids.size+' complete';
}
function categorySummary(group){
  if(!categorySummaries.has(group))categorySummaries.set(group,summary([group]));
  return categorySummaries.get(group);
}
function progressRow(a,groups){
  const count=el('small','','progressCount');
  a.children[a.children.length-1].append(count);
  const update=()=>count.textContent=summary(groups);
  progressViews.push(update);update();
  return a;
}
function completion(q,group){
  // Keep the control outside .question so offsets and ink geometry remain stable.
  const footer=el('div','','completion'),button=el('button'),count=el('span');
  button.type='button';
  const flag=el('button','','revisionFlag');
  flag.type='button';
  count.setAttribute('role','status');
  const update=()=>{
    const saved=marked.has(q.uid);
    flag.textContent=saved?'✓ Marked for revision':'Mark for revision';
    flag.setAttribute('aria-label',flag.textContent+' · '+q.label+(saved?' · Tap to remove':''));
    flag.setAttribute('aria-pressed',String(saved));
    flag.disabled=!progressAvailable;
    flag.hidden=!!globalThis.study&&!saved;
    const done=completed.has(q.uid);
    button.textContent=done?'✓ Completed':'Mark complete';
    button.setAttribute('aria-pressed',String(done));
    button.setAttribute('aria-label',button.textContent+' · '+q.label+(done?' · Tap to undo':''));
    button.disabled=!progressAvailable;
    count.textContent=categorySummary(group);
  };
  function toggle(set,prefix){
    if(!progressAvailable||document.documentElement?.dataset?.ended!==undefined)return;
    const next=!set.has(q.uid);
    try{
      if(next)localStorage.setItem(prefix+q.uid,'1');
      else localStorage.removeItem(prefix+q.uid);
    }catch{count.textContent='Could not save. Check browser storage.';return}
    if(set===completed)globalThis.study?.record(q.uid,next);
    if(next)set.add(q.uid);else set.delete(q.uid);
    if(set===completed)categorySummaries=new WeakMap();
    for(const refresh of progressViews)refresh();
  }
  button.onclick=()=>toggle(completed,completionPrefix);
  flag.onclick=()=>toggle(marked,revisionPrefix);
  progressViews.push(update);update();
  footer.append(button,count);footer.append(flag);globalThis.study?.rate(footer,q.uid);
  if(catalog.studentEdition&&globalThis.studyApi?.insights){
    const report=el('button','Report answer');
    report.setAttribute('aria-label','Report answer · '+q.label);
    report.onclick=async()=>{
      if(!confirm('Request a review of “'+q.title+'”? This sends your account ID and question ID. No notes are sent. Reports expire from the dashboard after 30 days.'))return;
      report.disabled=true;
      try{
        const result=await globalThis.studyApi.call('flag-answer',{question:q.uid});
        if(!result.received)throw Error();
        report.textContent='Review requested';
      }catch(error){
        report.disabled=false;
        report.textContent=error.message==='rate'?'Limit reached · Try later':'Retry report';
      }
    };
    footer.append(report);
  }
  return footer;
}
addEventListener('storage',e=>{
  if(e.key!==null&&!e.key.startsWith(completionPrefix)&&!e.key.startsWith(revisionPrefix))return;
  loadProgress();
  for(const refresh of progressViews)refresh();
});
let revisionPaper='',revisionType='';
function revisionView(r){
  view.append(el('small',extraPapers().length?'All subjects':surgery,'context'),el('h1','Revision mode'));
  const filters=el('div','','revisionFilters'),tabs=el('nav','','revisionTabs');
  tabs.setAttribute('aria-label','Revision lists');
  const list=el('div','','grid'),status=el('p','','revisionStatus');
  status.setAttribute('role','status');
  const options=[['marked','Marked for revision'],['todo','Not completed'],['done','Completed']];
  const links=options.map(([key])=>{
    const a=link('revision/'+key,'');
    if(key===r.filter)a.setAttribute('aria-current','page');
    tabs.append(a);return a;
  });
  function select(label,choices,value,change){
    const field=el('select');
    field.setAttribute('aria-label',label);
    for(const [key,title] of choices)field.append(new Option(title,key));
    field.value=value;field.onchange=()=>{change(field.value);refresh()};
    filters.append(field);
  }
  select('Paper',[['',extraPapers().length?'All papers':'Both papers'],['1','Paper I'],['2','Paper II'],...extraPapers().map(p=>[p,paperName(p)])],revisionPaper,v=>revisionPaper=v);
  select('Question type',[['','All types'],['LAQ','LAQs'],['SAQ','SAQs'],['VSAQ','VSAQs']],revisionType,v=>revisionType=v);
  function refresh(){
    const matches={marked:[],todo:[],done:[]};
    for(const c of catalog.chapters){
      if(revisionPaper&&String(c.paper)!==revisionPaper)continue;
      for(const g of c.groups){
        if(revisionType&&g.type!==revisionType)continue;
        g.ids.forEach((id,i)=>{
          const item={c,g,i,id};
          if(marked.has(id))matches.marked.push(item);
          matches[completed.has(id)?'done':'todo'].push(item);
        });
      }
    }
    options.forEach(([key,label],i)=>links[i].textContent=label+(progressAvailable?' · '+matches[key].length:''));
    list.replaceChildren();
    if(!progressAvailable){status.textContent='Progress unavailable. Check your browser storage.';return}
    const items=matches[r.filter];
    status.textContent=items.length?items.length+(items.length===1?' question':' questions')+' · Saved in this browser':
      r.filter==='marked'?'No matches. Tap “Mark for revision” below an answer to add it here.':'No questions match these filters.';
    for(const {c,g,i,id} of items){
      const detail=paperName(c.paper)+' · '+c.title+' · '+g.type+' '+(i+1);
      list.append(row(readingKey(c,g)+'/'+g.anchors[i],g.titles[i],detail+
        (r.filter==='marked'&&completed.has(id)?' · Completed':'')+
        (r.filter!=='marked'&&marked.has(id)?' · Marked for revision':'')));
    }
  }
  if(globalThis.study)view.append(link('due','Scheduled reviews ›','studyBtn'));
  view.append(filters,tabs,status,list);
  progressViews.push(refresh);refresh();
}
function menu(r){
  const grid=el('div','','grid');
  if(!r.paper){
    if(catalog.personalCopy||catalog.studentEdition)view.append(el('small','Student notes · Medical review pending','context'));
    view.append(el('h1',surgery),link(globalThis.study?'due':'revision/marked',globalThis.study?'Revision ›':'Revision mode ›','revisionLink'));
    for(const p of [1,2])grid.append(progressRow(row('surgery/'+p,paperName(p),'',p===1?'I':'II'),catalog.chapters.filter(c=>c.paper===p).flatMap(c=>c.groups)));
    if(catalog.pyqs)grid.append(row('pyqs/0','PYQs','12-year priority · 2015–2026'));
  }else if(!r.c){
    void fontReady();
    view.append(el('small',subjectFor(r.paper),'context'),el('h1',paperName(r.paper)));
    if(extraPapers().includes(r.paper)){
      const pyqIndex=r.paper==='oph'?4:5;
      view.append(el('small','Student notes · Medical review pending','context'));
      if(catalog.pyqs?.[pyqIndex])grid.append(row('pyqs/'+pyqIndex,'PYQs','Previous university questions'));
    }
    for(const c of catalog.chapters.filter(ch=>ch.paper===r.paper))grid.append(progressRow(row(chapterKey(c),c.title,'',c.number),c.groups));
  }else{
    view.append(el('small',subjectFor(r.paper)+' · '+paperName(r.paper),'context'),el('h1',r.c.title));
    void fontReady(); // Start loading handwriting while choosing a category.
    for(const g of r.c.groups){
      const a=row(readingKey(r.c,g),g.type+'s · '+g.marks+' marks',groupNames[g.type]+' · '+g.count+(g.count===1?' question':' questions'));
      // Start the protected request on press. Navigation shares only in-flight reads.
      a.addEventListener('pointerdown',e=>{
        if(e.isPrimary&&e.button===0&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey)
          void loadPage(r.c,g).catch(()=>{});
      },{passive:true});
      grid.append(progressRow(a,[g]));
    }
  }
  view.append(grid);
}
function fontReady(){
  if(document.body.classList.contains('standard')||!document.fonts)return Promise.resolve();
  return document.fonts.load('700 24px Notes').catch(()=>{});
}
async function fetchPage(c,g){
  const data=await verifiedCategory(await globalThis.readCategory(g.asset),g);
  if(data.key!==readingKey(c,g)||data.questions.length!==g.count||
    data.questions.some((q,i)=>q.id!==g.anchors[i]||q.uid!==g.ids[i]||q.type!==g.type))throw Error('Wrong edition');
  readyPages.add(g.asset);
  return data;
}
function loadPage(c,g){
  // Coalesce concurrent reads, but do not keep answer bytes after navigation.
  if(!pages.has(g.asset))pages.set(g.asset,fetchPage(c,g).finally(()=>pages.delete(g.asset)));
  return pages.get(g.asset);
}
let focused=false;
function focusReading(on){
  if(!on&&focused&&document.fullscreenElement===document.documentElement)document.exitFullscreen().catch(()=>{});
  focused=on;
  document.body.classList.toggle('focused',on);
  $('exitFocus').hidden=!on;
}
$('focusMode').onclick=()=>{
  $('readingSettings').close();
  showMarking(false);
  pageInk.close();
  focusReading(true);
  if(document.fullscreenEnabled&&document.documentElement.requestFullscreen&&!document.fullscreenElement)
    document.documentElement.requestFullscreen().catch(()=>{});
  view.focus({preventScroll:true});
};
document.addEventListener('fullscreenchange',()=>{
  if(focused&&!document.fullscreenElement)focusReading(false);
});
$('pan').ondblclick=e=>{
  if(e.target.closest('a,button')||window.getSelection()?.toString())return;
  zoomTo(zoomIndex?0:3);
};
$('exitFocus').onclick=()=>focusReading(false);
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&focused&&!document.querySelector('dialog[open]'))focusReading(false);
});
view.addEventListener('click',e=>{
  if(focused&&!selectedRange()&&!e.target.closest('button,a,svg,[data-personal],table'))focusReading(false);
});
function readingTop(){return focused?0:$('bar').getBoundingClientRect().bottom}
function position(){
  if(!active)return;
  const top=readingTop();
  // Questions are in normal document order: locate the visible question
  // in logarithmic time without reading every preceding bounding box.
  let lo=0,hi=active.nodes.length-1;
  while(lo<hi){
    const mid=Math.ceil((lo+hi)/2);
    if(active.nodes[mid].getBoundingClientRect().top<=top+2)lo=mid;
    else hi=mid-1;
  }
  const node=active.nodes[lo];
  const box=node.getBoundingClientRect(),offset=top-box.top;
  return {key:active.key,subject:subjectFor(active.paper),paper:active.paper,chapter:active.c.id,category:active.group.type,
    id:node.dataset.id,uid:node.dataset.uid,offset,ratio:offset/box.height,height:box.height};
}
function remember(){
  if(document.documentElement?.dataset?.ended!==undefined)return;
  clearTimeout(timer);
  const where=position();
  if(where){
    positions.set(where.key,where);
    write('reading',JSON.stringify(where));
  }else if(current)positions.set(current,scrollY);
}
function restore(where){
  const n=active?.nodes.find(n=>n.dataset.id===where.id);
  if(!n)return;
  const box=n.getBoundingClientRect();
  const offset=where.height&&Math.abs(where.height-box.height)>5&&where.offset>0?where.ratio*box.height:where.offset;
  scrollTo(0,scrollY+box.top-readingTop()+(Number.isFinite(offset)?offset:0));
}
addEventListener('scroll',()=>{
  if(!active)return;
  clearTimeout(timer);timer=setTimeout(remember,160);
},{passive:true});
addEventListener('pagehide',remember);
document.addEventListener('visibilitychange',()=>{if(document.hidden)remember()});

// Keep inserted controls text-free so offsets of existing annotations never change.
function addExpand(container,source,kind){
  const button=el('button','','expand');
  button.setAttribute('aria-label','Enlarge '+kind);
  button.setAttribute('aria-haspopup','dialog');
  button.onclick=()=>openViewer(source,kind);
  container.after(button);
  return button;
}
const zoomLevels=[100,125,150,200,250,300,400];
let zoomIndex=0;
function zoomTo(index){
  const pan=$('pan'),item=pan.firstElementChild;
  if(!item||!zoomLevels[index])return;
  const centerX=(pan.scrollLeft+pan.clientWidth/2)/pan.scrollWidth;
  const centerY=(pan.scrollTop+pan.clientHeight/2)/pan.scrollHeight;
  zoomIndex=index;
  const percent=zoomLevels[index]+'%';
  item.style.width=percent;
  if(item.tagName==='TABLE')item.style.fontSize='calc(1rem * var(--scale,1) * '+zoomLevels[index]/100+')';
  $('zoomValue').textContent=percent;
  $('zoomOut').disabled=$('fitView').disabled=index===0;
  $('zoomIn').disabled=index===zoomLevels.length-1;
  pan.scrollLeft=index?pan.scrollWidth*centerX-pan.clientWidth/2:0;
  pan.scrollTop=index?pan.scrollHeight*centerY-pan.clientHeight/2:0;
}
function openViewer(source,kind){
  const copy=source.cloneNode(true);
  if(kind==='diagram')copy.style.font=getComputedStyle(source).font;
  // SVG labels and paint servers must remain local to the copy.
  for(const node of [copy,...copy.querySelectorAll('*')]){
    if(node.id)node.id='viewer-'+node.id;
    const label=node.getAttribute('aria-labelledby');
    if(label)node.setAttribute('aria-labelledby',label.split(/\s+/).map(id=>'viewer-'+id).join(' '));
    const fill=node.getAttribute('fill');
    if(fill?.startsWith('url(#'))node.setAttribute('fill',fill.replace('url(#','url(#viewer-'));
  }
  $('viewerTitle').textContent=kind==='diagram'?'Diagram':'Table';
  $('pan').replaceChildren(copy);
  $('viewer').showModal();
  zoomTo(0);
}
$('zoomIn').onclick=()=>zoomTo(zoomIndex+1);
$('zoomOut').onclick=()=>zoomTo(zoomIndex-1);
$('fitView').onclick=()=>zoomTo(0);
$('closeViewer').onclick=()=>$('viewer').close();
$('viewer').onclose=()=>$('pan').replaceChildren();
function localLinks(root,c){
  for(const a of root.querySelectorAll('a[href]')){
    const href=a.getAttribute('href');
    if(href.startsWith('https://')){a.target='_blank';a.rel='noopener noreferrer';continue}
    const [file,id]=href.split('#');
    const ch=file?catalog.chapters.find(item=>item.file==='paper2/'+file):c;
    const g=ch?.groups.find(g=>g.anchors.includes(id));
    if(g)a.href='#'+readingKey(ch,g)+'/'+id;
    else if(ch&&id===ch.id)a.href='#'+chapterKey(ch);
    else if(id==='sources')a.onclick=e=>{e.preventDefault();$('references').scrollIntoView()};
    else a.removeAttribute('href');
  }
  for(const table of root.querySelectorAll('table')){
    const wrapper=el('div','','wide');table.replaceWith(wrapper);wrapper.append(table);
    addExpand(wrapper,table,'table');
  }
  for(const svg of root.querySelectorAll('figure svg')){
    const button=addExpand(svg.closest('figure'),svg,'diagram');
    svg.onclick=()=>button.click();
  }
}
function answerPoints(section){
  const ink=read('page-ink-v1-'+section.dataset.uid);
  if(ink){
    try{if(JSON.parse(ink).some(r=>!r.layout.startsWith('pages/points-')))return}
    catch{return}
  }
  for(const block of section.querySelectorAll('article p,article li,article aside')){
    if(block.closest('figure,table,.ask,.flow,.classification,.classTree')||
       block.querySelector('ul,ol,p,a,svg,br,figure')||block.attributes.length)continue;
    const text=block.textContent.trim();
    if(!text||block.firstElementChild?.textContent.trim()===text)continue;
    const groups=[[]];
    for(const node of Array.from(block.childNodes)){
      if(node.nodeType!==3){groups.at(-1).push(node);continue}
      let start=0;
      for(const m of node.data.matchAll(/[.!?]\s+(?=[A-Z0-9])/g)){
        const end=m.index+m[0].length;
        const part=node.data.slice(start,end);
        if(/(?:^|\s)(?:Dr|Mr|Mrs|St|Fig|No|e\.g|i\.e|vs)\.\s+$/.test(part)||/^\s*(?:[A-Z]|\d+)\.\s+$/.test(part))continue;
        groups.at(-1).push(part);
        groups.push([]);start=end;
      }
      groups.at(-1).push(node.data.slice(start));
    }
    const item=block.tagName==='LI', numbered=/^(?:[A-Z]|\d+)\.\s/.test(text);
    if(groups.length===1&&(item||numbered))continue;
    const list=el('ul');
    if(item||numbered){
      block.replaceChildren(...groups.shift());
      if(item&&block.parentElement.tagName==='UL'&&!block.querySelector('b,strong')){
        let last=block;
        for(const group of groups){const point=el('li');point.append(...group);last.after(point);last=point}
        section.dataset.points='1';continue;
      }
      if(numbered&&!item)block.after(list);else block.append(list);
    }else if(block.tagName==='ASIDE')block.replaceChildren(list);
    else block.replaceWith(list);
    for(const group of groups){const point=el('li');point.append(...group);list.append(point)}
    section.dataset.points='1';
  }
}
async function reader(r,where,version){
  const started=performance.now(),warmPage=readyPages.has(r.group.asset);
  const title=el('h1',r.c.title);
  const loading=el('p','Opening notes…');loading.setAttribute('role','status');
  view.append(el('small',paperName(r.paper)+' · '+r.group.type+'s','context'),title,loading);
  let data;
  try{
    [data]=await Promise.all([loadPage(r.c,r.group),fontReady()]);
  }catch{
    if(version!==revision)return;
    loading.textContent=navigator.onLine?'Couldn’t load this edition. Retry or reopen the app for updates.':'Connect to the internet to read.';
    const retry=el('button','Retry');retry.onclick=()=>render(r,where);
    view.append(retry);return;
  }
  if(version!==revision)return;
  const doc=el('div','','answers');
  const nodes=[];
  $('jump').replaceChildren(new Option('Jump to a question',''));
  for(const q of data.questions){
    const section=el('section','','question');
    section.dataset.id=q.id;section.dataset.uid=q.uid;
    section.append(el('small',q.label,'serial'),el('h2',q.title));
    // Only allowlisted, build-validated author fragments enter the document.
    section.insertAdjacentHTML('beforeend',q.answer);
    answerPoints(section);
    doc.append(section,completion(q,r.group));nodes.push(section);
    $('jump').append(new Option(q.label+' · '+q.title,q.id));
  }
  const refs=el('section','','references');
  refs.id='references';
  refs.append(el('h2','References'));
  refs.insertAdjacentHTML('beforeend',data.references);
  doc.append(refs);localLinks(doc,r.c);
  loading.replaceWith(doc);
  active={...r,nodes};
  attachNotes();
  $('jumpWrap').hidden=false;
  $('jump').onchange=()=>{
    if($('jump').value)restore({id:$('jump').value,offset:0});
    $('jump').value='';remember();
  };
  if(where)restore(where);
  remember();
  // Local diagnostics only. No subject, reading position or telemetry.
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    if(revision===version)console.debug('Reader '+(warmPage?'warm':'first')+' render '+Math.round(performance.now()-started)+' ms');
  }));
}
function bookletMatches(pages,term){
  const clean=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  const words=clean(term).split(' ').filter(Boolean);
  if(!words.length)return [];
  const results=[];
  pages.forEach((page,n)=>{
    if(!page)return;
    const original=page[1].map(line=>line[0]).join(' ');
    const text=clean(original);
    if(!words.every(w=>text.includes(w)))return;
    const start=Math.max(0,original.toLowerCase().indexOf(words[0])-28);
    results.push([n,(start?'…':'')+original.slice(start,start+105)+(start+105<original.length?'…':'')]);
  });
  return results;
}
async function showPyqs(i,version){
  const destination=i===0?pendingBooklet:null;pendingBooklet=null;
  const doc=catalog.pyqs[i],status=el('p','Opening questions…');
  if(i===4&&hasOph()){$('back').href='#oph/1';$('backLabel').textContent=paperName('oph')}
  if(i===5&&hasEnt()){$('back').href='#ent/1';$('backLabel').textContent=paperName('ent')}
  if(i===0){$('back').href='#surgery';$('backLabel').textContent=surgery}
  view.append(el('small',subjectNames[i],'context'),el('h1','PYQs'),status);
  const controls=el('div','','weekControls pyqControls'),pick=el('select'),zoom=el('button','Zoom in');
  const paper=el('div','','pyqPaper'),stack=el('div','','pyqStack');
  paper.append(stack);
  pick.setAttribute('aria-label','Page');
  controls.append(pick,zoom);
  status.setAttribute('role','status');
  status.before(controls);
  status.after(paper);
  const bookmark='booklet-page-'+doc.key;
  const saved=Number(read(bookmark));
  let last=-1;
  if(!destination&&Number.isInteger(saved)&&saved>0&&saved<doc.count){
    const resume=el('button','Resume page '+(saved+1),'studyBtn');
    controls.before(resume);
    resume.onclick=()=>{pick.selectedIndex=saved;pick.onchange();resume.remove()};
  }
  const slots=Array.from({length:doc.count},(_,n)=>{
    pick.append(new Option('Page '+(n+1)+' of '+doc.count,n));
    const slot=el('div','','pyqSlot');
    slot.dataset.page=n;
    slot.setAttribute('role','group');
    slot.setAttribute('aria-label','Page '+(n+1));
    stack.append(slot);
    return slot;
  });
  let pages=[doc.first],frame=0,top=0;
  const sizeOfPart=doc.chunkSize||doc.count,pending=new Map(),failed=new Set(),retryButtons=new Map();
  function draw(n){
      const slot=slots[n];
      if(!pages[n]){
        const part=Math.floor(n/sizeOfPart);
        if(!pending.has(part)&&!failed.has(part))void load(part);
        return;
      }
      if(!pages[n]||slot.firstChild)return;
      const [art,lines]=pages[n],ns='http://www.w3.org/2000/svg';
      const svg=document.createElementNS(ns,'svg');
      svg.setAttribute('viewBox','0 0 595.28 841.89');
      function add(tag,attrs){
        const item=document.createElementNS(ns,tag);
        for(const [name,value] of Object.entries(attrs))item.setAttribute(name,value);
        svg.append(item);return item;
      }
      for(const [type,fill,stroke,width,x,y,a,b] of art){
        const attrs={fill:fill?'#'+fill:'none',stroke:stroke?'#'+stroke:'none','stroke-width':width};
        if(type==='path')add('path',{...attrs,d:x});
        else if(type==='re')add('rect',{...attrs,x,y,width:a-x,height:b-y});
        else add('line',{...attrs,x1:x,y1:y,x2:a,y2:b});
      }
      for(const [str,x,y,w,size,bold,color] of lines)
        add('text',{x,y,fill:'#'+color,'font-size':size,'font-weight':bold?700:400,textLength:w,lengthAdjust:'spacingAndGlyphs'}).textContent=str;
      for(const [x,y,width,height,png,url] of pages[n][2]||[]){
        const appLink=url==='https://mbbs-reader.manitejabavandla.workers.dev/app/';
        if(!appLink&&url!=='https://www.instagram.com/manitejaa.b/')continue;
        const link=add('a',{href:url,target:'_blank',rel:'noopener noreferrer','aria-label':appLink?'Open MBBS Study Companion':'Open Instagram profile'});
        link.append(add('image',{x,y,width,height,href:'data:image/png;base64,'+png}));
      }
      slot.append(svg);
  }
  function track(){
    frame=0;
    const box=stack.getBoundingClientRect(),step=slots[0].getBoundingClientRect().height+12;
    const index=Math.max(0,Math.min(doc.count-1,Math.floor((top+innerHeight*.32-box.top)/step)));
    pick.selectedIndex=index;
    if(pages[index]&&last!==index){
      if(last!==-1||index>0)write(bookmark,String(index));
      last=index;
    }
    for(let n=Math.max(0,index-1);n<=Math.min(index+2,doc.count-1);n++)draw(n);
  }
  function queue(){if(!frame)frame=requestAnimationFrame(track)}
  function size(){
    const bar=readingTop();
    controls.style.top=bar+'px';
    top=bar+controls.offsetHeight;
    queue();
  }
  const observer=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries){
      if(isIntersecting)draw(+target.dataset.page);
      else target.replaceChildren();
    }
  },{rootMargin:'150% 0px'});
  slots.forEach(slot=>observer.observe(slot));
  addEventListener('scroll',queue,{passive:true});
  addEventListener('resize',size);
  closePyqs=()=>{
    observer.disconnect();
    removeEventListener('scroll',queue);
    removeEventListener('resize',size);
    cancelAnimationFrame(frame);
    closePyqs=null;
  };
  draw(0);
  size();
  pick.onchange=()=>{
    const n=pick.selectedIndex;
    draw(n);
    scrollBy(0,slots[n].getBoundingClientRect().top-top);
  };
  zoom.onclick=()=>{
    const offset=(top-stack.getBoundingClientRect().top)/(slots[0].getBoundingClientRect().height+12);
    zoom.textContent=paper.classList.toggle('wide')?'Fit page':'Zoom in';
    if(offset>0)scrollBy(0,stack.getBoundingClientRect().top+offset*(slots[0].getBoundingClientRect().height+12)-top);
    queue();
  };
  function load(part){
    if(!pending.has(part)){
      failed.delete(part);
      retryButtons.get(part)?.remove();retryButtons.delete(part);
      pending.set(part,fetchPart(part));
    }
    return pending.get(part);
  }
  async function fetchPart(part){
    const start=part*sizeOfPart;
    try{
      const data=await (await globalThis.readCategory(doc.keys?.[part]||doc.key)).json();
      if(revision!==version)return;
      if(!Array.isArray(data)||data.length!==Math.min(sizeOfPart,doc.count-start))throw Error();
      data.forEach((page,i)=>pages[start+i]=page);
      if(!part)status.remove();
      if(destination&&destination.n>=start&&destination.n<start+data.length){
        const slot=slots[destination.n];draw(destination.n);
        const rect=slot.getBoundingClientRect();
        scrollBy(0,rect.top-top+rect.height*(destination.y-22)/841.89);
      }
      for(const slot of slots.slice(start,start+data.length)){
        observer.unobserve(slot);observer.observe(slot);
      }
      queue();
    }catch{
      if(version!==revision)return;
      if(!part)status.remove();
      failed.add(part);
      const retry=el('button','Retry pages '+(start+1)+'–'+Math.min(start+sizeOfPart,doc.count),'studyBtn');
      controls.after(retry);
      retryButtons.set(part,retry);
      retry.onclick=()=>load(part);
    }finally{pending.delete(part)}
  }
  const search=el('details','','bookSearch'),form=el('form'),field=el('input'),submit=el('button','Find','studyBtn');
  const message=el('small'),results=el('div');
  message.setAttribute('role','status');
  field.type='search';field.required=true;field.maxLength=80;
  field.placeholder='Topic or keywords';field.setAttribute('aria-label','Search this booklet');
  form.append(field,submit);
  search.append(el('summary','Search this booklet'),form,message,results);
  controls.before(search);
  message.textContent='Search loads the remaining pages on this device.';
  let queryVersion=0;
  field.oninput=()=>{
    queryVersion++;results.replaceChildren();
    message.textContent='Tap Find to search these keywords.';
  };
  form.onsubmit=async e=>{
    e.preventDefault();
    const term=field.value.trim();
    if(!term||submit.disabled)return;
    const query=++queryVersion;
    const current=()=>revision===version&&search.open&&query===queryVersion;
    submit.disabled=true;results.replaceChildren();
    try{
      for(let part=0;part<Math.ceil(doc.count/sizeOfPart);part++){
        if(!current())return;
        const end=Math.min((part+1)*sizeOfPart,doc.count)-1;
        if(pages[end])continue;
        message.textContent='Searching pages '+(part*sizeOfPart+1)+'–'+(end+1)+'…';
        await load(part);
      }
      if(!current())return;
      if(field.value.trim()!==term){message.textContent='Tap Find to search the new keywords.';return}
      const matches=bookletMatches(pages,term);
      message.textContent=matches.length+' matching pages.'+(failed.size?' Some pages failed to load. Tap Find again to retry, or retry pages below.':'');
      for(const [n,snippet] of matches){
        const hit=el('button','Page '+(n+1)+' · '+snippet,'studyBtn');
        hit.onclick=()=>{search.open=false;pick.selectedIndex=n;pick.onchange()};
        results.append(hit);
      }
    }finally{
      submit.disabled=false;
      if(!search.open)message.textContent='Search stopped. Tap Find to resume.';
    }
  };
  if(doc.first){status.remove();void load(0)}
  if(destination&&slots[destination.n])draw(destination.n);
}
let closePyqs,pendingBooklet;
function render(r,where){
  closePyqs?.();
  const version=++revision;
  if($('readingSettings').open)$('readingSettings').close();
  focusReading(false);
  if($('viewer').open)$('viewer').close();
  progressViews.length=0;
  resetNotes();
  active=null;current=r.key;
  const home=r.key==='subjects'||r.key==='home';
  globalThis.study?.nav(r);
  $('profile').hidden=!home;
  $('brand').hidden=!home;$('back').hidden=home;
  $('type').hidden=!r.group;$('jumpWrap').hidden=true;
  const fromRevision=r.group&&(globalThis.study?.names[history.state?.from]||/^revision\/(marked|done|todo)$/.test(history.state?.from));
  $('back').href='#'+(fromRevision?history.state.from:r.filter?'surgery':r.group?chapterKey(r.c):r.c?(extraPapers().includes(r.paper)?r.paper+'/1':'surgery/'+r.paper):r.paper&&!extraPapers().includes(r.paper)?'surgery':'subjects');
  $('backLabel').textContent=fromRevision?(globalThis.study?.names[history.state.from]||'Revision mode'):r.filter?surgery:r.group?r.c.title:r.c?paperName(r.paper):r.paper&&!extraPapers().includes(r.paper)?surgery:'Subjects';
  view.className=r.group?'reading':'';
  view.replaceChildren();
  if(r.pyq!==undefined)showPyqs(r.pyq,version);
  else if(r.workspace)study.show(r.key);
  else if(home)subjectsView();
  else if(r.filter)revisionView(r);
  else if(r.group)reader(r,where,version);
  else menu(r);
  document.title=(r.pyq!==undefined?subjectNames[r.pyq]+' · PYQs':r.c?r.c.title:r.paper?paperName(r.paper):home?'Subjects':surgery)+' · MBBS Companion';
  view.focus({preventScroll:true});
  scrollTo(0,typeof where==='number'?where:0);
}
function navigate(path,back=false){
  remember();
  const r=resolveKey(path);
  const resume=resumeTarget;
  resumeTarget=null;
  const where=resume?.key===r.key?resume:r.anchor?{id:r.anchor,offset:0}:back||!r.group?positions.get(r.key):undefined;
  if(r.key===current&&active&&where){restore(where);remember();return}
  render(r,where);
}
function spacing(on){
  document.body.classList.toggle('roomy',on);
  $('relaxed').setAttribute('aria-pressed',String(on));
}
spacing(read('roomy')==='1');
$('relaxed').onclick=()=>{
  const next=!document.body.classList.contains('roomy');
  const pos=active&&position();
  spacing(next);write('roomy',next?'1':'0');
  if(pos)requestAnimationFrame(()=>restore(pos));
};
function setColumn(value){
  const width=['compact','wide'].includes(value)?value:'default';
  document.body.classList.toggle('compactColumn',width==='compact');
  document.body.classList.toggle('wideColumn',width==='wide');
  $('columnWidth').value=width;
}
setColumn(read('column'));
$('columnWidth').onchange=()=>{
  const pos=active&&position(),key=current;
  setColumn($('columnWidth').value);
  write('column',$('columnWidth').value);
  requestAnimationFrame(()=>{if(pos&&current===key){restore(pos);remember()}});
};
initNotes();
history.scrollRestoration='manual';
document.addEventListener('click',e=>{
  const a=e.target.closest('a[href^="#"]');
  if(!a||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button)return;
  e.preventDefault();
  if(a===$('back')&&history.state?.from===a.hash.slice(1)){
    // WebKit may reset scroll before hashchange. Capture the anchor while the answer is still visible.
    if(active){remember();active=null}
    history.back();return;
  }
  if(location.hash!==a.hash)history.pushState({from:current},'',a.hash);
  navigate(a.hash.slice(1));
});
addEventListener('hashchange',()=>navigate(location.hash.slice(1)||'subjects',true));
const initial=resolveKey(location.hash.slice(1)||'subjects'),recent=lastReading();
render(initial,initial.anchor?{id:initial.anchor,offset:0}:initial.key===recent?.key?recent:null);

// Reuse the existing authenticated heartbeat, only while an answer is visible.
globalThis.readingSample=()=>{
  if(!active?.c||document.hidden||document.documentElement.hasAttribute('data-locked')||read('share-reading')!=='1')return;
  return (innerWidth<600?'small':innerWidth<1024?'medium':'large')+'|'+chapterKey(active.c);
};

// Search only the visible group. Keep offsets and annotation anchors untouched.
const findAnswer=el('input'),hits=el('div'),answerTools=el('details','','examPlan');
findAnswer.type='search';findAnswer.id='answerFind';hits.id='answerHits';
findAnswer.placeholder='Search this question group';findAnswer.maxLength=100;
findAnswer.setAttribute('aria-label','Find in these answers');
answerTools.append(el('summary','Find in these answers'),findAnswer,hits);
$('readingSettings').append(answerTools);
function clearAnswerSearch(){
  findAnswer.value='';hits.replaceChildren();findAnswer.parentElement.open=false;
}
$('readingSettings').addEventListener('close',clearAnswerSearch);
findAnswer.oninput=()=>{
  hits.replaceChildren();
  const term=findAnswer.value.trim().toLowerCase();
  if(!term||!active)return;
  for(const node of active.nodes){
    const parts=node.querySelectorAll('h2,h3,h4,p,li,td,th,figcaption,dt,dd');
    const target=[...parts].find(part=>part.textContent.toLowerCase().includes(term))||
      (node.textContent.toLowerCase().includes(term)?node:null);
    if(!target)continue;
    const button=el('button',node.querySelector('h2').textContent,'studyBtn');
    button.onclick=()=>{
      $('readingSettings').close();
      if(!target.isConnected)return;
      scrollBy(0,target.getBoundingClientRect().top-readingTop()-12);
      remember();
    };
    hits.append(button);
  }
  if(!hits.childElementCount)hits.textContent='No matches in these answers.';
};

// Keep edge navigation, horizontal tables, selection, ink and pinch gestures native.
let swipe;
view.addEventListener('touchstart',e=>{
  swipe=null;
  if(!active||e.touches.length!==1||!$('drawBar').hidden||!$('markBar').hidden||
      e.target.closest('a,button,select,input,textarea,.wide,figure,table,canvas,svg')||
      !e.target.closest('.question')||(globalThis.visualViewport?.scale||1)>1)return;
  const {clientX:x,clientY:y}=e.touches[0];
  if(x>32&&x<innerWidth-32)swipe={x,y,at:e.timeStamp,page:active,id:position().id};
},{passive:true});
view.addEventListener('touchcancel',()=>{swipe=null},{passive:true});
view.addEventListener('touchend',e=>{
  const s=swipe;swipe=null;
  if(!s||s.page!==active||e.touches.length||e.timeStamp-s.at>600||!getSelection()?.isCollapsed)return;
  const dx=e.changedTouches[0].clientX-s.x,dy=e.changedTouches[0].clientY-s.y;
  if(Math.abs(dx)<65||Math.abs(dy)>24)return;
  const index=active.nodes.findIndex(n=>n.dataset.id===s.id);
  const next=active.nodes[index+(dx<0?1:-1)];
  if(next){restore({id:next.dataset.id,offset:0});remember()}
},{passive:true});

let pinch;
const distance=([a,b])=>Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
$('pan').addEventListener('touchstart',e=>{
  pinch=e.touches.length===2?{start:distance(e.touches),level:zoomLevels[zoomIndex]}:null;
},{passive:true});
$('pan').addEventListener('touchmove',e=>{
  if(!pinch?.start||e.touches.length!==2||!e.cancelable)return;
  e.preventDefault();
  const level=pinch.level*distance(e.touches)/pinch.start;
  const best=zoomLevels.reduce((a,v,i)=>Math.abs(v-level)<Math.abs(zoomLevels[a]-level)?i:a,0);
  if(best!==zoomIndex)zoomTo(best);
},{passive:false});
