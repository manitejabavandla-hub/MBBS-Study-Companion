// HAQ mastery is self-assessed for a whole answer, independent of card ratings.
const examStates=['Pending','Weak','Completed'];
const mastery=records('mastery');
const statusOf=q=>mastery[q.id]?.value||'Pending';
const markIds={markAll:'',mark3:'3',mark6:'6',mark15:'15'};
let markGroup='',limit=15;

function groupsFor(q){
  // Never treat a question number, e.g. "SAQ 3", as a mark.
  if(/15\s*\/\s*6\b/.test(q.label))return ['15','6'];
  if(/6\s*\/\s*3\s*marks/i.test(q.label))return ['6','3'];
  if(/\b3\s*m(?:arks)?\b/i.test(q.label))return ['3'];
  if(/\b15\s*marks\b/i.test(q.label))return ['15'];
  return [{LAQ:'15',SAQ:'6',VSAQ:'3'}[q.type]];
}
function filterQuestions(list,term,paper,type,chapter,sort,group='',status=''){
  const terms=term.toLowerCase().trim().split(/\s+/);
  const matches=list.filter(q=>(!paper||paper===paperNumber(q))&&(!type||type===q.type)
    &&(!chapter||chapter===q.chapter)&&(sort!=='stars'||q.stars)
    &&(!group||groupsFor(q).includes(group))&&(!status||statusOf(q)===status)
    &&terms.every(t=>(q.title+' '+q.ask+' '+q.chapter+' '+q.label).toLowerCase().includes(t)));
  return sort==='source'?matches:matches.sort((a,b)=>b.stars-a.stars);
}
function sprintCards(rows){
  // One card per topic, weak first. Prefer overdue cards to unseen ones.
  const pool=rows.filter(q=>statusOf(q)!=='Completed'||$('qState').value==='Completed');
  pool.sort((a,b)=>Number(statusOf(b)==='Weak')-Number(statusOf(a)==='Weak')||b.stars-a.stars);
  return pool.slice(0,10).map(q=>{
    const {due,fresh,later}=queue(cardsFor(q));
    return due[0]||fresh[0]||later[0];
  });
}
function statusPicker(q){
  const select=element('select','');
  select.setAttribute('aria-label','Revision status for '+q.title);
  for(const state of examStates)select.append(option(state));
  select.value=statusOf(q);
  select.className='mastery '+select.value.toLowerCase();
  select.onchange=()=>{
    mastery[q.id]={value:select.value,updated:Date.now()};
    write('mastery',JSON.stringify(mastery));
    globalThis.progressChanged?.();
    if($('qState').value)showQuestions();
    else{
      select.className='mastery '+select.value.toLowerCase();
      updatePlan(filteredRows());
    }
  };
  return select;
}
function filteredRows(){
  return filterQuestions(bank,$('findQ').value,$('qPaper').value,$('qType').value,
    $('qChapter').value,$('qSort').value,markGroup,$('qState').value);
}
function updatePlan(rows){
  const completed=bank.filter(q=>statusOf(q)==='Completed').length;
  const weak=bank.filter(q=>statusOf(q)==='Weak').length;
  $('examStats').textContent=completed+' of '+bank.length+' completed · '+weak+' weak';
  const n=sprintCards(rows).length;
  $('sprint').textContent=n?'Quick revision · '+n:'Quick revision';
  $('sprint').disabled=!n;
  $('sprint').onclick=()=>{
    const cards=sprintCards(rows);
    if(!cards.length)return;
    chosen={cards,origin:'sprint'};
    location.hash='#review';
  };
}
function showQuestions(){
  const rows=filteredRows();
  updatePlan(rows);
  $('qCount').textContent=rows.length+' of '+bank.length+' HAQs';
  for(const [id,group] of Object.entries(markIds))$(id).setAttribute('aria-pressed',group===markGroup);
  const count=['qPaper','qChapter','qType'].filter(id=>$(id).value).length+Number($('qSort').value!=='top');
  $('moreFilters').textContent=(count?'Filters ('+count+')':'Filters')+($('extraFilters').hidden?' ↓':' ↑');
  $('questionList').replaceChildren();
  for(const q of rows.slice(0,limit)){
    const heading=element('h3',q.title);
    const meta=panel('examMeta',element('small','Paper '+paperNumber(q)+' · '+q.chapter),statusPicker(q));
    const item=panel('sheet examItem',meta,heading,element('strong',q.label));
    if(q.ask){
      const wording=element('details','');
      wording.append(element('summary','Exam wording'),element('p',q.ask));
      item.append(wording);
    }
    const actions=panel('row',linkTo('Read answer →',questionRoute(q)),
      action(q.recall.length>1?q.recall.length+' flashcards':'Flashcard',()=>practiceQuestion(q)));
    item.append(actions);
    $('questionList').append(item);
  }
  $('moreQ').hidden=rows.length<=limit;
  if(!rows.length)$('questionList').append(element('p',bank.length?'No matching HAQs. Try resetting the filters.':'Question index unavailable. Reconnect and reload.'));
}
for(const [id,group] of Object.entries(markIds)){
  $(id).onclick=()=>{markGroup=group;limit=15;showQuestions()};
}
for(const id of ['findQ','qPaper','qChapter','qType','qSort','qState']){
  $(id)[id==='findQ'?'oninput':'onchange']=()=>{limit=15;showQuestions()};
}
$('moreFilters').onclick=()=>{
  $('extraFilters').hidden=!$('extraFilters').hidden;
  $('moreFilters').setAttribute('aria-expanded',!$('extraFilters').hidden);
  showQuestions();
};
$('moreQ').onclick=()=>{limit+=15;showQuestions()};
$('resetQ').onclick=()=>{
  for(const id of ['findQ','qPaper','qType','qChapter','qState'])$(id).value='';
  $('qSort').value='top';
  markGroup='';
  limit=15;
  showQuestions();
};
function examDays(date,now){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date))return null;
  const ms=Date.parse(date+'T00:00:00Z');
  if(!Number.isFinite(ms)||new Date(ms).toISOString().slice(0,10)!==date)return null;
  return ms/DAY-dayOf(now);
}
function updateCountdown(now=Date.now()){
  const days=examDays(read('examDate'),now);
  const planned=days!==null&&days>=0;
  const label=planned?(days===0?'Exam today':days===1?'Exam tomorrow':days+' days to exam'):'Set exam date';
  $('countdown').textContent=label;
  $('todayExam').hidden=!planned;
  $('todayExam').textContent='General Surgery · '+label+' ›';
}
$('countdown').onclick=()=>{
  $('examDate').min=new Date(dayOf(Date.now())*DAY).toISOString().slice(0,10);
  $('examDate').value=read('examDate')||'';
  $('removeExam').hidden=!$('examDate').value;
  $('examDialog').showModal();
};
$('examForm').onsubmit=event=>{
  event.preventDefault();
  const days=examDays($('examDate').value,Date.now());
  if(days===null||days<0)return;
  write('examDate',$('examDate').value);
  $('examDialog').close();updateCountdown();
};
$('cancelExam').onclick=()=>$('examDialog').close();
$('removeExam').onclick=()=>{
  write('examDate','');$('examDialog').close();updateCountdown();
};
updateCountdown();
if(!$('haqs').hidden)showQuestions();
