// Primary navigation is separate from the original chapter and reader routes.
const subjects=[
  ['Final year',['General Surgery','General Medicine','Obstetrics & Gynaecology','Paediatrics','Orthopaedics','Dermatology, Venereology & Leprosy','Psychiatry','Anaesthesiology','Radiodiagnosis','Respiratory Medicine','Dentistry']],
  ['Third year',['Community Medicine','Forensic Medicine & Toxicology','Ophthalmology','Otorhinolaryngology']],
  ['Second year',['Pathology','Pharmacology','Microbiology']],
  ['First year',['Anatomy','Physiology','Biochemistry']]
];
const subjectNames=subjects.flatMap(([,names])=>names);
const surgery=subjectNames[0];
const aliases={'Otorhinolaryngology':'ent ear nose throat','Obstetrics & Gynaecology':'obg obgyn obstetrics gynecology','Community Medicine':'psm spm','Forensic Medicine & Toxicology':'fmt','Radiodiagnosis':'radiology','Paediatrics':'pediatrics','Dermatology, Venereology & Leprosy':'skin dvl','Anaesthesiology':'anaesthesia anesthesia'};
const bank=globalThis.examQuestions||[];
const cardById=new Map(bank.map(q=>[q.id,q]));
const questionRoute=q=>'#answer/'+q.id;
const panel=(cls,...items)=>{
  const el=element('div','');
  el.className=cls;
  el.append(...items);
  return el;
};
function action(label,fn,cls=''){
  const b=element('button',label);
  b.className=cls;
  b.onclick=fn;
  return b;
}
function linkTo(label,href){
  const a=element('a',label);
  a.href=href;
  if(href.startsWith('#answer/'))a.onclick=()=>{
    globalThis.answerOrigin=location.hash.startsWith('#review')?'#review':location.hash==='#tools'?'#tools':'#haqs';
  };
  return a;
}
function listSubjects(){
  const query=$('subjectSearch').value.toLowerCase().trim();
  const container=$('subjectList');
  if(!globalThis.subjectLink)return;
  container.replaceChildren();
  for(const [year,names] of subjects){
    const grid=panel('grid subjects');
    for(const name of names){
      if(!(name+' '+(aliases[name]||'')).toLowerCase().includes(query)) continue;
      grid.append(subjectLink(name));
    }
    if(grid.children.length)container.append(element('h2',year),grid);
  }
  if(!container.children.length)container.append(element('p','No matching subjects.'));
}
$('subjectSearch').oninput=listSubjects;
$('haqCount').textContent=bank.length||'→';
for(const name of new Set(bank.map(q=>q.chapter))){
  const option=element('option',name);
  option.value=name;
  $('qChapter').append(option);
}
const paperNumber=q=>q.path==='theory.html'?'1':'2';
const tabs=['today','subjects','home','haqs','review','tools'];
const scrollPositions=new Map();
let lastTab;
const mobileScroll=()=>globalThis.matchMedia?.('(max-width:900px)').matches;
const pageOffset=()=>mobileScroll()?$('home').scrollTop:window.scrollY;
function openTab(){
  const key=location.hash.slice(1).split('/')[0];
  const tab=tabs.includes(key)?key:'today';
  const reading=!$('reader').hidden;
  if(lastTab&&!reading)scrollPositions.set(lastTab,pageOffset());
  lastTab=reading?null:tab;
  if(reading)return;
  for(const name of tabs)$(name==='home'?'chapters':name).hidden=name!==tab;
  document.querySelectorAll('#dock a').forEach(a=>{
    if(a.hash==='#'+(tab==='home'?'subjects':tab))a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  });
  if(tab==='today'&&globalThis.showToday)showToday();
  if(tab==='subjects')listSubjects();
  if(tab==='haqs'&&globalThis.showQuestions)showQuestions();
  if(tab!=='review'&&globalThis.openReview)readingCard=false;
  if(tab==='review'&&globalThis.openReview){
    openReview();
    scrollPositions.set(tab,0);
  }
  const top=scrollPositions.get(tab)||0;
  if(mobileScroll())$('home').scrollTop=top;
  else window.scrollTo(0,top);
}
if('scrollRestoration' in history)history.scrollRestoration='manual';
$('home').addEventListener('scroll',()=>{
  if(lastTab&&mobileScroll()&&!$('home').hidden)scrollPositions.set(lastTab,pageOffset());
},{passive:true});
addEventListener('scroll',()=>{
  if(lastTab&&!$('home').hidden)scrollPositions.set(lastTab,pageOffset());
},{passive:true});
addEventListener('hashchange',openTab);
openTab();
