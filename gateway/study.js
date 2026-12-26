// Loaded in the existing reader's scope, before its initial render.
const study=(()=>{
  const key="mbbs-account-"+globalThis.readerScope+"-study-v1";
  const titles=new Map(JSON.parse(decodeURIComponent(document.querySelector('meta[name="study-titles"]').content))
    .map(([id,title,starred])=>[id,{title,starred}]));
  const items=new Map(),chapters=new Map();
  for(const c of catalog.chapters){
    const ids=c.groups.flatMap(g=>g.ids);
    chapters.set(c,ids);
    for(const g of c.groups)g.ids.forEach((uid,i)=>{
      if(!titles.has(uid))return;
      const {title,starred}=titles.get(uid);
      const label=labelsBySubject[subjectId(c)]+' · '+paperName(c.paper)+' · '+c.title+' · '+g.type;
      items.set(uid,{uid,c,title,starred,label,path:readingKey(c,g)+'/'+g.anchors[i],
        terms:(title+' '+label+' '+groupNames[g.type]).toLowerCase()});
    });
  }
  const availableSubjects=[...new Set(catalog.chapters.map(subjectId))];
  const blank=()=>({saved:[],recent:[],reviewed:{},name:"",goal:5,setup:false});
  const today=()=>{
    const d=new Date();
    return [d.getFullYear(),d.getMonth()+1,d.getDate()].join('-');
  };
  function load(){
    if(!/^[a-f0-9]{64}$/.test(globalThis.readerScope))throw Error("Missing account");
    const raw=localStorage.getItem(key);
    if(raw===null)return blank();
    const v=JSON.parse(raw);
    const ids=a=>Array.isArray(a)&&a.every(x=>typeof x==="string");
    if(!ids(v.saved)||!ids(v.recent)||!v.reviewed||typeof v.reviewed!=="object"||Array.isArray(v.reviewed)||
       !Object.values(v.reviewed).every(x=>typeof x==="string")||
       typeof v.name!=="string"||typeof v.setup!=="boolean"||
       !Number.isInteger(v.goal)||v.goal<1||v.goal>100)throw Error("Invalid study data");
    return v;
  }
  let data=blank(),lastSeen="";
  const notice=el("div","","studyNotice");
  notice.setAttribute("role","alert");document.body.append(notice);
  const warn=()=>{(document.querySelector("dialog[open]")||document.body).append(notice);notice.textContent="Study progress couldn’t be saved. Check browser storage. Existing data is unchanged."};
  function refresh(){try{data=load();notice.textContent=""}catch{warn()}}
  function change(edit){
    if(Object.hasOwn(document.documentElement.dataset,"ended"))return false;
    try{
      const next=load();
      edit(next);
      localStorage.setItem(key,JSON.stringify(next));
      data=next;notice.textContent="";return true;
    }catch{warn();return false}
  }
  refresh();
  const done=id=>Object.hasOwn(data.reviewed,id);
  const count=ids=>ids.filter(done).length;
  const complete=c=>chapters.get(c).every(done);
  const daily=()=>{const day=today();return [...items.keys()].filter(id=>data.reviewed[id]===day).length};
  const button=(text,action,cls="")=>{
    const b=el("button",text,cls);b.type="button";b.onclick=action;return b;
  };
  const paths={
    search:"M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6",
    saved:"M6 3h12v18l-6-4-6 4z",
    recent:"M3 11a9 9 0 1 1 2 7M3 5v6h6M12 7v5l4 2",
    important:"M12 2l3 7 7 .5-5.5 5 2 7-6.5-4-6.5 4 2-7-5.5-5L9 9z",
    check:"M4 12l5 5L20 6"
  };
  function icon(name){
    const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg"),path=document.createElementNS(ns,"path");
    svg.setAttribute("viewBox","0 0 24 24");svg.setAttribute("aria-hidden","true");
    path.setAttribute("d",paths[name]);svg.append(path);return svg;
  }
  function toggle(id,field,b){
    const saved=field==="saved";
    const on=saved?data.saved.includes(id):done(id);
    b.setAttribute("aria-pressed",String(on));
    b.replaceChildren(icon(saved?"saved":"check"),saved?(on?"Saved":"Bookmark"):(on?"Reviewed":"Mark reviewed"));
    b.onclick=()=>{
      if(!change(v=>{
        if(saved)v.saved=on?v.saved.filter(x=>x!==id):[id,...v.saved.filter(x=>x!==id)];
        else if(on)delete v.reviewed[id];
        else v.reviewed[id]=today();
      }))return;
      toggle(id,field,b);
      if(current==="subjects")display();
    };
  }
  function actions(q){
    const bar=el("div","","studyActions");
    bar.setAttribute("role","group");bar.setAttribute("aria-label",q.title);
    for(const field of ["saved","reviewed"]){
      const b=button("");toggle(q.uid,field,b);bar.append(b);
    }
    return bar;
  }
  function visit(uid){
    if(!items.has(uid)||uid===lastSeen)return;
    lastSeen=uid;
    if(data.recent[0]!==uid)change(v=>{v.recent=[uid,...v.recent.filter(x=>x!==uid)].slice(0,20)});
  }

  const sheet=el("dialog");sheet.id="studySheet";sheet.setAttribute("aria-labelledby","studyTitle");
  document.body.append(sheet);
  sheet.addEventListener("close",()=>{if(sheet.contains(notice))document.body.append(notice)});
  const close=()=>sheet.close();
  addEventListener("popstate",()=>{if(sheet.open)close()});
  function open(title){
    const head=el("div","","sheetHead"),h=el("h2",title);h.id="studyTitle";
    head.append(h,button("Close",close));sheet.replaceChildren(head);sheet.showModal();sheet.scrollTop=0;
  }
  const labels={search:"Search",saved:"Bookmarks",recent:"Recent",important:"Important"};
  function library(kind){
    refresh();
    open(kind==="search"?"Find a question":labels[kind]);
    const input=el("input");input.type="search";input.placeholder="Question, chapter or category";
    input.setAttribute("aria-label","Search questions");
    const filters=el("div","","studyFilters");
    function select(label,choices){
      const s=el("select");s.setAttribute("aria-label",label);
      for(const [value,text] of choices)s.add(new Option(text,value));
      s.onchange=()=>list();filters.append(s);return s;
    }
    const subject=availableSubjects.length>1?select("Subject",[["","All subjects"],...availableSubjects.map(k=>[k,labelsBySubject[k]])]):null;
    const paper=select("Paper",[["","Both papers"],["1","Paper I"],["2","Paper II"]]);
    const status=select("Progress",[["","All questions"],["pending","Pending"],["done","Reviewed"]]);
    const summary=el("p"),rows=el("div","","studyRows");
    summary.setAttribute("role","status");
    sheet.append(input,filters);
    if(kind==="important")sheet.append(el("p","Questions with stars in the original notes. No new rankings have been added."));
    if(kind==="recent")sheet.append(button("Clear recent list",()=>{
      if(confirm("Clear recent questions, including on the next sync? Your reading position and bookmarks will stay.")&&change(v=>{v.recent=[]})){
        lastSeen="";list();display();
      }
    }));
    sheet.append(summary,rows);
    function list(){
      const words=input.value.trim().toLowerCase().split(/\s+/);
      const source=kind==="recent"||kind==="saved"?data[kind].map(id=>items.get(id)).filter(Boolean):[...items.values()];
      const matches=source.filter(q=>(!subject?.value||subjectId(q.c)===subject.value)&&(kind!=="important"||q.starred)&&(!paper.value||q.c.paper===Number(paper.value))&&
        (!status.value||done(q.uid)===(status.value==="done"))&&words.every(w=>q.terms.includes(w)));
      summary.textContent=matches.length?matches.length+(matches.length===1?" question":" questions"):
        !source.length&&kind==="saved"?"Tap Bookmark below an answer to save it here.":
        !source.length&&kind==="recent"?"Open a question to start your recent list.":"No matching questions. Try another search or filter.";
      rows.replaceChildren();
      let offset=0;
      function more(){
        const chunk=matches.slice(offset,offset+20);
        for(const q of chunk){
          const item=el("div"),a=link(q.path,"");
          a.append(el("strong",q.title),el("small",q.label+(done(q.uid)?" · Reviewed":"")));
          a.addEventListener("click",close);
          const save=button("");toggle(q.uid,"saved",save);
          save.setAttribute("aria-label","Bookmark "+q.title);
          if(kind==="saved")save.addEventListener("click",()=>{if(!data.saved.includes(q.uid))list()});
          item.append(a,save);rows.append(item);
        }
        offset+=chunk.length;
        if(offset<matches.length){
          const next=button("Show more",()=>{
            const start=offset;
            next.remove();more();rows.children[start]?.querySelector("a")?.focus();
          });
          rows.append(next);
        }
      }
      more();
    }
    input.oninput=list;list();
    if(kind==="search")input.focus();
  }
  function chapterList(){
    open(availableSubjects.length>1?"All subjects":labelsBySubject[availableSubjects[0]]);
    const filters=el("div","","studyFilters"),rows=el("div","","studyRows");
    const pending=button("Pending",()=>draw(false)),completed=button("Completed",()=>draw(true));
    filters.append(pending,completed);sheet.append(filters,rows);
    function draw(finished){
      pending.setAttribute("aria-pressed",String(!finished));completed.setAttribute("aria-pressed",String(finished));
      rows.replaceChildren();
      for(const [c,ids] of chapters){
        if(complete(c)!==finished)continue;
        const a=link(chapterKey(c),"");
        a.append(el("strong",c.title),el("small",[availableSubjects.length>1?labelsBySubject[subjectId(c)]:"",paperName(c.paper),count(ids)+" / "+ids.length+" reviewed",membershipLabel(c)].filter(Boolean).join(" · ")));
        a.onclick=close;
        const wrap=el("div");wrap.append(a);rows.append(wrap);
      }
      if(!rows.childElementCount)rows.append(el("p",finished?"Review every question in a chapter to complete it.":"All chapters reviewed."));
    }
    draw(false);
  }
  function settings(){
    if($("profileSheet").open)$("profileSheet").close();
    open("Study preferences");
    const name=el("input"),goal=el("input"),error=el("p");
    name.value=data.name;name.maxLength=32;name.placeholder="Optional";name.autocomplete="off";
    goal.type="number";goal.min="1";goal.max="100";goal.value=data.goal;goal.required=true;goal.inputMode="numeric";
    error.setAttribute("role","alert");
    for(const [text,input] of [["Nickname on this browser",name],["Daily goal in questions (1–100)",goal]]){
      const label=el("label",text);label.append(input);sheet.append(label);
    }
    sheet.append(el("p","Tap Bookmark below any answer to save it. Each newly reviewed question counts once toward today’s goal. Finish every question to complete a chapter."),
      el("p","Your nickname stays on this browser. Optional account sync includes bookmarks, recent questions, reviews and daily goal. Clearing site data removes local copies."),
      error,button("Save preferences",()=>{
        if(!goal.reportValidity())return;
        if(!change(v=>{v.name=name.value.trim();v.goal=goal.valueAsNumber;v.setup=true})){
          error.textContent="Couldn’t save. Check browser storage.";return;
        }
        display();close();
      },"studyPrimary"));
    shortcut(sheet);
  }
  function shortcut(parent){
    const details=el("details"),summary=el("summary","Add to Home Screen");
    details.append(summary,el("p","On iPad or iPhone, open the Subjects page in Safari. Tap Share, then Add to Home Screen. On Android, look for Add to Home screen in Chrome’s menu."),
      el("p","Reading requires internet access. Opening as a separate web app can use another browser slot and have separate local data."));parent.append(details);
  }
  const panel=el("section","","studyPanel");panel.setAttribute("aria-label","Study dashboard");
  const profile=el("section","","studyProfile");
  $("profileTitle").parentElement.after(profile);
  function display(){
    const total=chapters.size,completed=[...chapters.keys()].filter(complete).length,n=daily();
    const top=el("div","","studyTop"),title=el("h2",data.name?"Today, "+data.name:"Today");
    const edit=button(data.setup?"Edit goal":"Get started",settings);
    top.append(title,edit);
    const metrics=el("div","","studyMetrics");
    const dailyGoal=button("",settings),progress=button("",chapterList);
    for(const [b,label,value,max,unit] of [[dailyGoal,"Daily goal",n,data.goal,"questions"],[progress,availableSubjects.length>1?"All subjects":labelsBySubject[availableSubjects[0]],completed,total,"chapters"]]){
      const meter=el("progress");meter.max=max;meter.value=Math.min(value,max);meter.setAttribute("aria-label",label);
      b.append(el("span",label),el("strong",value+" / "+max+" "+unit),meter);metrics.append(b);
    }
    const nav=el("div","","studyNav");
    for(const [id,label] of Object.entries(labels)){
      const b=button(label,()=>library(id));b.prepend(icon(id));nav.append(b);
    }
    panel.replaceChildren(top,metrics,nav);
    if(!data.setup)panel.append(el("p","Save questions with Bookmark. Tap Mark reviewed to track your progress."));
    const savedCount=data.saved.filter(x=>items.has(x)).length;
    profile.replaceChildren(el("strong",data.name||"My study plan"),el("p",n+" of "+data.goal+" questions today · "+savedCount+(savedCount===1?" bookmark":" bookmarks")),
      button("Study preferences",settings));
    shortcut(profile);
  }
  // Recalculate at local midnight, even when a tablet stays on the dashboard.
  function rollover(){
    const now=new Date(),next=new Date(now);
    next.setHours(24,0,0,0);
    setTimeout(()=>{
      if(Object.hasOwn(document.documentElement.dataset,"ended"))return;
      if(current==="subjects"){refresh();display()}
      rollover();
    },next-now+100);
  }
  rollover();
  function home(){refresh();display();view.append(panel)}
  function progress(r,grid){
    const list=r.c?[r.c]:catalog.chapters.filter(c=>subjectId(c)===routeSubject(r)&&(!r.paper||c.paper===r.paper));
    if(r.c){
      const ids=chapters.get(r.c);
      view.append(el("p",count(ids)+" of "+ids.length+" questions reviewed"+(complete(r.c)?" · Completed":"")));
    }else Array.from(grid.children).forEach((row,i)=>{
      const group=r.paper?[list[i]]:list.filter(c=>c.paper===papersFor(routeSubject(r))[i]);
      const ids=group.flatMap(c=>chapters.get(c));
      row.querySelector("div").append(el("small",count(ids)+" / "+ids.length+" reviewed"+(group.every(complete)?" · Completed":"")));
    });
  }
  addEventListener("pageshow",()=>{if(current==="subjects"){refresh();display()}});
  document.addEventListener("visibilitychange",()=>{if(!document.hidden&&current==="subjects"){refresh();display()}});
  return {home,actions,visit,progress};
})();
