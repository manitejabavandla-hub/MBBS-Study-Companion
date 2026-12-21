// Build the public search and revision index from the same notes the reader serves.
// Paper I's combined page already contains the individual chapter answers.
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {createHash} = require('node:crypto');
const clean = html => html.replace(/<[^>]+>/g,' ').replace(/&gt;/g,'>').replace(/&lt;/g,'<')
  .replace(/&amp;/g,'&').replace(/\s+/g,' ').replace(/ ([.,;)])/g,'$1').trim();

// Match a prompt to its original sentence, even if the notes are reordered.
// A changed sentence must be reviewed before the card can be published.
const prompts=require('./recall.json');
function recallCards(id,sections){
  const lines=new Map();
  sections.forEach(({lines:points},section)=>points.forEach((text,line)=>{
    const key=createHash('sha256').update(text).digest('hex').slice(0,16);
    lines.set(key,{section,line});
  }));
  return (prompts[id]||[]).map(([key,front],index)=>{
    if(!lines.has(key))throw Error('Recheck recall prompt for '+id+' / '+key);
    // Keep every pre-existing review schedule on the first card.
    return {id:index?id+'-'+key:id,front,...lines.get(key)};
  });
}
function questions(root, paths){
  const items=[];
  for(const path of paths){
    const html=readFileSync(join(root,path),'utf8');
    const chapters=html.split(/<details class="chapter"[^>]*>/).slice(1);
    let position=0;
    for(const part of chapters){
      const chapter=clean(part.match(/<\/span>(.*?)<\/div><\/summary>/s)?.[1]||'');
      for(const entry of part.split(/<details class="entry"[^>]*>/).slice(1)){
        const match=entry.match(/^\s*<summary><div><span>(.*?)<\/span>(.*?)<\/div><\/summary>\s*<article>(.*?)<\/article>/s);
        if(!match||!chapter) throw Error('Unknown question structure in '+path);
        const [,meta,title,body]=match;
        const label=clean(meta), type=label.split(' ')[0];
        const stars=Math.max(0,...(label.match(/★+/g)||[]).map(x=>x.length));
        const ask=clean(body.match(/<div class="ask">(.*?)<\/div>/s)?.[1]||'');
        const points=Array.from(body.matchAll(/<li>(.*?)<\/li>/gs),m=>clean(m[1])).filter(Boolean);
        if(!points.length||!['LAQ','SAQ','VSAQ'].includes(type)) throw Error('Missing question data in '+path);
        // Stable across insertions, edits to answers and changes to star counts.
        const id=createHash('sha256').update([path,chapter,type,clean(title)].join('|')).digest('hex').slice(0,16);
        const sections=[];
        let heading='';
        for(const [,tag,value] of body.matchAll(/<(h3|li)>(.*?)<\/\1>/gs)){
          if(tag==='h3')heading=clean(value);
          else if(clean(value)){
            if(sections.at(-1)?.heading!==heading)sections.push({heading,lines:[]});
            sections.at(-1).lines.push(clean(value));
          }
        }
        items.push({id,path,position:position++,chapter,type,label,stars,title:clean(title),ask,points:points.slice(0,3),sections,recall:recallCards(id,sections)});
      }
    }
    if(!position || position!==html.split('class="entry"').length-1) throw Error('Incomplete question index in '+path);
  }
  if(new Set(items.map(q=>q.id)).size!==items.length) throw Error('Duplicate question identity');
  return items;
}
module.exports=questions;
