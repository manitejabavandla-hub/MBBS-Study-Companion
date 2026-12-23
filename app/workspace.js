// Loaded inside the verified reader only. Search indexes never leave the tab.
globalThis.study=(()=>{
  const names={home:'Home',find:'Search',due:'Scheduled reviews',exam:'Exam practice',notebook:'My notebook',student:'Profile'};
  const tabs=[['home','Home','M3 10L12 3L21 10V21H15V14H9V21H3Z'],['subjects','Library','M4 4V20M9 4V20M14 4L20 20'],['revision/marked','Revision','M3 11A9 9 0 1 1 6 19M3 4V11H10M12 7V12L16 14'],['notebook','Notebook','M6 3H20V21H6ZM3 8H9M3 16H9'],['student','Profile','M8 7A4 4 0 1 0 16 7A4 4 0 1 0 8 7M4 21A8 8 0 0 1 20 21']];
  let bank,bar,stop=()=>{};
  const filters={};
  const day=(n=0)=>{const d=new Date();d.setDate(d.getDate()+n);return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000};
  const grades=['Difficult','Moderate','Easy','Mastered'];
  const intervals=[1,3,7,15];
  function save(key,v){
    if(document.documentElement.dataset.ended!==undefined)return false;
    try{localStorage.setItem(readerPrefix+key,v);return true}catch{return false}
  }
  function button(label,fn){
    const b=el('button',label,'studyBtn');b.type='button';b.onclick=fn;return b;
  }
  function nav(r){
    stop();stop=()=>{};
    if(!bar){
      bank=catalog.chapters.flatMap(c=>c.groups.flatMap(g=>g.ids.map((id,i)=>({
        id,title:g.titles[i],type:g.type,paper:c.paper,key:readingKey(c,g)+'/'+g.anchors[i],
        detail:paperName(c.paper)+' · '+c.title+' · '+g.type+' '+(i+1)
      }))));
      bar=el('nav');bar.id='studentNav';bar.setAttribute('aria-label','Study navigation');
      for(const [key,label,d] of tabs){
        const a=link(key,''),ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');
        svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');p.setAttribute('d',d);
        svg.append(p);a.append(svg,label);bar.append(a);
      }
      document.body.append(bar);
      document.addEventListener('keydown',e=>{
        if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'&&!document.querySelector('dialog[open]')){
          e.preventDefault();location.hash='find';
        }
      });
    }
    bar.hidden=!!r.group;
    document.body.classList.toggle('withNav',!r.group);
    document.body.classList.toggle('warm',read('warm')==='1');
    const selected=r.filter||r.key==='due'?2:r.paper||r.key==='surgery'?1:tabs.findIndex(t=>t[0]===r.key);
    Array.from(bar.children).forEach((a,i)=>i===selected?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  }
  function rate(footer,id){
    const select=el('select','','rating');
    select.setAttribute('aria-label','Schedule next review');
    select.append(new Option('Rate recall…',''));
    grades.forEach((v,i)=>select.append(new Option(v+' · '+intervals[i]+'d',i)));
    const current=read('review-'+id);
    if(current)select.options[0].textContent=grades[current.split(':')[0]]+' · Rate again';
    const status=el('small');status.setAttribute('role','status');
    select.onchange=()=>{
      const i=select.value;
      if(!i)return;
      const next=day(+intervals[i]);
      status.textContent=save('review-'+id,i+':'+next)?'Due '+new Date(next*86400000).toLocaleDateString(undefined,{timeZone:'UTC'}):'Unable to save';
      select.options[0].textContent=grades[i]+' · Rate again';select.value='';
    };
    footer.append(select,status);
  }
  function show(key){
    const today=day(),goal=+read('goal')||5,date=read('examDate'),days=date?Date.parse(date)/86400000-today:null;
    const reviews=key==='student'?[]:bank.map(q=>({...q,review:read('review-'+q.id)?.split(':')}));
    const scheduled=reviews.filter(q=>q.review).sort((a,b)=>a.review[1]-b.review[1]);
    const due=scheduled.filter(q=>+q.review[1]<=today);
    const done=key==='home'?[...completed].filter(id=>+read('day-'+id)===today).length:0;
    const countdown=days===null?'Set your exam date':days<0?'Update your exam date':days===0?'Exam day':days+' days to your exam';
    const panel=el('section','','studyPanel');
    view.append(el('small',key==='home'?'STUDY PLAN':'MBBS COMPANION','context'),el('h1',key==='home'?'Welcome, '+studentName.split(' ')[0]:names[key]),panel);
    function card(to,title,detail){panel.append(row(to,title,detail))}
    if(key==='home'){
      const meter=el('progress');meter.max=goal;meter.value=done;meter.setAttribute('aria-label','Daily goal');
      panel.append(el('strong',done+' / '+goal+' completed today'),meter,el('small',completed.size+' of '+bank.length+' questions complete'));
      const recent=lastReading();
      if(recent){
        const a=row(recent.key,'Continue studying',recent.c.title+' · '+recent.group.type);
        a.onclick=()=>{resumeTarget=recent};panel.append(a);
      }else card('surgery','Start studying','General Surgery · Both papers');
      card('find','Search all questions','Titles, chapters and personal notes · ⌘ / Ctrl K');
      card('due',due.length+' reviews due',scheduled.length+' scheduled');
      card('exam','Exam practice',countdown);
      return;
    }
    if(key==='student'){
      panel.append(el('strong',studentName),el('small','General Surgery'));
      for(const [k,label,type,v] of [['goal','Daily question goal','number',goal],['examDate','Exam date','date',date]]){
        const l=el('label',label),input=el('input');input.type=type;input.value=v||'';
        if(k==='goal'){input.min=1;input.max=500;input.required=true}
        input.onchange=()=>{if(!input.reportValidity())return;if(!save(k,input.value))input.setCustomValidity('Storage unavailable')};
        l.append(input);panel.append(l);
      }
      panel.append(button('Toggle warm reading paper',()=>{if(save('warm',read('warm')==='1'?0:1))document.body.classList.toggle('warm')}),button('Manage account & sign out',()=>location.reload()));
      studyCloud(panel,bank);
      return;
    }
    if(key==='due'){
      panel.append(el('strong',due.length+' due now'),el('p','Rate your recall below any answer to schedule or repeat a review.'));
      for(const q of scheduled){
        const left=q.review[1]-today;
        card(q.key,q.title,(left<=0?'Due now':'In '+left+' days')+' · '+grades[q.review[0]]+' · '+q.detail);
      }
      return;
    }
    const state=filters[key]??={query:'',type:'',paper:'',list:''};
    const input=el('input');input.type='search';input.placeholder='Search questions, chapters, notes';input.setAttribute('aria-label',input.placeholder);input.value=state.query;
    const choices=el('div','','studyChoices'),results=el('div','','grid'),status=el('small');
    status.setAttribute('role','status');
    function choose(k,values){
      const s=el('select');s.setAttribute('aria-label',values[0]);
      values.forEach((v,i)=>s.append(new Option(v,i?v:'')));s.value=state[k];
      s.onchange=()=>{state[k]=s.value;refresh()};choices.append(s);
    }
    choose('paper',['Both papers','Paper I','Paper II']);choose('type',['All types','LAQ','SAQ','VSAQ']);
    choose('list',['All items','Marked','Incomplete','Completed','Difficult','Notes',...(key==='exam'?['Last day']:['Drawings'])]);
    const index=reviews.map(q=>{
      const notes=(annotations(q.id)||[]).map(n=>[n.quote,n.body].filter(Boolean).join(' — ')).join(' · ');
      const drawing=key!=='exam'&&!!read('page-ink-v1-'+q.id);
      const tags=[completed.has(q.id)?'Completed':'Incomplete'];
      if(marked.has(q.id))tags.push('Marked');
      if(q.review)tags.push(grades[q.review[0]]);
      if(notes)tags.push('Notes');if(drawing)tags.push('Drawings');
      if(key==='exam'&&(marked.has(q.id)||tags.includes('Difficult')||Number(q.review?.[1])<=today))tags.push('Last day');
      return {...q,tags,notes,text:[q.title,q.detail,notes].join(' ').toLowerCase()};
    }).filter(q=>key!=='notebook'||q.notes||q.tags.includes('Marked')||q.tags.includes('Drawings'));
    let matches,frame;
    function refresh(){
      const parts=state.query.trim().toLowerCase().split(/\s+/);
      matches=index.filter(q=>(!state.type||state.type===q.type)&&(!state.paper||state.paper===paperName(q.paper))&&(!state.list||q.tags.includes(state.list))&&parts.every(p=>q.text.includes(p)));
      status.textContent=matches.length+' questions';
      results.replaceChildren();
      function more(offset){
        for(const q of matches.slice(offset,offset+30))results.append(row(q.key,q.title,[q.detail,...q.tags,q.notes.slice(0,200)].filter(Boolean).join(' · ')));
        if(matches.length>offset+30)results.append(button('Show more',e=>{e.currentTarget.remove();more(offset+30)}));
      }
      more(0);
    }
    input.oninput=()=>{state.query=input.value;cancelAnimationFrame(frame);frame=requestAnimationFrame(refresh)};
    if(key==='exam'){
      const practice=el('div'),minutes=el('select');
      minutes.setAttribute('aria-label','Practice duration');
      for(const m of [2,5,10,15,20])minutes.append(new Option(m+' min',m));
      panel.append(el('strong',countdown),el('small','Choose Last day for marked, difficult or overdue questions.'),el('small',days>0?Math.ceil((bank.length-completed.size)/days)+' unfinished questions per day to finish':'Choose a question type and practise from memory.'),minutes,button('Start timed recall',()=>{
        refresh();stop();
        if(!matches.length){practice.replaceChildren(el('p','Change filters to start.'));return}
        const q=matches[Math.floor(Math.random()*matches.length)],clock=el('strong'),end=Date.now()+minutes.value*60000;
        const tick=()=>{const s=Math.ceil((end-Date.now())/1000);clock.textContent=s>0?Math.floor(s/60)+':'+String(s%60).padStart(2,'0'):'Time up';if(s<=0)stop()};
        const timer=setInterval(tick,1000);stop=()=>clearInterval(timer);tick();
        practice.replaceChildren(clock,el('h2',q.title),el('p','Write your answer on paper, then compare.'),link(q.key,'Reveal answer','studyBtn'));
      }),practice);
    }
    panel.append(input,choices,status);view.append(results);refresh();
    if(key==='find')requestAnimationFrame(()=>{if(input.isConnected)input.focus({preventScroll:true})});
  }
  return {names,nav,show,rate,record:(id,next)=>save('day-'+id,next?day():0)};
})();

