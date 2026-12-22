// Extend only the protected medical reader. The practice Worker stays independent.
import {readFileSync} from "node:fs";
const source=file=>readFileSync(new URL(file,import.meta.url),"utf8");

export function questionTitles(body,group){
  const {questions}=JSON.parse(body);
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
  return code;
}
export const studyStyle=()=>source("study.css");
