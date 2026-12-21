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
  container.replaceChildren();
  for(const [year,names] of subjects){
    const grid=panel('grid subjects');
    for(const name of names){
      if(!(name+' '+(aliases[name]||'')).toLowerCase().includes(query)) continue;
      const item=linkTo('',name===surgery?'#home':'#review/'+subjectNames.indexOf(name));
      item.append(element('strong',name),element('span',name===surgery?'21 sections · '+bank.length+' HAQs →':'Personal cards · Notes pending →'));
      grid.append(item);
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
function filterQuestions(list,term,paper,type,chapter,sort){
  const terms=term.toLowerCase().trim().split(/\s+/);
  const matches=list.filter(q=>(!paper||paper===paperNumber(q))&&(!type||type===q.type)
    &&(!chapter||chapter===q.chapter)&&(sort!=='stars'||q.stars)
    &&terms.every(t=>(q.title+' '+q.ask+' '+q.chapter+' '+q.label).toLowerCase().includes(t)));
  return sort==='source'?matches:matches.sort((a,b)=>b.stars-a.stars);
}
let limit=15;
function showQuestions(){
  const rows=filterQuestions(bank,$('findQ').value,$('qPaper').value,$('qType').value,$('qChapter').value,$('qSort').value);
  $('qCount').textContent=rows.length+' of '+bank.length+' HAQs';
  $('questionList').replaceChildren();
  for(const q of rows.slice(0,limit)){
    const heading=element('h3',q.title);
    const item=panel('sheet',element('small','Paper '+paperNumber(q)+' · '+q.chapter),heading,element('strong',q.label));
    if(q.ask)item.append(element('p',q.ask));
    const actions=panel('row',linkTo('Read answer →',questionRoute(q)));
    if(globalThis.practiceQuestion)actions.append(action('Flashcard',()=>practiceQuestion(q)));
    item.append(actions);
    $('questionList').append(item);
  }
  $('moreQ').hidden=rows.length<=limit;
  if(!rows.length)$('questionList').append(element('p',bank.length?'No matching HAQs. Try resetting the filters.':'Question index unavailable. Reconnect and reload.'));
}
for(const id of ['findQ','qPaper','qChapter','qType','qSort']){
  $(id)[id==='findQ'?'oninput':'onchange']=()=>{limit=15;showQuestions()};
}
$('moreQ').onclick=()=>{limit+=15;showQuestions()};
$('resetQ').onclick=()=>{
  for(const id of ['findQ','qPaper','qType','qChapter'])$(id).value='';
  $('qSort').value='top';
  limit=15;
  showQuestions();
};
const tabs=['subjects','home','haqs','review','tools'];
const scrollPositions=new Map();
let lastTab;
function openTab(){
  const key=location.hash.slice(1).split('/')[0];
  const tab=tabs.includes(key)?key:'home';
  const reading=!$('reader').hidden;
  if(lastTab&&!reading)scrollPositions.set(lastTab,window.scrollY);
  lastTab=reading?null:tab;
  if(reading)return;
  for(const name of tabs)$(name==='home'?'chapters':name).hidden=name!==tab;
  document.querySelectorAll('#dock a').forEach(a=>{
    if(a.hash==='#'+tab)a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  });
  if(tab==='subjects')listSubjects();
  if(tab==='haqs')showQuestions();
  if(tab==='review'&&globalThis.openReview){
    openReview();
    scrollPositions.set(tab,0);
  }
  window.scrollTo(0,scrollPositions.get(tab)||0);
}
if('scrollRestoration' in history)history.scrollRestoration='manual';
addEventListener('scroll',()=>{
  if(lastTab&&!$('home').hidden)scrollPositions.set(lastTab,window.scrollY);
},{passive:true});
addEventListener('hashchange',openTab);
openTab();
