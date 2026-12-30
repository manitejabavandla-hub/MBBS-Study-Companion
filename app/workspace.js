// Loaded inside the verified reader only. Search indexes never leave the tab.
globalThis.study=(()=>{
  const names={home:'Home',find:'Search',due:'Revision',exam:'Exam practice',notebook:'Study history',student:'Your profile'};
  const tabs=[['home','Home','M3 10L12 3L21 10V21H15V14H9V21H3Z'],['subjects','Library','M4 4V20M9 4V20M14 4L20 20'],['due','Revision','M3 11A9 9 0 1 1 6 19M3 4V11H10M12 7V12L16 14'],['notebook','History','M6 3H20V21H6ZM3 8H9M3 16H9'],['student','Profile','M8 7A4 4 0 1 0 16 7A4 4 0 1 0 8 7M4 21A8 8 0 0 1 20 21']];
  let bank,bar,stop=()=>{};
  const filters={};
  const day=(n=0)=>{const d=new Date();d.setDate(d.getDate()+n);return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000};
  // Preserve the fourth legacy grade for existing schedules.
  const grades=['Hard','Medium','Easy','Mastered'];
  const intervals=[1,3,7];
  const shortDate=n=>new Date(n*86400000).toLocaleDateString('en-IN',{day:'numeric',month:'short',timeZone:'UTC'});
  function save(key,v){
    if(document.documentElement.dataset.ended!==undefined)return false;
    try{localStorage.setItem(readerPrefix+key,v);return true}catch{return false}
  }
  function button(label,fn){
    const b=el('button',label,'studyBtn');b.type='button';b.onclick=fn;return b;
  }
  function identityPanel(panel){
    const row=el('div','','studentIdentity'),face=el('div','','studentFace');
    const info=el('div'),tools=el('div','','studyChoices'),status=el('small');
    status.setAttribute('role','status');
    const file=el('input');file.type='file';file.accept='image/jpeg,image/png,image/webp';file.hidden=true;
    const change=button('Add photo',()=>file.click());
    const remove=button('Remove',()=>{
      if(save('avatar',''))paint();else status.textContent='Could not remove photo.';
    });
    function paint(){
      const src=read('avatar');
      face.textContent=studentName.trim().slice(0,1).toUpperCase();
      remove.hidden=!src;change.textContent=src?'Change photo':'Add photo';
      status.textContent='Photo stays on this device.';
      if(src?.startsWith('data:image/jpeg;base64,')){
        const img=el('img');img.alt='Your profile photo';img.src=src;face.replaceChildren(img);
      }
    }
    file.onchange=async()=>{
      const image=file.files[0];file.value='';if(!image)return;
      if(!['image/jpeg','image/png','image/webp'].includes(image.type)||image.size>8388608){
        status.textContent='Choose a JPEG, PNG or WebP up to 8 MB.';return;
      }
      change.disabled=remove.disabled=true;
      let bitmap;
      try{
        bitmap=await createImageBitmap(image);
        const canvas=el('canvas');canvas.width=canvas.height=192;
        const ctx=canvas.getContext('2d'),side=Math.min(bitmap.width,bitmap.height);
        ctx.fillStyle='#fff';ctx.fillRect(0,0,192,192);
        ctx.drawImage(bitmap,(bitmap.width-side)/2,(bitmap.height-side)/2,side,side,0,0,192,192);
        if(!row.isConnected||!save('avatar',canvas.toDataURL('image/jpeg',.85)))throw Error();
        paint();
      }catch{status.textContent='Could not save this photo. Try a smaller image.'}
      finally{bitmap?.close();change.disabled=remove.disabled=false}
    };
    tools.append(change,remove);info.append(el('strong',studentName),status,tools,file);
    row.append(face,info);panel.append(row);paint();
    if(globalThis.studyApi?.friends)friendPanel(panel);
  }
  function friendPanel(panel){
    const box=el('details'),list=el('div'),msg=el('small'),alias=el('input'),code=el('input');
    const field=(name,node)=>{const label=el('label',name);label.append(node);return label};
    alias.maxLength=30;code.maxLength=36;code.autocapitalize='none';msg.setAttribute('role','status');
    const controls=el('div','','studyChoices');
    const call=async(action,id)=>{
      if(box.dataset.busy)return;
      if(['join','invite'].includes(action)&&!alias.value.trim()){msg.textContent='Choose a nickname first.';return}
      box.dataset.busy='1';msg.textContent='Updating…';
      try{
        const api=globalThis.studyApi;
        if(action!=='list'){
          const result=await api.call('friends',{action,id,alias:alias.value.trim()});
          code.value=result.code||'';
          if(result.code){code.focus();code.select()}
        }
        const {items}=await api.call('friends',{action:'list'});
        list.replaceChildren();
        for(const item of items){
          const row=el('div','','studyChoices');
          row.append(el('strong',item.alias+' · '+({friend:'Friend',incoming:'Request',sent:'Pending'})[item.state]));
          if(item.state==='incoming')row.append(button('Accept',()=>call('accept',item.id)));
          row.append(button(item.state==='incoming'?'Decline':item.state==='sent'?'Cancel':'Remove',()=>call('remove',item.id)));
          list.append(row);
        }
        msg.textContent=action==='invite'?'Share this code privately. It expires in 24 hours.':items.length?'Only nicknames are shared.':'No connections yet.';
      }catch{msg.textContent='Could not update friends. Check the code and nickname or refresh.'}
      finally{delete box.dataset.busy}
    };
    controls.append(button('Create invite',()=>call('invite')),button('Send request',()=>call('join',code.value.trim())),button('Refresh',()=>call('list')));
    box.append(el('summary','Friends'),el('p','Share a one-use code or paste one from a friend. The person who created the code approves the request. Your notes and photos stay private.'),field('Your nickname',alias),field('Invitation code',code),controls,msg,list);
    box.ontoggle=()=>{if(box.open)call('list')};panel.append(box);
  }
  // A stationary displacement field in lens coordinates. The compositor moves
  // it with the pill, so scrolling and dragging need no page copies or readbacks.
  function installLens(){
    if(!globalThis.CSS?.supports('backdrop-filter','url("#studyLens")')||
       !globalThis.SVGDisplacementMapElement)return;
    const canvas=document.createElement('canvas');
    const w=canvas.width=192,h=canvas.height=112;
    const ctx=canvas.getContext('2d');
    if(!ctx)return;
    const pixels=ctx.createImageData(w,h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const u=(x+.5)/w*2-1,v=(y+.5)/h*2-1;
      const r=Math.min(1,Math.hypot(Math.max(0,Math.abs(u)*1.72-.72),v));
      const bend=26+88*Math.pow(r,3);
      const i=(y*w+x)*4;
      pixels.data[i]=128-u*bend;
      pixels.data[i+1]=128-v*bend*.78;
      pixels.data[i+3]=255;
    }
    ctx.putImageData(pixels,0,0);
    const svg=(tag,attrs)=>{
      const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
      for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);
      return node;
    };
    const root=svg('svg',{width:0,height:0,'aria-hidden':'true',focusable:'false'});
    root.style.position='absolute';
    const filter=svg('filter',{id:'studyLens',x:0,y:0,width:'100%',height:'100%','color-interpolation-filters':'sRGB'});
    filter.append(svg('feImage',{href:canvas.toDataURL(),preserveAspectRatio:'none',result:'curve'}),
      svg('feDisplacementMap',{in:'SourceGraphic',in2:'curve',scale:18,xChannelSelector:'R',yChannelSelector:'G'}));
    root.append(filter);
    document.body.append(root);
  }
  function enableSliding(dock){
    const links=Array.from(dock.children);
    let start=null,dragging=false,suppress=false;
    const motion=matchMedia('(prefers-reduced-motion: no-preference)');
    // One slot is one unit. Only the dock's two pseudo-elements use these values.
    let frame=0,last=0,x=0,velocity=0,pressure=0,speed=0,trail=0,goal=0;
    const selected=()=>Math.max(0,links.findIndex(a=>a.hasAttribute('aria-current')));
    function reset(){
      cancelAnimationFrame(frame);
      frame=last=velocity=pressure=speed=trail=0;
      for(const key of ['shift','wake','sx','sy','light-x','light-y'])dock.style.removeProperty('--'+key);
      dock.removeAttribute('data-liquid');
    }
    function tick(now){
      frame=0;
      if(!motion.matches){reset();return}
      const dt=Math.min(.033,(now-last)/1000);
      last=now;
      // Substep the damped springs for consistent response on slow and fast displays.
      const steps=Math.max(1,Math.ceil(dt*180)),h=dt/steps;
      for(let i=0;i<steps;i++){
        if(dragging){x=goal;velocity=0}
        else{
          velocity+=((goal-x)*720-41*velocity)*h;
          x+=velocity*h;
        }
        speed+=(((start ? .10 : 0)-pressure)*1050-49*speed)*h;
        pressure+=speed*h;
        trail+=(x-trail)*h*20;
        trail=x-Math.max(-.23,Math.min(.23,x-trail));
      }
      const lag=x-trail;
      const set=(key,v)=>dock.style.setProperty('--'+key,v);
      set('shift',100*(x-lag*.12)+'%');
      set('wake',100*trail+'%');
      set('sx',1+pressure+Math.abs(lag)*.42);
      set('sy',1+pressure-Math.abs(lag)*.09);
      if(start){
        set('light-x',Math.min(95,Math.max(5,100*((start.cx-start.left)/start.width-x)))+'%');
        set('light-y',Math.min(96,Math.max(4,100*(start.cy-start.top)/(start.bottom-start.top)))+'%');
      }
      if(Math.abs(goal-x)+Math.abs(lag)+Math.abs(velocity)/25+
         Math.abs((start?0.10:0)-pressure)+Math.abs(speed)/30>.0005)wake();
      else if(!start)reset();
    }
    function wake(){
      if(frame)return;
      if(!dock.hasAttribute('data-liquid')){
        x=trail=selected();
        dock.dataset.liquid='';
      }
      if(!last||performance.now()-last>40)last=performance.now();
      frame=requestAnimationFrame(tick);
    }
    motion.addEventListener?.('change',reset);
    for(const a of links)a.draggable=false;
    function finish(e){
      if(!start || (e.pointerId!=null && e.pointerId!==start.id))return;
      const commit=dragging && e.type==='pointerup' &&
        e.clientY>=start.top-40 && e.clientY<=start.bottom+40;
      const target=commit?links[Math.round(position(e.clientX))]:null;
      goal=target?links.indexOf(target):e.type==='pointerup'&&!dragging?start.tab:selected();
      suppress=dragging;
      start=null;
      dragging=false;
      dock.removeAttribute('data-sliding');
      dock.removeAttribute('data-pressing');
      if(motion.matches){
        // A quick tap can end before the first frame.
        if(e.type==='pointerup'&&pressure<.025)speed=7;
        wake();
      }else reset();
      for(const a of links)a.removeAttribute('data-hovered');
      if(target&&!target.hasAttribute('aria-current'))target.click();
    }
    function position(x){
      return Math.max(0,Math.min(links.length-1,(x-start.left)/start.width-.5));
    }
    dock.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
      suppress=false;
      const a=e.target.closest('a');
      if(!a)return;
      const {left,width,top,bottom}=links[0].getBoundingClientRect();
      start={tab:links.indexOf(a),id:e.pointerId,x:e.clientX,y:e.clientY,left,width,top,bottom};
      a.setPointerCapture(e.pointerId);
      if(motion.matches){
        dock.dataset.pressing='';
        start.cx=e.clientX;start.cy=e.clientY;
        goal=start.tab;
        wake();
      }
    });
    dock.addEventListener('pointermove',e=>{
      if(!start||e.pointerId!==start.id)return;
      if(!dragging){
        const dx=Math.abs(e.clientX-start.x),dy=Math.abs(e.clientY-start.y);
        if(dy>dx&&dy>7){finish(e);suppress=true;return}
        if(dx<7)return;
        dragging=true;

        dock.dataset.sliding='';
      }
      const x=position(e.clientX);
      if(motion.matches){
        goal=x;start.cx=e.clientX;start.cy=e.clientY;
        wake();
      }else dock.style.setProperty('--shift',x*100+'%');
      links.forEach((a,i)=>a.toggleAttribute('data-hovered',i===Math.round(x)));
    });
    for(const event of ['pointerup','pointercancel','lostpointercapture'])dock.addEventListener(event,finish);
    window.addEventListener('blur',finish);
    dock.addEventListener('click',e=>{
      if(suppress&&e.detail>0){e.preventDefault();e.stopPropagation();suppress=false}
    },true);
  }
  function nav(r){
    reconnectJobs.clear();
    stop();stop=()=>{};
    if(!bar){
      bank=catalog.chapters.flatMap(c=>c.groups.flatMap(g=>g.ids.map((id,i)=>({
        id,marks:Number(g.marks)||0,title:g.titles[i],type:g.type,paper:c.paper,key:readingKey(c,g)+'/'+g.anchors[i],
        detail:paperName(c.paper)+' · '+c.title+' · '+g.type+' '+(i+1)
      }))));
      bar=el('nav');bar.id='studentNav';bar.setAttribute('aria-label','Study navigation');
      for(const [key,label,d] of tabs){
        const a=link(key,''),ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');
        svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');p.setAttribute('d',d);
        svg.append(p);a.append(svg,label);bar.append(a);
      }
      enableSliding(bar);
      installLens();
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
    select.append(new Option('Plan revision…',''));
    intervals.forEach((n,i)=>select.append(new Option(grades[i]+' · '+n+(n===1?' day':' days'),i)));
    const status=el('small');status.setAttribute('role','status');
    const key='review-'+id;
    function schedule(){
      const saved=read(key);
      select.length=4;
      select.options[0].textContent='Plan revision…';
      status.textContent='';
      if(saved){
        const [grade,date]=saved.split(':');
        select.options[0].textContent=grades[grade]+' · Rate again';
        select.append(new Option('Stop revising','stop'));
        status.textContent=+date<=day()?'Revision due now':'Revise '+shortDate(+date);
      }
      select.value='';
    }
    schedule();
    select.onchange=()=>{
      const i=select.value;
      if(!i)return;
      try{
        if(i==='stop')localStorage.removeItem(readerPrefix+key);
        else if(!save(key,i+':'+day(intervals[i])))throw Error();
        schedule();
      }catch{status.textContent='Unable to save'}
    };
    const pin=button('',()=>{
      const k='bookmark-'+id;
      try{
        if(read(k)==='1')localStorage.removeItem(readerPrefix+k);
        else localStorage.setItem(readerPrefix+k,'1');
        update();
      }catch{status.textContent='Bookmark could not be saved'}
    });
    function update(){
      const set=read('bookmark-'+id)==='1';
      pin.setAttribute('aria-pressed',String(set));pin.textContent=set?'★ Bookmarked':'☆ Bookmark';
    }
    update();footer.append(pin,select,status);
  }
  function personalTopics(panel,key,today,items){
    const status=el('small');status.setAttribute('role','status');
    const persist=next=>{
      if(!save('personal-topics',JSON.stringify(next))){status.textContent='Cannot save. Check browser storage.';return}
      view.replaceChildren();show(key);
    };
    if(key==='home'){
      const form=el('form','','studyPanel'),name=el('input'),subject=el('select');
      name.placeholder='Topic you studied';name.required=true;name.maxLength=120;
      name.setAttribute('aria-label',name.placeholder);
      subject.setAttribute('aria-label','Subject');
      for(const s of subjectNames)subject.append(new Option(s,s));
      const add=el('button','Log study topic','studyBtn');add.type='submit';
      form.append(el('strong','What did you study?'),subject,name,add,el('small','Saved on this device. Choose a revision date in History.'));
      form.onsubmit=e=>{
        e.preventDefault();
        if(name.value.trim())persist([{id:crypto.randomUUID(),title:name.value.trim(),subject:subject.value,day:today},...items]);
      };
      view.append(form);form.append(status);return;
    }
    panel.append(status);
    const list=key==='due'?items.filter(i=>i.next).sort((a,b)=>a.next-b.next):items;
    panel.append(el('strong',key==='due'?list.filter(i=>i.next<=today).length+' due now':items.length+' study sessions'),
      el('small',key==='due'?'Recall the answer from memory, then choose when to review it again.':'Log a topic on Home. Revision is optional.'));
    if(!list.length)panel.append(link(key==='due'&&items.length?'notebook':'home',key==='due'&&items.length?'Choose a topic in History ›':'Log a topic ›','revisionLink'));
    let offset=0;
    function more(){
      for(const item of list.slice(offset,offset+25)){
        const row=el('section','','studyPanel'),select=el('select');
        select.setAttribute('aria-label','Revision for '+item.title);
        select.append(new Option('Plan revision…',''));
        intervals.forEach((n,i)=>select.append(new Option(grades[i]+' · '+n+(n===1?' day':' days'),String(n))));
        if(item.next)select.append(new Option('Stop revising','0'));
        select.onchange=()=>{if(select.value)persist(items.map(t=>t.id===item.id?{...t,next:+select.value?today+Number(select.value):null}:t))};
        row.append(el('small',item.subject+' · '+shortDate(item.day)),el('strong',item.title));
        if(item.next)row.append(el('small',item.next<=today?'Due now':'Revise '+shortDate(item.next)));
        row.append(select,button('Remove',()=>{if(confirm('Remove this topic and its revision date?'))persist(items.filter(t=>t.id!==item.id))}));
        panel.append(row);
      }
      offset+=25;
      if(offset<list.length)panel.append(button('Show more',e=>{e.currentTarget.remove();more()}));
    }
    more();
  }
  function show(key){
    const items=JSON.parse(read('personal-topics')||'[]');
    if(catalog.planner&&['find','exam'].includes(key))key='notebook';
    const today=day(),date=read('examDate'),days=date?Date.parse(date)/86400000-today:null;
    const reviews=['student','home'].includes(key)?[]:bank.map(q=>({...q,review:read('review-'+q.id)?.split(':')}));
    const scheduled=reviews.filter(q=>q.review).sort((a,b)=>a.review[1]-b.review[1]);
    const due=scheduled.filter(q=>+q.review[1]<=today);
    const countdown=days===null?'Set your exam date':days<0?'Update your exam date':days===0?'Exam day':days+' days to your exam';
    const panel=el('section','','studyPanel');
    view.append(el('small',key==='home'?'STUDY PROGRESS':'MBBS COMPANION','context'),el('h1',key==='home'?'Your week':names[key]),panel);
    if((key==='home'||key==='student')&&!navigator.standalone&&!matchMedia('(display-mode: standalone)').matches){
      const guide=el('details','','installGuide');
      guide.append(el('summary','Add to Home Screen'),
        el('strong','iPhone or iPad · Safari'),
        el('p','Open this page in Safari. Tap Share (the square with an up arrow), then Add to Home Screen. Scroll down if needed. Turn on Open as Web App if shown, then tap Add.'),
        el('strong','Android · Chrome'),
        el('p','Open this page in Chrome. Tap ⋮, then Add to Home screen. Choose Install if offered, or Create shortcut, and confirm.'),
        el('small','Open the MBBS icon to study. You may need to sign in once there. Reading still requires internet. Your existing local notes stay in this browser.'));
      panel.append(guide);
    }
    if((catalog.personalCopy||catalog.studentEdition)&&items.length&&['due','notebook'].includes(key)){
      const topics=el('details');
      topics.append(el('summary','Personal study topics · '+items.length));
      panel.append(topics);personalTopics(topics,key,today,items);
    }
    if(catalog.planner&&['due','notebook'].includes(key))return personalTopics(panel,key,today,items);
    function card(to,title,detail){panel.append(row(to,title,detail))}
    if(key==='home'){
      if(!catalog.planner)panel.append(link('exam','Exam plan & timed recall ›','revisionLink'),el('small',countdown));
      let offset=0;
      const summary=el('strong'),meter=el('progress'),range=el('strong'),chart=el('div','','activityWeek');
      meter.setAttribute('aria-label','All questions completed');
      const controls=el('div','','weekControls'),total=el('small');
      total.setAttribute('aria-live','polite');
      const prev=button('‹',()=>{offset--;render()}),next=button('›',()=>{offset++;render()});
      prev.setAttribute('aria-label','Previous week');next.setAttribute('aria-label','Next week');
      controls.append(prev,range,next);
      panel.append(controls,chart,total,summary,meter,link('notebook','View study history ›','revisionLink'));
      function render(){
        const first=today-(today+3)%7+offset*7;
        next.disabled=offset===0;
        range.textContent=shortDate(first)+' – '+shortDate(first+6)+' · '+new Date((first+6)*86400000).getUTCFullYear();
        const week=Array(7).fill(0);
        for(const item of items)if(item.day>=first&&item.day<first+7)week[item.day-first]++;
        for(const id of completed){
          const n=Number(read('day-'+id));
          if(n>0&&n>=first&&n<first+7)week[n-first]++;
        }
        const peak=Math.max(1,...week);
        chart.replaceChildren();
        week.forEach((n,i)=>{
          const cell=el('div'),bar=el('progress');
          const label=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][i];
          bar.max=peak;bar.value=n;bar.setAttribute('aria-label',label+' · '+n+' completed');
          if(first+i===today)cell.className='currentDay';
          cell.append(el('strong',String(n)),bar,el('small',label));chart.append(cell);
        });
        total.textContent=week.reduce((a,b)=>a+b,0)+' completed this week';
        summary.textContent=completed.size+' of '+bank.length+' questions completed overall';
        meter.max=bank.length||1;meter.value=completed.size;
      }
      if((catalog.personalCopy||catalog.studentEdition)){
        const papers=[1,2].map(n=>link('surgery/'+n,paperName(n)+' · '+bank.filter(q=>q.paper===n).length+' questions ›','revisionLink'));
        if(hasOph())papers.push(link('oph/1','Ophthalmology · '+bank.filter(q=>q.paper==='oph').length+' questions ›','revisionLink'));
        if(hasEnt())papers.push(link('ent/1','ENT · '+bank.filter(q=>q.paper==='ent').length+' questions ›','revisionLink'));
        panel.prepend(link('surgery','General Surgery ›','revisionLink'),...papers,el('small','Student notes · Medical review pending'));
      }
      if(catalog.planner||(catalog.personalCopy||catalog.studentEdition)){
        if(catalog.planner){meter.remove();summary.remove()}
        personalTopics(panel,key,today,items);
      }
      render();
      if(!catalog.planner&&read('journal-opt')==='1')studyCloud(panel,bank,true,render);
      return;
    }
    if(key==='student'){
      identityPanel(panel);
      const credit=el("div","Developed by Maniteja Bavandla","developerCredit");
      const instagram=el("a","@manitejaa.b");
      instagram.href="https://www.instagram.com/manitejaa.b/";
      instagram.target="_blank";instagram.rel="noopener noreferrer";
      instagram.setAttribute("aria-label","@manitejaa.b on Instagram (opens in a new tab)");
      credit.append(" · ",instagram);panel.append(credit);
      for(const [k,label,type,v] of [['examDate','Exam date','date',date]]){
        const l=el('label',label),input=el('input');input.type=type;input.value=v||'';
        input.onchange=()=>{if(!input.reportValidity())return;if(!save(k,input.value))input.setCustomValidity('Storage unavailable')};
        l.append(input);panel.append(l);
      }
      panel.append(button('Toggle warm reading paper',()=>{if(save('warm',read('warm')==='1'?0:1))document.body.classList.toggle('warm')}),button('Manage account & sign out',()=>globalThis.manageAccount()));
      if(globalThis.studyApi?.locked){
        panel.append(el('h2','Founder dashboard · Locked'),el('small',typeof globalThis.founderSetup==='function'?'Protect your dashboard with a private authenticator. Google may ask you to confirm your account.':'Sign in again with your enrolled authenticator. Open this dashboard within five minutes of signing in.'));
        if(typeof globalThis.founderSetup==='function'){
          const dialog=el('dialog','','setupDialog');
          dialog.setAttribute('aria-label','Authenticator setup');
          const close=button('Close',()=>dialog.close());
          function startSetup(){
            const setup=el('section','','setupSteps');
            setup.setAttribute('aria-live','polite');
            setup.textContent='Contacting Firebase…';
            dialog.replaceChildren(el('h2','Authenticator setup'),setup,close);
            if(!dialog.open)dialog.showModal();
            const timer=setTimeout(()=>{
              if(setup.isConnected)setup.replaceWith(el('p','Firebase took too long. Close this window and retry.'));
            },90000);
            globalThis.founderSetup(setup).catch(err=>{
              if(!setup.isConnected||!dialog.open)return;
              if(['auth/popup-blocked','auth/popup-closed-by-user','auth/cancelled-popup-request'].includes(err?.code)){
                setup.replaceChildren(el('p',err.code==='auth/popup-blocked'?'Google verification was blocked. Allow pop-ups for this site and retry.':'Google verification did not finish. Choose the same Google account in the new window.'),
                  button('Retry Google verification',startSetup));
                return;
              }
              const messages={
                'auth/requires-recent-login':'Sign out and sign back in with Google, then retry immediately.',
                'auth/operation-not-allowed':'Firebase has not enabled this sign-in method. Check TOTP in the project settings.',
                'auth/unsupported-first-factor':'Sign in using Google before setting up your authenticator.',
                'auth/network-request-failed':'Connection failed. Reconnect and retry.',
                'auth/too-many-requests':'Too many attempts. Wait before trying again.',
                'auth/user-mismatch':'Choose the Google account you used to sign in.'
              };
              const tag=/^auth\/[a-z-]{1,60}$/.test(err?.code)?err.code:'setup';
              setup.textContent=(messages[tag]||'Firebase could not start setup. Check that authenticator enrollment is enabled.')+' ['+tag+']';
            }).finally(()=>clearTimeout(timer));
          }
          const enroll=button('Set up authenticator',startSetup);
          dialog.onclose=()=>dialog.replaceChildren();
          panel.append(enroll,dialog);
        }else panel.append(button('Open account controls',()=>globalThis.manageAccount()));
      }
      if(globalThis.studyApi?.founder)founderDashboard(panel,globalThis.studyApi,bank);
      panel.append(el('h2','Cloud & privacy'));
      if(globalThis.studyApi?.insights){
        const privacy=el('details'),label=el('label'),choice=el('input'),status=el('small');
        choice.type='checkbox';
        choice.checked=read('share-reading')==='1';
        status.setAttribute('role','status');
        choice.onchange=()=>{
          const saved=save('share-reading',choice.checked?'1':'0');
          choice.checked=read('share-reading')==='1';
          status.textContent=saved?'':'Could not save this preference.';
        };
        label.append(choice,' Share reading statistics');
        privacy.append(el('summary','Privacy settings'),label,status,
          el('small','Optional on this browser. Shares your account ID, sampled reading minute, chapter and screen size group for 30-day aggregate reports. Excludes annotations. Turning off stops future samples.'));
        panel.append(privacy);
      }
      if(globalThis.dualReading)panel.append(el('small','Two browsers can read together for 30 minutes. The browser that started reading first then signs out. Sync before switching.'));
      if(globalThis.releaseBrowser){
        const status=el('small');
        panel.append(button('Release this browser slot',async()=>{
          try{await releaseBrowser()}catch{status.textContent='Could not release. Check connection and retry.'}
        }),status);
      }
      if(catalog.planner)panel.append(el('small','Study topics and revision dates stay on this device. Avoid shared browsers.'));
      else studyCloud(panel,bank);
      return;
    }
    if(key==='due'){
      panel.append(el('strong',due.length+' due today or overdue'),
        el('small','Choose a difficulty below any answer. Hard returns tomorrow, Medium in 3 days and Easy in 7 days. Mark complete only updates progress.'),
        el('small','Open a question, try writing the answer from memory, then rate it again or choose Stop revising.'));
      if(due.length)panel.append(link(due[0].key,'Start with the first due question ›','revisionLink'));
      else if(scheduled.length)panel.append(el('strong','Next review · '+shortDate(+scheduled[0].review[1])));
      if(!scheduled.length)panel.append(link('subjects','Choose a question in Library ›','revisionLink'));
      const legacy=reviews.filter(q=>marked.has(q.id)&&!q.review);
      for(const [title,items] of [['Due now',due],['Upcoming',scheduled.slice(due.length)],['Previously marked · choose a difficulty',legacy]]){
        if(!items.length)continue;
        panel.append(el('h2',title));
        for(const q of items){
          const left=Number(q.review?.[1])-today;
          const when=!q.review?'':left<0?(-left)+' day'+(left===-1?'':'s')+' overdue':left===0?'Today':left===1?'Tomorrow':shortDate(+q.review?.[1]);
          card(q.key,q.title,(q.review?grades[q.review[0]]+' · '+when+' · ':'')+q.detail);
        }
      }
      return;
    }
    const state=filters[key]??={query:'',type:'',paper:'',list:key==='notebook'?'Completed':''};
    const input=el('input');input.type='search';input.placeholder='Search questions, chapters, notes';input.setAttribute('aria-label',input.placeholder);input.value=state.query;
    const choices=el('div','','studyChoices'),results=el('div','','grid'),status=el('small');
    status.setAttribute('role','status');
    function choose(k,values){
      const s=el('select');s.setAttribute('aria-label',values[0]);
      values.forEach((v,i)=>s.append(new Option(v,i?v:'')));s.value=state[k];
      s.onchange=()=>{state[k]=s.value;refresh()};choices.append(s);
    }
    choose('paper',extraPapers().length?['All papers','Paper I','Paper II',...extraPapers().map(paperName)]:['Both papers','Paper I','Paper II']);choose('type',['All types','LAQ','SAQ','VSAQ']);
    choose('list',['All questions','Bookmarked','Marked','Incomplete','Completed','Hard','Medium','Easy','Notes',...(key==='exam'?['Last day']:['Drawings'])]);
    const index=reviews.map(q=>{
      const notes=(annotations(q.id)||[]).map(n=>[n.quote,n.body].filter(Boolean).join(' — ')).join(' · ');
      const drawing=key!=='exam'&&!!read('page-ink-v1-'+q.id);
      const tags=[completed.has(q.id)?'Completed':'Incomplete'];
      if(marked.has(q.id))tags.push('Marked');
      if(read('bookmark-'+q.id)==='1')tags.push('Bookmarked');
      if(q.review)tags.push(grades[q.review[0]]);
      if(notes)tags.push('Notes');if(drawing)tags.push('Drawings');
      if(key==='exam'&&(marked.has(q.id)||tags.includes('Hard')||Number(q.review?.[1])<=today))tags.push('Last day');
      return {...q,tags,notes,text:[q.title,q.detail,notes].join(' ').toLowerCase()};
    });
    if(key==='notebook'){
      const shortcuts=el('div','','historyShortcuts');
      for(const type of ['Completed','Bookmarked','Notes','Drawings']){
        const shortcut=button(type,()=>{
          state.list=type;
          choices.lastElementChild.value=type;
          refresh();
        });
        shortcut.dataset.filter=type;shortcuts.append(shortcut);
      }
      panel.append(shortcuts);
    }
    let matches,frame;
    const plan=el('section','','examPlan'),windowDays=el('select');
    if(key==='exam'){
      if(catalog.pyqs?.[0]?.key==='pages/pyq-General-Surgery.json')surgeryPriorities(panel);
      windowDays.setAttribute('aria-label','Study window');
      for(const n of [30,15,7,1])windowDays.append(new Option(n===1?'Last night':n+' days',n));
      windowDays.value=read('plan-window')||'7';
      windowDays.onchange=()=>{save('plan-window',windowDays.value);refresh()};
      panel.append(el('h2','Your study plan'),windowDays,plan,link('student','Edit exam date in Profile ›','revisionLink'));
    }
    function schedule(){
      const nights=Math.min(+windowDays.value,days>=0&&days!==null?Math.max(1,days):Infinity);
      const final=nights===1;
      const queue=matches.filter(q=>final||!completed.has(q.id));
      // Personal revision flags only. No inferred university priorities.
      queue.sort((a,b)=>Number(b.tags.includes('Last day'))-Number(a.tags.includes('Last day'))||b.marks-a.marks);
      plan.replaceChildren();
      if(!queue.length){plan.append(el('small',matches.length?'Finished this selection. Use Last night to revisit it.':'No matching questions.'));return}
      const batches=examBatches(queue,nights);
      const batch=batches[0],count=batch.length;
      plan.append(el('strong','Today · '+count+' questions · '+batch.reduce((sum,q)=>sum+q.marks,0)+' marks'),
        el('small',queue.length+' questions over '+nights+(final?' day, including completed questions.':' days, excluding completed questions.')+' Marked, hard and due questions come first, then higher marks. Filters below apply.'));
      const list=el('details');
      list.append(el('summary','Today’s questions'));
      let cursor=0;
      function more(){
        const end=Math.min(cursor+20,batch.length);
        for(;cursor<end;cursor++){
          const q=batch[cursor];
          list.append(row(q.key,q.title,q.detail+' · '+q.marks+' marks'));
        }
        if(cursor<batch.length)list.append(button('More planned questions',e=>{e.currentTarget.remove();more()}));
      }
      more();plan.append(list);
      if(batches.length>1){
        const later=el('details');
        later.append(el('summary','Next study days · recalculated as you finish'));
        batches.slice(1).forEach((items,i)=>{
          const section=el('details');
          section.append(el('summary',shortDate(today+i+1)+' · '+items.length+' questions · '+items.reduce((sum,q)=>sum+q.marks,0)+' marks'));
          section.ontoggle=()=>{
            if(!section.open||section.childElementCount>1)return;
            for(const q of items)section.append(row(q.key,q.title,q.detail+' · '+q.marks+' marks'));
          };
          later.append(section);
        });
        plan.append(later);
      }
    }
    function refresh(){
      const parts=state.query.trim().toLowerCase().split(/\s+/);
      matches=index.filter(q=>(!state.type||state.type===q.type)&&(!state.paper||state.paper===paperName(q.paper))&&(!state.list||q.tags.includes(state.list))&&parts.every(p=>q.text.includes(p)));
      for(const item of panel.querySelectorAll('.historyShortcuts button'))
        item.setAttribute('aria-pressed',String(item.dataset.filter===state.list));
      status.textContent=matches.length===1?'1 question':matches.length+' questions';
      if(key==='exam')schedule();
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
      panel.append(el('strong',countdown),el('small','Choose Last day for marked, difficult or overdue questions.'),el('small','Timed recall uses all matching questions.'),minutes,button('Start timed recall',()=>{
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
// A failed automatic sync gets one retry on reconnect while its menu is still open.
const reconnectJobs=new Map();
function retryOnline(kind,panel,action){
  reconnectJobs.set(kind,()=>{
    if(panel.isConnected&&!active&&!document.hidden&&read('journal-opt')==='1'&&
       document.documentElement.dataset.ended===undefined)action();
  });
}
addEventListener('online',()=>{
  const jobs=[...reconnectJobs.values()];
  reconnectJobs.clear();
  for(const run of jobs)run();
});
function studyCloud(panel,bank,auto=false,refresh=()=>{}){
  const api=globalThis.studyApi;
  if(!api){panel.append(el('small','Saved on this device · Cloud sync unavailable'));return}
  const info=el('small');info.setAttribute('role','status');
  const keys=bank.flatMap(q=>['complete-v1-','revision-v1-','review-','bookmark-','day-'].map(k=>k+q.id));
  const snapshot=()=>{
    const data={};
    for(const k of keys){
      const value=localStorage.getItem(readerPrefix+k);
      if(k.startsWith('day-')&&(!/^[1-9]\d{4}$/.test(value)||!data['complete-v1-'+k.slice(4)]))continue;
      if(value!==null)data[k]=value;
    }
    return data;
  };
  const sync=el('button','Sync progress now','studyBtn');
  sync.onclick=async()=>{
    const automatic=auto||read('journal-opt')==='1';
    const valid=()=>panel.isConnected&&!active&&document.documentElement.dataset.ended===undefined&&(!automatic||read('journal-opt')==='1');
    if(!valid())return;
    reconnectJobs.delete('progress');
    sync.disabled=true;info.textContent='Checking both copies…';
    try{
      const base=JSON.parse(localStorage.getItem(readerPrefix+'sync-base')||'{}');
      const {version,data}=await api.call('progress');
      if(!valid()){info.textContent='Sync stopped.';return}
      const local=snapshot(),merged={...data};
      for(const k of keys){
        if(k.startsWith('day-')){
          // Only keep dates for completed questions. Concurrent first completions use the earliest date.
          if(!merged['complete-v1-'+k.slice(4)])delete merged[k];
          else if(local[k]!==base[k]&&local[k])merged[k]=data[k]&&data[k]!==base[k]?String(Math.min(+local[k],+data[k])):local[k];
          continue;
        }
        if(base[k]===local[k])continue;
        if(data[k]!==base[k]&&local[k]!==data[k]){
          info.textContent='Two different review dates. Rate the question again after resolving the difference.';
          const q=bank.find(q=>'review-'+q.id===k);
          if(q){
            const choose=el('button','Use synced date for '+q.title,'studyBtn');
            choose.onclick=()=>{
              if(!valid()||localStorage.getItem(readerPrefix+k)!==local[k])return;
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
      if(!valid()){info.textContent='Sync stopped.';return}
      if(JSON.stringify(snapshot())!==JSON.stringify(local))throw Error();
      for(const k of keys){
        if(merged[k]===local[k]&&!k.startsWith('day-'))continue;
        if(merged[k]===undefined)localStorage.removeItem(readerPrefix+k);
        else localStorage.setItem(readerPrefix+k,merged[k]);
      }
      localStorage.setItem(readerPrefix+'sync-base',JSON.stringify(merged));
      loadProgress();refresh();info.textContent='Synced at '+new Date().toLocaleTimeString();
    }catch{
      if(!valid())return;
      loadProgress();info.textContent='Sync incomplete. Check storage and connection, then retry.';
      sync.hidden=false;sync.textContent='Retry progress sync';
      if(automatic&&!navigator.onLine)retryOnline('progress',panel,()=>sync.click());
    }
    finally{sync.disabled=false}
  };
  panel.append(el('small','Optional · Sync completion dates, bookmarks, marks and review dates with Cloudflare. Tap on each device for manual progress sync.'),sync,info);
  if(auto){
    sync.previousElementSibling.remove();
    sync.hidden=true;
    sync.click();
  }else{
    const opt=el('button','','studyBtn');
    const update=()=>{opt.textContent=read('journal-opt')==='1'?'Pause automatic sync':'Enable automatic sync'};
    update();
    opt.onclick=()=>{
      const enable=read('journal-opt')!=='1';
      try{localStorage.setItem(readerPrefix+'journal-opt',enable?'1':'0')}catch{info.textContent='Storage unavailable';return}
      update();
      if(enable){sync.click();syncJournal(panel,bank,api)}
      else info.textContent='Paused. Existing cloud copies retained.';
    };
    panel.append(el('small','Automatic sync on Home and Profile includes notes, highlighted passages, handwriting and your last position on Cloudflare. No patient information. Pause on each device to stop future uploads.'),opt);
  }
  if(read('journal-opt')==='1'){
    if(!auto)sync.click();
    syncJournal(panel,bank,api);
  }

}

// Sync only at a safe menu boundary. Never repaint an active editor or upload
// an account's notebook without separate permission on this installation.
let syncingJournal=false;
async function syncJournal(panel,bank,api){
  if(syncingJournal)return;
  reconnectJobs.delete('journal');
  syncingJournal=true;
  const info=el('small','Checking notebook…');info.setAttribute('role','status');panel.append(info);
  const keys=new Set(['reading',...bank.flatMap(q=>['ink-v1-'+q.id,'page-ink-v1-'+q.id])]);
  function snapshot(){
    const data={};
    for(const k of keys){
      const v=localStorage.getItem(readerPrefix+k);
      if(v!==null)data[k]=v;
    }
    return data;
  }
  const allowed=()=>panel.isConnected&&!active&&read('journal-opt')==='1'&&document.documentElement.dataset.ended===undefined;
  async function hashes(data){
    const result={};
    await Promise.all(Object.entries(data).map(async([k,v])=>{
      const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v));
      result[k]=btoa(String.fromCharCode(...new Uint8Array(bytes)));
    }));
    return result;
  }
  try{
    const base=JSON.parse(localStorage.getItem(readerPrefix+'journal-base')||'{}');
    const {version,data}=await api.call('journal');
    if(!allowed())return;
    if(Object.keys(data).some(k=>!keys.has(k)))throw Error();
    const local=snapshot(),merged={...data},a=await hashes(local),b=await hashes(data);
    function unchanged(){return allowed()&&JSON.stringify(snapshot())===JSON.stringify(local)}
    for(const k of keys){
      if(a[k]===base[k])continue;
      if(b[k]!==base[k]&&a[k]!==b[k]){
        const q=bank.find(q=>k==='ink-v1-'+q.id||k==='page-ink-v1-'+q.id);
        info.textContent='Two edits · '+(q?.title||'Reading position')+'. Choose which copy to keep. ';
        for(const remote of [false,true]){
          const btn=el('button',remote?'Keep cloud copy':'Keep this device','studyBtn');
          btn.onclick=()=>{
            if(!unchanged()){info.textContent='Data changed. Reopen Profile.';return}
            // Record only the chosen merge base. A changed server version will conflict again.
            base[k]=remote?a[k]:b[k];
            localStorage.setItem(readerPrefix+'journal-base',JSON.stringify(base));
            info.remove();syncJournal(panel,bank,api);
          };
          info.append(btn);
        }
        return;
      }
      if(local[k]===undefined)delete merged[k];else merged[k]=local[k];
    }
    const payload={version,data:merged};
    if(new TextEncoder().encode(JSON.stringify(payload)).length>1600000){
      info.textContent='Notebook exceeds the 1.6 MB pilot limit. Local work retained.';return;
    }
    const next=await hashes(merged);
    if(!unchanged())throw Error();
    if(JSON.stringify(merged)!==JSON.stringify(data))await api.call('save-journal',payload);
    if(!unchanged())throw Error();
    for(const k of keys){
      if(merged[k]===local[k])continue;
      if(merged[k]===undefined)localStorage.removeItem(readerPrefix+k);
      else localStorage.setItem(readerPrefix+k,merged[k]);
    }
    localStorage.setItem(readerPrefix+'journal-base',JSON.stringify(next));
    info.textContent='Notebook synced · '+new Date().toLocaleTimeString();
  }catch{
    if(!allowed())return;
    const retry=el('button','Retry notebook sync','studyBtn');
    retry.onclick=()=>{if(allowed()&&!syncingJournal){info.remove();syncJournal(panel,bank,api)}};
    if(!navigator.onLine)retryOnline('journal',panel,()=>retry.click());
    info.replaceChildren('Notebook sync incomplete. Check storage and connection. ',retry);
  }
  finally{syncingJournal=false}
}

function founderDashboard(panel,api,bank){
  const open=el('button','Founder dashboard','studyBtn'),out=el('section','','founder');
  open.setAttribute('aria-expanded','false');
  out.hidden=true;out.setAttribute('aria-live','polite');
  panel.append(open,out);
  let timer,sequence=0;
  const lifecycle=new MutationObserver(()=>{if(!panel.isConnected)close()});
  function close(){
    lifecycle.disconnect();sequence++;clearTimeout(timer);out.replaceChildren();out.hidden=true;
    open.textContent='Founder dashboard';open.setAttribute('aria-expanded','false');
    document.removeEventListener('visibilitychange',close);
    window.removeEventListener('pagehide',close);
    window.removeEventListener('blur',close);
  }
  function group(title,items){
    const grid=el('div','','founderGrid');
    for(const [label,value] of items){
      const card=el('div');
      card.append(el('small',label),el('strong',value==null?'—':value.toLocaleString('en-IN')));
      grid.append(card);
    }
    out.append(el('h3',title),grid);
  }
  async function refresh(){
    if(document.hidden||!panel.isConnected)return;
    lifecycle.observe(view,{childList:true});
    const token=++sequence;
    clearTimeout(timer);timer=setTimeout(close,60000);
    out.hidden=false;out.textContent='Loading totals…';
    open.textContent='Close dashboard';open.setAttribute('aria-expanded','true');
    document.addEventListener('visibilitychange',close);
    window.addEventListener('pagehide',close);
    window.addEventListener('blur',close);
    try{
      const s=await api.call('overview');
      if(token!==sequence||!out.isConnected||document.hidden)return;
      const again=el('button','Refresh','studyBtn');again.onclick=refresh;
      out.replaceChildren(el('h2','Founder dashboard'),el('small','Updated '+new Date().toLocaleTimeString()+' · Hides after 1 minute'),again);
      const resources=el('details');
      resources.append(el('summary','Service health & accounts'));
      for(const [name,url] of [
        ['Registered users · Firebase','https://console.firebase.google.com/project/mbbs-study-companion/authentication/users'],
        ['Worker errors & requests · Cloudflare','https://dash.cloudflare.com/?to=/:account/workers-and-pages'],
        ['Database usage · Cloudflare','https://dash.cloudflare.com/?to=/:account/workers/d1']
      ]){
        const a=el('a',name);a.href=url;a.target='_blank';a.rel='noopener noreferrer';
        const row=el('p');row.append(a);resources.append(row);
      }
      out.append(resources);
      if(s.limited){out.append(el('p','Counts hidden until five accounts link browsers or sync.'));return}
      group('Reader access',[['Online now',s.active],['Linked accounts',s.linked]]);
      out.append(el('small','Distinct accounts with a current 90-second lease or a linked browser. Registration totals are in Firebase. A dash hides groups under five.'));
      group('Cloud sync',[['Synced profiles',s.profiles],['Synced in 7 days',s.weekly],['Questions completed',s.finished],['Cloud notebooks',s.notebooks]]);
      if(s.flags){
        const coverage=el('details');
        coverage.append(el('summary','Library coverage'));
        for(const paper of new Set(catalog.chapters.map(c=>c.paper))){
          const chapters=catalog.chapters.filter(c=>c.paper===paper);
          const count=chapters.reduce((sum,c)=>sum+c.groups.reduce((n,g)=>n+g.count,0),0);
          coverage.append(el('p',paperName(paper)+' · '+chapters.length+' chapters · '+count+' entries'));
        }
        coverage.append(el('small','Inventory only. Medical review is pending.'));
        out.append(coverage);
        out.append(el('h3','Answers to review · 30 days'),el('small','Up to 20 questions flagged by at least five different accounts. Reports do not change answers.'));
        if(!s.flags.length)out.append(el('p','No questions reached the reporting threshold.'));
        for(const flag of s.flags){
          const q=bank.find(item=>item.id===flag.question);
          if(q)out.append(row(q.key,q.title,q.detail+' · '+flag.reports+' reports'));
        }
      }
      const r=s.reading;
      if(!r){out.append(el('small','Optional reading statistics are disabled.'));return}
      group('Opted-in readers',[['Last 24 hours',r.daily],['Last 7 days',r.weekly],['Last 30 days',r.monthly],['Returning this week',r.returning],['Sampled minutes · 30 days',r.sampledMinutes],['Mean sampled minutes per reader',r.average]]);
      out.append(el('small','Based on optional reading samples, not exact time spent or all registered students. Returning readers also read in the preceding 23 days.'));
      const ratios=[];
      if(r.monthly&&r.weekly)ratios.push(['Weekly share of monthly readers',Math.round(100*r.weekly/r.monthly)+'%']);
      if(r.returning&&r.weekly)ratios.push(['Returning share of weekly readers',Math.round(100*r.returning/r.weekly)+'%']);
      if(ratios.length)group('Engagement · opted in',ratios);
      if(r.days?.length){
        // Compare only reported complete days, without inferring hidden groups.
        const completedDays=r.days.slice(0,-1).filter(d=>Number.isFinite(d[1]));
        if(completedDays.length){
          const best=completedDays.reduce((a,b)=>b[1]>a[1]?b:a);
          group('Busiest reported full day · IST',[['Readers · '+best[0],best[1]],['Sampled minutes',best[2]]]);
        }
        const chart=el('div','','founderTrend');
        chart.setAttribute('aria-hidden','true');
        const peak=Math.max(1,...r.days.map(d=>d[1]||0));
        for(const [date,count] of r.days){
          const col=el('div'),bar=el('span');
          bar.style.height=(count?Math.max(2,Math.round(80*count/peak)):0)+'px';
          col.append(el('strong',count==null?'—':String(count)),bar,el('small',date.slice(-2)));
          chart.append(col);
        }
        out.append(el('h3','Daily readers · IST'),chart);
        const table=el('table','','founderDays'),head=el('tr');
        for(const label of ['Date (IST)','Readers','Sampled minutes'])head.append(el('th',label));
        table.append(head);
        for(const [day,readers,minutes] of r.days){
          const tr=el('tr');
          for(const value of [day,readers,minutes])tr.append(el('td',value==null?'—':String(value)));
          table.append(tr);
        }
        out.append(el('h3','Reading activity · 7 days'),table,el('small','Today is partial. A dash means fewer than five readers or no data.'));
      }
      if(r.peakHours?.length){
        const hour=n=>String(n%24).padStart(2,'0')+':00';
        group('Peak study hours · IST',r.peakHours.map(([h,n,m])=>[hour(h)+'–'+hour(h+1)+' · '+n+' readers',m+' min']));
        out.append(el('small','Ranked by sampled reading minutes over 30 days. Each hour includes at least five participating readers.'));
      }
      if(r.chapters.length)group('Top chapters · 30 days',r.chapters);
      if(r.screens.length)group('Readers by screen width · 30 days',r.screens);
    }catch{
      if(token===sequence){
        const retry=el('button','Retry dashboard','studyBtn');retry.onclick=refresh;
        out.replaceChildren('Dashboard unavailable. Check your connection. If access has expired, sign in again with your authenticator. ',retry);
      }
    }
  }
  open.onclick=()=>out.hidden?refresh():close();
}

// Extract only from the authenticated Surgery booklet, never from a public index.
function surgeryPriorities(panel){
  const box=el('details','','examPlan'),summary=el('summary','Surgery · 12-year important questions');
  const body=el('div');
  box.append(summary,body);panel.append(box);
  let loading=false;
  async function load(){
    if(loading||body.dataset.ready)return;
    loading=true;body.textContent='Opening priority list…';
    try{
      const doc=catalog.pyqs[0];
      const pages=await (await globalThis.readCategory(doc.key)).json();
      if(!box.isConnected)return;
      const rows=[];
      pages.forEach((page,n)=>{
        if(n<4)return;
        let item;
        for(const [text,x,y,,size] of page[1]){
          if(x===56.02&&size===10.8&&/^A?\d+\.$/.test(text)){
            item={n,y,title:'',added:text.startsWith('A')};
          }else if(item&&x===83.2&&size===10.8)item.title+=(item.title?' ':'')+text;
          else if(item&&x>475&&/^(TIER [123](-MCQ)?|NOT IN)$/.test(text)){
            item.tier=text==='NOT IN'?4:Number(text[5]);
            rows.push(item);item=null;
          }
        }
      });
      if(rows.some(r=>!r.title)||rows.length!==460||[80,110,202,68].some((total,i)=>rows.filter(r=>r.tier===i+1).length!==total))throw Error();
      const pick=el('select'),filter=el('input'),list=el('div'),status=el('small');
      pick.setAttribute('aria-label','Booklet priority');
      ['Tier 1 · 80','Tier 2 · 110','Tier 3 · 202','Not seen · 68'].forEach((label,i)=>pick.append(new Option(label,i+1)));
      filter.type='search';filter.placeholder='Search this tier';filter.setAttribute('aria-label',filter.placeholder);
      status.setAttribute('role','status');
      function update(){
        const term=filter.value.trim().toLowerCase();
        const matches=rows.filter(r=>r.tier===Number(pick.value)&&r.title.toLowerCase().includes(term));
        status.textContent=matches.length+' of '+rows.filter(r=>r.tier===Number(pick.value)).length+' in this tier';
        list.replaceChildren();
        let offset=0;
        function more(){
          for(const entry of matches.slice(offset,offset+15)){
            const a=row('pyqs/0',entry.title,'Page '+(entry.n+1)+(entry.added?' · Added':''));
            a.onclick=e=>{
              if(e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
              pendingBooklet={n:entry.n,y:entry.y};
            };
            list.append(a);
          }
          offset+=15;
          if(offset<matches.length){
            const next=el('button','More questions','studyBtn');
            next.onclick=()=>{next.remove();more()};list.append(next);
          }
        }
        more();
      }
      pick.onchange=filter.oninput=update;
      body.replaceChildren(el('small','NTRUHS & KNRUHS · 2015–2026. Topic-level repeats from the booklet, including 24 additions. Some sessions were unavailable. Open a question for its original wording and evidence.'),pick,filter,status,list);
      update();body.dataset.ready='1';
    }catch{
      body.replaceChildren(el('small','Priority list unavailable. '),link('pyqs/0','Open Surgery PYQs ›','revisionLink'));
    }finally{loading=false}
  }
  box.ontoggle=()=>{if(box.open)load()};
}

// Distribute every filtered question exactly once. Earlier days take the remainder.
function examBatches(queue,nights){
  const days=Math.min(queue.length,Math.max(1,Math.floor(nights)||1));
  const result=[];
  for(let start=0;start<queue.length;){
    const size=Math.ceil((queue.length-start)/(days-result.length));
    result.push(queue.slice(start,start+size));
    start+=size;
  }
  return result;
}