// Three-way merge against the last successful sync on this browser.
// Stop on concurrent changes to the same schedule, never guess which wins.
function studyCloud(panel,bank){
  const api=globalThis.studyApi;
  if(!api){panel.append(el('small','Saved on this device · Cloud sync unavailable'));return}
  const info=el('small');info.setAttribute('role','status');
  const keys=bank.flatMap(q=>['complete-v1-','revision-v1-','review-'].map(k=>k+q.id));
  const snapshot=()=>{
    const data={};
    for(const k of keys){
      const value=localStorage.getItem(readerPrefix+k);
      if(value!==null)data[k]=value;
    }
    return data;
  };
  const sync=el('button','Sync progress now','studyBtn');
  sync.onclick=async()=>{
    sync.disabled=true;info.textContent='Checking both copies…';
    try{
      const base=JSON.parse(localStorage.getItem(readerPrefix+'sync-base')||'{}');
      const {version,data}=await api.call('progress');
      const local=snapshot(),merged={...data};
      for(const k of keys){
        if(base[k]===local[k])continue;
        if(data[k]!==base[k]&&local[k]!==data[k]){
          info.textContent='Two different review dates. Rate the question again after resolving the difference.';
          const q=bank.find(q=>'review-'+q.id===k);
          if(q){
            const choose=el('button','Use synced date for '+q.title,'studyBtn');
            choose.onclick=()=>{
              if(localStorage.getItem(readerPrefix+k)!==local[k])return;
              if(data[k])localStorage.setItem(readerPrefix+k,data[k]);else localStorage.removeItem(readerPrefix+k);
              choose.remove();sync.click();
            };
            info.replaceChildren('Different review dates. ',choose);
          }
          return;
        }
        if(local[k]===undefined)delete merged[k];else merged[k]=local[k];
      }
      if(JSON.stringify(merged)!==JSON.stringify(data))await api.call('save-progress',{version,data:merged});
      if(!panel.isConnected||document.documentElement.dataset.ended!==undefined)return;
      if(JSON.stringify(snapshot())!==JSON.stringify(local))throw Error();
      for(const k of keys){
        if(merged[k]===local[k])continue;
        if(merged[k]===undefined)localStorage.removeItem(readerPrefix+k);
        else localStorage.setItem(readerPrefix+k,merged[k]);
      }
      localStorage.setItem(readerPrefix+'sync-base',JSON.stringify(merged));
      loadProgress();info.textContent='Synced at '+new Date().toLocaleTimeString();
    }catch{loadProgress();info.textContent='Sync incomplete. Check storage and connection, then retry.'}
    finally{sync.disabled=false}
  };
  panel.append(el('small','Optional · Sync completion, marks and review dates with Cloudflare. Tap on each device. Notes and ink stay local.'),sync,info);
  if(api.founder){
    const b=el('button','Founder overview','studyBtn'),out=el('p');
    b.onclick=async()=>{
      try{
        const s=await api.call('overview');
        out.textContent=s.limited?'Counts hidden until five profiles sync.':s.profiles+' synced profiles · '+s.weekly+' updated in 7 days · '+s.finished+' total completions';
      }catch{out.textContent='Unavailable. A recent multi-factor login is required.'}
    };
    panel.append(b,out);
  }
}
