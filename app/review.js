// Store dates for day intervals, absolute timestamps for ten-minute retries.
const DAY=86400000, IST=330*60000;
const goodTime=t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t);
let alarm=read('alarm');
if(!goodTime(alarm))alarm='08:00';
const dayOf=ms=>Math.floor((ms+IST)/DAY);
const atAlarm=(day,time=alarm)=>day*DAY-IST+(Number(time.slice(0,2))*60+Number(time.slice(3)))*60000;
const dueTime=r=>r.retry||atAlarm(r.day);
const dateLabel=ms=>new Date(ms).toLocaleString('en-IN',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit',timeZone:'Asia/Kolkata'})+' IST';
function schedule(prev,rating,now){
  if(rating==='Again')return {retry:now+600000,interval:0,updated:now};
  const days=prev?.interval||0;
  const factor={Hard:1.3,Good:2.2,Easy:3.5}[rating];
  const interval=Math.min(365,days?Math.ceil(days*factor):{Hard:1,Good:2,Easy:4}[rating]);
  return {interval,day:dayOf(now)+interval,updated:now};
}
function records(key){
  try{
    const value=JSON.parse(read(key));
    if(value&&typeof value==='object'&&!Array.isArray(value))return value;
  }catch{}
  return {};
}
const reviews=records('reviews'), personal=records('personal');
const allRatings=['Again','Hard','Good','Easy'];
function myCards(){
  return Object.values(personal).filter(c=>c&&!c.deleted&&subjectNames.includes(c.subject));
}
function cardsFor(q){
  return q.recall.map(c=>({
    id:c.id,title:c.front,answer:q.sections[c.section].lines[c.line],
    chapter:q.chapter,source:q,stars:q.stars
  }));
}
const recallDeck=bank.flatMap(cardsFor);
const reviewIds=new Set(recallDeck.map(c=>c.id));
function allCards(){
  return [...myCards(),...recallDeck];
}
function inDeck(c){
  return (!$('deck').value||(c.subject||surgery)===$('deck').value)&&(!$('topic').value||c.chapter===$('topic').value);
}
function queue(cards,now=Date.now()){
  const due=[],fresh=[],later=[];
  for(const c of cards){
    const r=reviews[c.id];
    if(!r)fresh.push(c);
    else (dueTime(r)<=now?due:later).push(c);
  }
  const byTime=(a,b)=>dueTime(reviews[a.id])-dueTime(reviews[b.id]);
  due.sort(byTime);later.sort(byTime);
  fresh.sort((a,b)=>(b.stars??10)-(a.stars??10));
  return {due,fresh,later};
}
function option(name){
  const el=element('option',name);
  el.value=name;
  return el;
}
for(const subject of subjectNames){
  $('deck').append(option(subject));
  $('cardSubject').append(option(subject));
}
for(const chapter of new Set(bank.map(q=>q.chapter)))$('topic').append(option(chapter));
let active=null,editing=null,chosen=null,round=null,readingCard=false;
function practiceQuestion(q){
  chosen={cards:cardsFor(q),origin:'exam'};
  location.hash='#review';
}
function openReview(){
  const part=location.hash.split('/')[1];
  if(readingCard&&round&&!chosen&&part===undefined){
    readingCard=false;
    return;
  }
  readingCard=false;
  if(part!==undefined||chosen){
    $('deck').value=chosen?(chosen.origin==='deck'?'':surgery):subjectNames[Number(part)]||'';
    $('topic').value='';
  }
  $('topic').disabled=!!$('deck').value&&$('deck').value!==surgery;
  $('editor').hidden=true;
  active=null;
  showDeck();
  if(chosen){beginRound(chosen.cards,chosen.origin);chosen=null}
  refreshReminders();
}
$('deck').onchange=()=>{
  $('topic').value='';
  $('topic').disabled=!!$('deck').value&&$('deck').value!==surgery;
  if(location.hash!=='#review')history.replaceState(null,'','#review');
  showDeck();
};
$('topic').onchange=showDeck;
function showDeck(){
  $('review').removeAttribute('data-studying');
  round=null;
  active=null;
  const {due,fresh,later}=queue(allCards().filter(inDeck));
  const count=element('h2',due.length?due.length+' due now':fresh.length?'Ready to practise':'No cards due');
  const stats=panel('sheet deck',element('small',$('deck').value||'All subjects'),count,
    element('p',fresh.length+' new · '+later.length+' scheduled'));
  if(later.length)stats.append(element('p','Next review · '+dateLabel(dueTime(reviews[later[0].id]))));
  if(due.length||fresh.length){
    const next=[...due,...fresh].slice(0,5);
    stats.append(element('p','Think of your answer, check it, then rate your recall. Due cards come first.'),
      action('Start '+next.length+' card'+(next.length===1?'':'s'),()=>beginRound(next),'primary'));
  }else if(!later.length){
    stats.append(element('p','No cards here yet. Create a question and answer to start this deck.'));
  }
  if(!$('deck').value||$('deck').value===surgery)stats.append(linkTo('Choose an exam HAQ →','#haqs'));
  $('session').replaceChildren(stats);
  $('myCards').replaceChildren();
  const cards=myCards().filter(inDeck);
  if(!cards.length)$('myCards').append(element('p','Your personal cards for this selection will appear here.'));
  for(const c of cards){
    $('myCards').append(panel('row',action(c.title,()=>studyCard(c)),action('Edit',()=>editCard(c)),action('Delete',()=>{
      if(!confirm('Delete this flashcard and its review schedule?'))return;
      personal[c.id]={id:c.id,deleted:true,updated:Date.now()};
      delete reviews[c.id];
      saveStudy();$('editor').hidden=true;showDeck();
    })));
  }
}
function editCard(c){
  editing=c?.id;
  $('cardSubject').value=c?.subject||$('deck').value||surgery;
  $('front').value=c?.title||'';
  $('reverse').value=c?.answer||'';
  $('editor').hidden=false;
  $('front').focus();
}
$('addCard').onclick=()=>editCard();
$('cancelCard').onclick=()=>{$('editor').hidden=true};
$('editor').onsubmit=event=>{
  event.preventDefault();
  const title=$('front').value.trim(),answer=$('reverse').value.trim();
  if(!title||!answer){$(title?'reverse':'front').focus();return}
  const id=editing||'my-'+crypto.randomUUID();
  const subject=$('cardSubject').value;
  personal[id]={id,title,answer,subject,updated:Date.now()};
  delete reviews[id];
  saveStudy();
  $('editor').hidden=true;
  $('deck').value=subject;
  $('deck').onchange();
  studyCard(personal[id]);
};
function saveStudy(){
  write('personal',JSON.stringify(personal));
  write('reviews',JSON.stringify(reviews));
  refreshReminders();
  globalThis.progressChanged?.();
}
function roundFor(cards){
  const {due,fresh}=queue(cards);
  return [...due,...fresh].slice(0,5);
}
function beginRound(items,origin='deck'){
  const cards=items.filter(Boolean);
  if(!cards.length){showDeck();return}
  round={cards,index:0,origin,missed:0};
  present();
}
function studyCard(c){beginRound([c])}
function present(){
  const c=round.cards[round.index];
  active=c;
  $('review').setAttribute('data-studying','true');
  const label=element('small',(round.origin==='sprint'?'Quick revision · ':'')+(c.chapter||c.subject));
  const position=element('span',(round.index+1)+' of '+round.cards.length);
  const bar=element('progress','');
  bar.max=round.cards.length;
  bar.value=round.index+1;
  bar.setAttribute('aria-label','Card number');
  const question=element('h2',c.title);
  question.setAttribute('tabindex','-1');
  const face=panel('sheet flash',panel('roundHead',label,position),bar,question);
  const help=element('p','Try answering from memory first.');
  const foot=panel('row',round.origin==='deck'?action('End session',showDeck):linkTo('Back to HAQs','#haqs'));
  if(c.source){
    const link=linkTo('Full exam answer →',questionRoute(c.source));
    link.onclick=()=>{
      globalThis.answerOrigin='#review';
      readingCard=true;
    };
    foot.append(link);
  }
  const flip=action('Show answer',()=>{
    if(flip.hidden)return;
    flip.hidden=help.hidden=true;
    const answer=panel('answerBox',element('small','Answer'),element('p',c.answer));
    face.append(answer,element('h3','How did you do?'),element('p','Choose when to see this card again.'));
    const grades=panel('grades');
    const labels=['Forgot','Needed help','Got it','Easy'];
    allRatings.forEach((rating,i)=>{
      const plan=schedule(reviews[c.id],rating,Date.now());
      const b=action(labels[i],()=>{
        if(active!==c)return;
        const result=schedule(reviews[c.id],rating,Date.now());
        reviews[c.id]=result;
        logReview(result.updated);
        saveStudy();
        if(i<2)round.missed++;
        round.index++;
        if(round.index<round.cards.length)present();
        else finishRound();
      });
      b.append(element('span',plan.retry?'10 min':plan.interval+(plan.interval===1?' day':' days')));
      grades.append(b);
    });
    face.append(grades);
    answer.setAttribute('tabindex','-1');
    answer.focus({preventScroll:true});
    grades.scrollIntoView({block:'nearest'});
  },'primary');
  face.append(help,flip);
  $('session').replaceChildren(face,foot);
  question.focus({preventScroll:true});
  $('session').scrollIntoView({block:'start'});
}
function finishRound(){
  const n=round.cards.length;
  const note=panel('sheet summary',element('small','Session complete'),
    element('h2',n+' card'+(n===1?'':'s')+' reviewed'),
    element('p',(n-round.missed)+' recalled · '+round.missed+' to practise again'));
  const first=Math.min(...round.cards.map(c=>dueTime(reviews[c.id])));
  note.append(element('p','Next review for this set · '+dateLabel(first)));
  const next=roundFor(allCards().filter(inDeck));
  if(round.origin!=='deck')note.append(linkTo('Back to exam HAQs','#haqs'));
  else if(next.length)note.append(action('Study '+next.length+' more',()=>beginRound(next),'primary'));
  note.append(action('Back to decks',showDeck));
  active=null;
  round=null;
  $('session').replaceChildren(note);
  $('session').scrollIntoView({block:'nearest'});
}
$('reviewTime').value=alarm;
$('alerts').checked=read('alerts')!=='off';
$('alerts').onchange=()=>{
  write('alerts',$('alerts').checked?'on':'off');
  refreshReminders();
};
$('reviewTime').onchange=()=>{
  if(goodTime($('reviewTime').value)){
    alarm=$('reviewTime').value;
    write('alarm',alarm);
    if(!active)showDeck();
    refreshReminders();
  }else $('reviewTime').value=alarm;
};
function notificationEnabled(){
  return globalThis.Notification?.permission==='granted'&&read('notify')==='on';
}
function notifyButton(){
  $('notify').textContent=notificationEnabled()?'Disable device alerts':'Enable device alerts';
}
$('notify').onclick=async()=>{
  try{
    if(notificationEnabled()){
      write('notify','off');
    }else{
      if(!globalThis.Notification?.requestPermission||!navigator.serviceWorker)throw Error();
      const permission=await Notification.requestPermission();
      if(permission!=='granted')throw Error();
      write('notify','on');
    }
    $('notifyInfo').textContent='Device alerts work while the app is running. Use a calendar when closed.';
  }catch{
    $('notifyInfo').textContent='Device permission unavailable. Use a calendar reminder or check your browser settings.';
  }
  notifyButton();
  refreshReminders();
};
let lastAlert='',lastDue='';
function refreshReminders(){
  const {due,later}=queue(allCards());
  const n=due.length;
  globalThis.updateCountdown?.();
  if(globalThis.showToday&&!$('today').hidden)showToday();
  $('dueHome').textContent=n?n+' due':'→';
  $('badge').hidden=!n;
  $('badge').textContent=n;
  $('reminder').hidden=!n||!$('alerts').checked||location.hash.startsWith('#review');
  $('reminder').textContent=n+' flashcard'+(n===1?'':'s')+' due · Review now →';
  $('calendar').disabled=!n&&!later.length;
  $('nextDue').textContent=n+' due now'+(later.length?' · Next '+dateLabel(dueTime(reviews[later[0].id])):'');
  const stamp=due.map(c=>c.id+':'+dueTime(reviews[c.id])).join(',');
  if(stamp!==lastDue&&!$('review').hidden&&!active&&$('editor').hidden)showDeck();
  lastDue=stamp;
  if(n&&notificationEnabled()&&stamp!==lastAlert&&stamp!==read('notified')){
    lastAlert=stamp;
    navigator.serviceWorker?.ready.then(reg=>reg.showNotification('MBBS Companion',{
      body:n+' flashcard'+(n===1?' is':'s are')+' due for review.',tag:'mbbs-review'
    })).then(()=>write('notified',stamp)).catch(()=>{lastAlert='';$('notifyInfo').textContent='Device alerts failed. Use a calendar reminder.'});
  }
}
function calendarText(daily,now=Date.now()){
  const stamp=t=>new Date(t).toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
  const times=new Set();
  if(daily)times.add(atAlarm(dayOf(now)+(atAlarm(dayOf(now))<=now?1:0)));
  else for(const c of allCards())if(reviews[c.id])times.add(Math.max(dueTime(reviews[c.id]),now+60000));
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//MBBS Companion//Study//EN'];
  for(const t of times){
    lines.push('BEGIN:VEVENT','UID:'+(daily?'daily':t)+'@mbbs-companion','DTSTAMP:'+stamp(now),
      'DTSTART:'+stamp(t),'DURATION:PT10M','SUMMARY:Review MBBS flashcards');
    if(daily)lines.push('RRULE:FREQ=DAILY');
    lines.push('BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Time to review flashcards',
      'TRIGGER:PT0S','END:VALARM','END:VEVENT');
  }
  return [...lines,'END:VCALENDAR',''].join('\r\n');
}
function download(name,data,type){
  const url=URL.createObjectURL(new Blob([data],{type}));
  const a=linkTo(name,url);
  a.download=name;
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
}
$('daily').onclick=()=>download('mbbs-daily.ics',calendarText(true),'text/calendar;charset=utf-8');
$('calendar').onclick=()=>download('mbbs-reviews.ics',calendarText(false),'text/calendar;charset=utf-8');
notifyButton();
addEventListener('hashchange',refreshReminders);
addEventListener('pageshow',refreshReminders);
document.addEventListener('visibilitychange',refreshReminders);
setInterval(refreshReminders,30000);
if(!$('review').hidden)openReview();
refreshReminders();
function allDecks(){
  $('deck').value='';
  $('topic').value='';
  $('topic').disabled=false;
}
$('reminder').onclick=allDecks;
navigator.serviceWorker?.addEventListener('message',event=>{
  if(event.data==='review'){allDecks();location.hash='#review';if(!active)showDeck()}
});
