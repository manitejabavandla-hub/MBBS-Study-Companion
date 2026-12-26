import {subjects} from "./subjects.mjs";
// Extend only the protected medical reader. The practice Worker stays independent.
import {readFileSync} from "node:fs";
const source=file=>readFileSync(new URL(file,import.meta.url),"utf8");

export function questionTitles(body,group,chapter){
  const {key,questions}=JSON.parse(body);
  if(key!==chapter+"/"+group.type)throw Error("Category route mismatch");
  if(!Array.isArray(questions)||questions.length!==group.count)throw Error("Invalid question index");
  return questions.map((q,i)=>{
    if(q.uid!==group.ids[i]||q.id!==group.anchors[i]||q.type!==group.type||
      typeof q.title!=="string"||!q.title.trim()||q.title.length>300||/[<>\x00-\x1f]/.test(q.title))
      throw Error("Invalid question metadata");
    return [q.uid,q.title,Array.isArray(q.stars)&&q.stars.some(n=>Number.isInteger(n)&&n>0)];
  });
}

export function studyMeta(byChapter,membership){
  const visible=[];
  for(const [key,questions] of byChapter){
    if(membership===null||["free","premium"].includes(membership[key]))visible.push(...questions);
  }
  return '<meta name="study-titles" content="'+encodeURIComponent(JSON.stringify(visible))+'">';
}

export function studyController(controller,once){
  let code=once(controller,"\ninitNotes();","\n"+source("study.js")+"\ninitNotes();");
  code=once(code,"  const input=el('input'),list=el('div');","  study.home();\n  const input=el('input'),list=el('div');");
  code=once(code,"doc.append(section);nodes.push(section);","doc.append(section,study.actions(q));nodes.push(section);");
  code=once(code,"write('reading',JSON.stringify(where));","write('reading',JSON.stringify(where));study.visit(where.uid);");
  code=once(code,"  view.append(grid);","  study.progress(r,grid);view.append(grid);");
  const patches=[
    ["const chapterKey=c=>'surgery/'+",`const labelsBySubject=${JSON.stringify(subjects)};
const subjectId=c=>c.subjectId||'surgery';
const routeSubject=r=>r.key.split('/')[0];
const subjectPapers=new Map();
for(const c of catalog.chapters){
  const slug=subjectId(c);
  if(!subjectPapers.has(slug))subjectPapers.set(slug,new Set());
  subjectPapers.get(slug).add(c.paper);
}
const papersFor=id=>[1,2].filter(p=>subjectPapers.get(id)?.has(p));
const chapterKey=c=>subjectId(c)+'/'+`],
    ["name!=='surgery'","!papersFor(name).length"],
    ["if(!p)return {key:'surgery'}","if(!p||!papersFor(name).includes(Number(p)))return {key:name}"],
    ["ch=>ch.paper===paper","ch=>subjectId(ch)===name&&ch.paper===paper"],
    ["paper,key:'surgery/'+paper","paper,key:name+'/'+paper"],
    ["surgery+' · '+paperName(recent.paper)","labelsBySubject[routeSubject(recent)]+' · '+paperName(recent.paper)"],
    ["const a=row(i===0?'surgery':'',name,i===0?'Paper I & Paper II':'Notes coming soon');",
     `const id=Object.keys(labelsBySubject).find(k=>labelsBySubject[k]===name),papers=papersFor(id);
        const a=row(papers.length?id:'',name,papers.length?papers.map(paperName).join(' & '):'Notes coming soon');`],
    ["function menu(r){","function menu(r){const slug=routeSubject(r),subjectLabel=labelsBySubject[slug];"],
    ["view.append(el('h1',surgery))","view.append(el('h1',subjectLabel))"],
    ["el('small',surgery,'context')","el('small',subjectLabel,'context')"],
    ["el('small',surgery+' · '","el('small',subjectLabel+' · '"],
    ["for(const p of [1,2])grid.append(row('surgery/'+p","for(const p of papersFor(slug))grid.append(row(slug+'/'+p"],
    ["ch=>ch.paper===r.paper","ch=>subjectId(ch)===slug&&ch.paper===r.paper"],
    ["subject:surgery","subject:labelsBySubject[subjectId(active.c)]"],
    ["item=>item.file==='paper2/'+file","item=>subjectId(item)===subjectId(c)&&item.file===c.file.slice(0,c.file.lastIndexOf('/')+1)+file"],
    ["r.c?'surgery/'+r.paper:r.paper?'surgery'","r.c?routeSubject(r)+'/'+r.paper:r.paper?routeSubject(r)"],
    ["r.paper?surgery:'Subjects'","r.paper?labelsBySubject[routeSubject(r)]:'Subjects'"],
    ["home?'Subjects':surgery","home?'Subjects':labelsBySubject[routeSubject(r)]"],
    ["Read the first five Surgery chapters for free.","Look for chapters labelled Free chapter."]
  ];
  for(const [from,to] of patches)code=once(code,from,to);
  return code;
}
export const studyStyle=()=>source("study.css");
