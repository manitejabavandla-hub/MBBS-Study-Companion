// The authors publish one Paper I document and an ordered Paper II directory.
// Consume one immutable revision, never a mixture of files from moving main.
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const repo='manitejabavandla-hub/MBBS-Study-Companion';
const digest=value=>createHash('sha256').update(value).digest('hex').slice(0,16);
const decode=s=>s.replace(/&amp;/g,'&').replace(/&gt;/g,'>').replace(/&lt;/g,'<')
  .replace(/&nbsp;/g,' ').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/\s+/g,' ').trim();
function check(value,msg){if(!value)throw Error(msg);return value}
async function download(url){
  let error;
  for(let i=0;i<3;i++){
    try{
      const response=await fetch(url,{signal:AbortSignal.timeout(25000),headers:{'User-Agent':'MBBS-Companion-build'}});
      if(!response.ok)throw Error('Source unavailable '+response.status);
      return await response.text();
    }catch(e){error=e}
  }
  throw error;
}
async function sources(local,ref){
  if(!local&&!ref){
    try{
      ref=JSON.parse(await download('https://api.github.com/repos/'+repo+'/commits/main')).sha;
    }catch{
      // Public, read-only fallback when the shared build host hits the API quota.
      ref=require('node:child_process').execFileSync('git',['ls-remote','https://github.com/'+repo+'.git','refs/heads/main'],
        {encoding:'utf8',timeout:30000}).split(/\s/)[0];
    }
  }
  if(!local)check(/^[a-f0-9]{40}$/.test(ref),'Expected source commit');
  const read=file=>local?fs.promises.readFile(path.join(local,file),'utf8'):
    download('https://raw.githubusercontent.com/'+repo+'/'+ref+'/'+file);
  const [paper1,directory]=await Promise.all([read('theory.html'),read('paper2/index.html')]);
  const files=[...new Set(Array.from(directory.matchAll(/href="(?:\.\/)?([\w-]+\.html)(?:#[^"]*)?"/g),m=>m[1]))].filter(f=>f!=='index.html');
  check(files.length,'No Paper II chapters');
  const pages=[{file:'theory.html',paper:1,html:paper1}];
  for(let i=0;i<files.length;i+=4){
    pages.push(...await Promise.all(files.slice(i,i+4).map(async f=>{
      const file='paper2/'+f;
      return {file,paper:2,html:await read(file)};
    })));
  }
  // ENT student drafts use an independent immutable source; never advance Surgery implicitly.
  const edition=require('./notes-release.json');
  let entRef,ophRef;
  if(edition.ent && ref===edition.ref){
    entRef=edition.entRef;
    check(/^[a-f0-9]{40}$/.test(entRef||''),'Expected ENT source commit');
    const file='ent/theory.html';
    pages.push({file,paper:'ent',html:local?await read(file):await download('https://raw.githubusercontent.com/'+repo+'/'+entRef+'/'+file)});
  }
  if(edition.oph && ref===edition.ref){
    ophRef=edition.ophRef;
    check(/^[a-f0-9]{40}$/.test(ophRef||''),'Expected Ophthalmology source commit');
    const file='ophthalmology/theory.html';
    pages.push({file,paper:'oph',html:local?await read(file):await download('https://raw.githubusercontent.com/'+repo+'/'+ophRef+'/'+file)});
  }
  return {pages,ref:ref||'local',directory,...(entRef?{entRef}:{}),...(ophRef?{ophRef}:{})};
}

// Exact author HTML is allowed only for the vocabulary used by the notes.
// Fail the build for new active markup rather than silently dropping material.
const tags=new Set('article small h2 h3 h4 p aside ul ol li mark b strong i em br wbr span div sup sub a figure figcaption svg defs pattern g path circle ellipse rect title text line polygon polyline tspan table caption thead tbody tfoot tr th td'.split(' '));
const attrs=new Set('data-question-id data-category data-answer-marks data-haq-label id class role aria-label aria-labelledby href style width height colspan rowspan scope viewBox fill fill-opacity stroke stroke-width stroke-dasharray stroke-linecap stroke-linejoin font-size font-family text-anchor transform x y d r rx ry cx cy x1 y1 x2 y2 points'.split(' '));
function validate(html){
  for(const tag of html.matchAll(/<([^>]*)>/g)){
    if(/^!-- [a-zA-Z0-9: ._-]* --$/.test(tag[1]))continue;
    const m=check(tag[1].match(/^\/?([a-z0-9]+)([\s\S]*?)\/?$/),'Unexpected markup '+tag[1].slice(0,40));
    check(tags.has(m[1]),'Unsupported note tag '+m[1]);
    const remaining=m[2].replace(/\s+([\w:-]+)="([^"]*)"/g,(_,name,value)=>{
      if(name==='patternUnits'&&m[1]==='pattern'&&value==='userSpaceOnUse')return '';
      if(name==='fill'&&/^url\(#[a-zA-Z][\w-]*\)$/.test(value))return '';
      check(attrs.has(name)&&!value.includes('<'),'Unsupported attribute '+name);
      if(name==='href')check(m[1]==='a'&&/^(?:https:\/\/[^\s]+|(?:[\w-]+\.html)?#[\w-]+)$/.test(value),'Unsupported reference '+value);
      if(name==='style')check(/^[a-z0-9:#; .,%-]+$/i.test(value)&&value.split(';').every(s=>!s.trim()||/^\s*(?:display|width|max-width|margin|background|font|fill|border-radius):/.test(s)),'Review diagram styles');
      if(['fill','stroke'].includes(name))check(/^[#a-z0-9.-]+$/i.test(value),'Unexpected paint');
      return '';
    });
    check(!remaining.trim(),'Unexpected attributes '+remaining.slice(0,50));
  }
}
const types=['LAQ','SAQ','VSAQ'];
const marks={LAQ:'15',SAQ:'6–7',VSAQ:'3'};
// The published Paper I anchors below replaced title-derived IDs after the
// 8ca2c124 release. Keep the original storage UID and old link aliases.
// These are identifier mappings only, not copied medical content.
const paper1Aliases=Object.freeze({
  "p1-12-laq1": {
    "chapter": "ch12",
    "anchor": "q-74a50875b67c70c4",
    "legacy": "b0260ba88adbc1be"
  },
  "p1-12-vsaq2": {
    "chapter": "ch12",
    "anchor": "q-2080983582c8f9bd",
    "legacy": "7af6fb6dd3900825"
  },
  "p1-12-saq3": {
    "chapter": "ch12",
    "anchor": "q-3f05160cf8fe5663",
    "legacy": "847ab120b4c06279"
  },
  "p1-12-saq4": {
    "chapter": "ch12",
    "anchor": "q-3a83c0529a6b001f",
    "legacy": "5dee7fc4aa974d93"
  },
  "p1-12-saq5": {
    "chapter": "ch12",
    "anchor": "q-9043d6b918df3af5",
    "legacy": "74f4cbf8e90b840a"
  },
  "p1-12-saq6": {
    "chapter": "ch12",
    "anchor": "q-06cc9f8be00f2d84",
    "legacy": "f1162c57c86ca65c"
  },
  "p1-12-saq7": {
    "chapter": "ch12",
    "anchor": "q-64b308fbb43cfbeb",
    "legacy": "352cb9980765214d"
  },
  "p1-13-saq1": {
    "chapter": "ch13",
    "anchor": "q-98a26e3b33d78ae0",
    "legacy": "93d3a0bfdc90382c"
  },
  "p1-13-saq2": {
    "chapter": "ch13",
    "anchor": "q-28e3bc0b5997a808",
    "legacy": "4bf879b14f9366db"
  },
  "p1-13-saq3": {
    "chapter": "ch13",
    "anchor": "q-2dd2034559f565e4",
    "legacy": "c307644080f5cc18"
  },
  "p1-13-saq4": {
    "chapter": "ch13",
    "anchor": "q-d75767edffcec4ea",
    "legacy": "e1dc85fd8e21ebd7"
  },
  "p1-13-vsaq5": {
    "chapter": "ch13",
    "anchor": "q-42452a0762a7458b",
    "legacy": "88f3bfb81b7c5d04"
  }
});
function parsePage({file,paper,html}){
  const chapters=[];
  const starts=html.split(/<details class="chapter" id="([\w-]+)"[^>]*>/);
  let total=0,articles=0;
  for(let i=1;i<starts.length;i+=2){
    const id=starts[i],part=starts[i+1];
    const summary=check(part.match(/^\s*<summary><div><span>CHAPTER (\d+)[^<]*<\/span>([^<]+)<\/div><\/summary>/i),'Chapter header '+file);
    const chapter={id,paper,file,number:summary[1],title:decode(summary[2]),questions:[]};
    const refs=Array.from(part.matchAll(/<details (?:class="ref"|id="sources")[^>]*>\s*<summary>.*?<\/summary>\s*(<article>.*?)<\/details>/gs),m=>m[1]);
    check(refs.length===1,'Expected one reference section in '+id);
    chapter.references=refs[0];validate(chapter.references);
    articles+=(chapter.references.match(/<article>/g)||[]).length;
    let group='';
    for(const m of part.matchAll(/<details class="group"[^>]*>\s*<summary>([^<]*)<\/summary>|<details class="entry"([^>]*)>\s*<summary><div><span>([^<]*)<\/span>([^<]*)<\/div><\/summary>\s*(<article>.*?)<\/details>/gs)){
      if(m[1]){group=decode(m[1]);continue}
      const label=decode(m[3]),title=decode(m[4]),answer=m[5];
      const rawType=label.match(/^(LAQ|SAQ|VSAQ|VAQ)\b/)?.[1]||group.match(/^(LAQ|SAQ|VSAQ)/)?.[1];
      const type=answer.match(/ data-category="([^"]+)"/)?.[1]||(rawType==='VAQ'?'VSAQ':rawType);
      check(types.includes(type)&&title&&answer.trimEnd().endsWith('</article>'),'Question structure '+id+' '+label);
      validate(answer);
      const anchor=m[2].match(/\bid="([\w-]+)"/)?.[1]||'q-'+digest(type+'|'+title);
      const explicit=label.match(/\b(15\s*\/\s*6|6\s*\/\s*3|6–7|15|3)\s*m(?:arks)?\b/i)?.[1];
      const points=answer.match(/ data-answer-marks="([^"]+)"/)?.[1]||explicit||group.match(/· (15 \/ 6|15|6–7|3) marks/)?.[1]||marks[type];
      const stars=[...label.matchAll(/★+/g)].map(x=>x[0].length);
      const prior=paper===1&&Object.hasOwn(paper1Aliases,anchor)?paper1Aliases[anchor]:null;
      if(prior)check(prior.chapter===id,'Historical question moved to another chapter '+anchor);
      const uid=prior?'p1-'+id+'-'+prior.anchor:answer.match(/ data-question-id="([\w-]+)"/)?.[1]||'p'+paper+'-'+id+'-'+anchor;
      if(paper==='oph'){
        check(/^oph-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(uid)&&anchor===uid,'Ophthalmology identity mismatch');
        check(answer.includes(' data-answer-marks="'),'Missing Ophthalmology marks');
      }
      if(paper==='ent'){
        check(/^ent-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(uid)&&anchor===uid,'ENT requires a matching permanent anchor and data-question-id');
        check(answer.includes(' data-answer-marks="'),'Missing ENT marks');
      }
      chapter.questions.push({id:anchor,uid,order:chapter.questions.length+1,label,title,type,marks:points,stars,answer,
        legacy:digest([file,chapter.title,type,title].join('|')),...(prior?{previousAnchor:prior.anchor,previousLegacy:prior.legacy}:{})});
      articles+=(answer.match(/<article>/g)||[]).length;
      total++;
    }
    check(chapter.questions.length&&new Set(chapter.questions.map(q=>q.id)).size===chapter.questions.length,'Missing or duplicate questions '+file+' '+id);
    chapters.push(chapter);
  }
  check(chapters.length&&total===(html.match(/class="entry"/g)||[]).length&&articles===(html.match(/<article>/g)||[]).length,'Incomplete import '+file);
  return chapters;
}
function compile({pages,ref,entRef,ophRef}){
  const chapters=pages.flatMap(parsePage);
  const ids=chapters.flatMap(c=>c.questions.map(q=>q.uid));
  check(new Set(ids).size===ids.length,'Duplicate content IDs');
  const route=c=>['ent','oph'].includes(c.paper)?c.paper+'/1/'+c.id:'surgery/'+c.paper+'/'+c.id;
  check(new Set(chapters.map(route)).size===chapters.length,'Duplicate chapters');
  const assets=new Map();
  const font=Buffer.from(check(pages[0].html.match(/data:font\/ttf;base64,([A-Za-z0-9+/=]+)/),'Missing handwriting font')[1],'base64');
  const license=check(pages[0].html.match(/<!-- (Copyright [^]*?SIL OPEN FONT LICENSE[^]*?)-->/),'Missing font license')[1];
  const fontName='notes-'+digest(font)+'.ttf';
  assets.set(fontName,font);
  assets.set('font-license.txt',license);
  const catalog={subject:'General Surgery',ref,...(entRef?{entRef}:{}),...(ophRef?{ophRef}:{}),font:fontName,chapters:[]};
  for(const c of chapters){
    const {questions,references,...meta}=c;
    const groups=[];
    for(const type of types){
      const rows=questions.filter(q=>q.type===type);
      if(!rows.length)continue;
      const key=route(c)+'/'+type;
      const data=JSON.stringify({key,questions:rows,references});
      const asset='pages/'+c.paper+'-'+c.id+'-'+type+'-'+digest(data)+'.json';
      const weights=[...new Set(rows.flatMap(q=>q.marks.split(/\s*\/\s*/)))];
      if(weights.includes('6–7')&&weights.includes('6'))weights.splice(weights.indexOf('6'),1);
      weights.sort((a,b)=>parseInt(a)-parseInt(b));
      groups.push({type,asset,sha256:createHash('sha256').update(data).digest('hex'),count:rows.length,marks:weights.join(' or '),titles:rows.map(q=>q.title),anchors:rows.map(q=>q.id),ids:rows.map(q=>q.uid),legacy:rows.map(q=>q.legacy)});
      if(rows.some(q=>q.previousAnchor)){
        groups.at(-1).previousAnchors=rows.map(q=>q.previousAnchor||null);
        groups.at(-1).previousLegacy=rows.map(q=>q.previousLegacy||null);
      }
      assets.set(asset,data);
    }
    catalog.chapters.push({...meta,groups});
  }
  return {catalog,assets};
}
module.exports={sources,parsePage,compile,digest};
