// Use the same subject order as the deck picker. Keep icon paths out of note content.
const subjectSymbols=[
  'M3 20q4 1 7-2L21 6a2 2 0 0 0-3-3L7 15Z M9 13l4 3',
  'M4 3H2v5a5 5 0 0 0 10 0V3h-2M7 13v3a6 6 0 0 0 12 0v-3m0 0a3 3 0 1 0 0-6 3 3 0 1 0 0 6',
  'M12 2a7 7 0 1 0 0 14 7 7 0 1 0 0-14M12 16v6m-3-2h6',
  'M12 4a9 9 0 1 0 .1 0M12 4c-3 0-3 4 0 4m-4 4h.2m7.6 0h.2M9 16q3 3 6 0',
  'M8 5a3 3 0 1 0-5 3q-1 4 4 3l6 6q-1 5 3 4a3 3 0 1 0 3-5q2-4-3-4L11 7q0-5-3-2Z',
  'M2 7q5-5 10 0t10 0M2 12q5-5 10 0t10 0M2 17q5-5 10 0t10 0',
  'M8 22v-5c-9-11 7-21 11-9l3 5h-3v5h-5v4M8 8h5m-2-2v5',
  'M6 16l-3 4m2-6 5 5m-3-3 9-10 3 3-9 9M14 4l7 7M18 7l3-4',
  'M3 7V3h5m8 0h5v4m0 10v4h-5m-8 0H3v-4M7 12h10m-5-5v10',
  'M12 2v9m0 0-4 4m4-4 4 4M9 9C8 2 2 12 2 19q0 4 7 0Zm6 0c1-7 7 3 7 10q0 4-7 0Z',
  'M12 5C6 0 1 5 5 13l2 7q2 5 4-4 1-4 2 0 2 9 4 4l2-7c4-8-1-13-7-8Z',
  'M9 3a4 4 0 1 0 0 8 4 4 0 1 0 0-8M2 21v-2a7 6 0 0 1 14 0v2m0-17a4 4 0 0 1 0 7m3 3q4 1 3 7',
  'M12 3v18M6 21h12M3 6h18M6 6l-4 9q4 4 8 0L6 6m12 0-4 9q4 4 8 0l-4-9',
  'M1 12Q12-4 23 12 12 28 1 12Zm11-4a4 4 0 1 0 0 8 4 4 0 1 0 0-8',
  'M5 9a7 7 0 1 1 12 5l-4 6a4 4 0 0 1-7-2m3-9q2-6 6-1c2 4-4 3-4 7',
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
function subjectLink(name){
  const index=subjectNames.indexOf(name);
  const item=linkTo('',index===0?'#home':'#review/'+index);
  const count=myCards().filter(c=>c.subject===name).length;
  const info=index===0?entries.length+' sections · '+bank.length+' HAQs':
    (count?count+' personal card'+(count===1?'':'s'):'Personal cards')+' · Notes pending';
  item.append(element('strong',name),element('span',info),subjectIcon(index));
  if(!index)item.onclick=()=>visitChapters(false);
  return item;
}
function visitChapters(savedOnly){
  $('search').value='';
  $('paper').value='all';
  filter=savedOnly?1:0;
  scrollPositions.set('home',0);
}
function goalValue(input){
  const n=Number(input);
  return Number.isInteger(n)&&n>0&&n<=500?n:10;
}
function showToday(now=Date.now()){
  const {today,count,streak,week,total}=activitySummary(now);
  const goal=goalValue(read('goal'));
  const name=(read('firstName')||'').trim().slice(0,22);
  const date=new Date(now);
  $('date').textContent=date.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',timeZone:'Asia/Kolkata'});
  $('greeting').textContent=name?'Hello, '+name:'Today';
  $('streak').textContent=streak+' day streak';
  const question=cardById.get(read('recentQuestion'));
  const resume=titles.has(recent);
  const exact=resume&&question?.path===recent;
  $('studyLabel').textContent=resume?'Continue studying':'Study notes';
  $('focusTitle').textContent=resume?(exact?question.title:titles.get(recent)):surgery;
  $('focusDetail').textContent=resume?'General Surgery · Paper '+(recent.startsWith('paper2/')?'II':'I'):
    '2 papers · '+entries.length+' sections';
  $('continueText').textContent=resume?'Resume':'View chapters';
  $('continue').href=resume?(exact?questionRoute(question):route(recent)):'#home';
  $('continue').onclick=()=>{
    if(!resume)visitChapters(false);
    if(exact)globalThis.answerOrigin='#today';
  };
  const progress=Math.min(100,count/goal*100);
  $('goalPercent').textContent=Math.floor(progress)+'%';
  $('ringFill').setAttribute('stroke-dasharray',progress+' 100');
  $('goalCount').textContent=count+' of '+goal+' review'+(goal===1?'':'s');
  $('goalHint').textContent=count>=goal?'Goal reached':(goal-count)+' left today';
  const {due,fresh}=queue(allCards(),now);
  $('reviewNow').textContent=(due.length?'Review due cards':fresh.length?'Start review':'View cards')+' ›';
  $('quickHAQ').textContent=bank.length+' questions';
  $('quickCards').textContent=due.length?due.length+' due':fresh.length+' new';
  $('quickSavedCount').textContent=saved.size+' chapter'+(saved.size===1?'':'s');
  // Keep Surgery within one tap. Surface active personal decks next.
  const latest=new Map();
  for(const c of myCards()){
    latest.set(c.subject,Math.max(latest.get(c.subject)||0,reviews[c.id]?.updated||c.updated));
  }
  const names=subjectNames.slice(1).sort((a,b)=>(latest.get(b)||0)-(latest.get(a)||0));
  $('featuredSubjects').replaceChildren(...[surgery,...names.slice(0,2)].map(subjectLink));
  $('weeklyTotal').textContent=total;
  $('weekLabel').textContent=total===1?'flashcard review':'flashcard reviews';
  const scale=Math.max(goal,...week);
  $('bars').replaceChildren(...week.map((n,i)=>{
    const day=new Date((today-6+i)*DAY);
    const dateName=day.toLocaleDateString('en-GB',{weekday:'short',timeZone:'UTC'});
    const fill=element('i','');
    fill.setAttribute('style','height:'+(n/scale*100)+'%');
    const column=panel('column',element('b',String(n)),panel('track',fill),element('span',dateName));
    column.setAttribute('title',dateName+' · '+n+' reviews');
    return column;
  }));
}
$('editGoal').onclick=()=>{
  $('firstName').value=read('firstName')||'';
  $('goalInput').value=goalValue(read('goal'));
  $('preferences').showModal();
};
$('cancelGoal').onclick=()=>$('preferences').close();
$('settings').onsubmit=e=>{
  e.preventDefault();
  write('firstName',$('firstName').value.trim().slice(0,22));
  write('goal',String(goalValue($('goalInput').value)));
  $('preferences').close();
  showToday();
};
$('quickSaved').onclick=()=>visitChapters(true);
$('quickReview').onclick=allDecks;
$('reviewNow').onclick=()=>{
  allDecks();
  const cards=roundFor(allCards());
  chosen=cards.length?{cards,origin:'deck'}:null;
};
// The first route is resolved before review.js and today.js have loaded.
if(!$('today').hidden)showToday();
if(!$('subjects').hidden)listSubjects();
