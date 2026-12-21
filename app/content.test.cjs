const test=require('node:test'),assert=require('node:assert/strict');
const {sources,compile,parsePage}=require('./content.cjs');
const local=process.env.NOTES_ROOT||require('node:fs').existsSync(__dirname+'/.sources')&&__dirname+'/.sources'||__dirname+'/..';
const inputs=sources(local);
test('every question, article, source link and diagram survives the build in source order',async()=>{
  const input=await inputs;
  const {catalog,assets}=compile(input);
  for(const page of input.pages){
    const chapters=catalog.chapters.filter(c=>c.file===page.file);
    const entries=[],refs=[];
    for(const c of chapters){
      const questions=[];
      for(const group of c.groups){
        const data=JSON.parse(assets.get(group.asset));
        assert.ok(data.questions.length>0);
        assert.equal(data.questions.length,group.count);
        assert.ok(data.questions.every(q=>q.type===group.type));
        questions.push(...data.questions);
        assert.ok(page.html.includes(data.references));
      }
      refs.push(JSON.parse(assets.get(c.groups[0].asset)).references);
      entries.push(...questions.sort((a,b)=>a.order-b.order));
    }
    const original=[...page.html.matchAll(/<details class="entry"[^>]*>(.*?)<\/details>/gs)];
    assert.equal(entries.length,original.length);
    entries.forEach((q,i)=>{
      const source=original[i][1];
      assert.equal(q.answer,source.slice(source.indexOf('<article>')));
      assert.equal(q.label,source.match(/<span>(.*?)<\/span>/)[1].replace(/\s+/g,' ').trim().replace(/&amp;/g,'&'));
      assert.ok(q.id&&q.marks&&q.title);
    });
    const content=entries.map(q=>q.answer).concat(refs).join('');
    for(const pattern of [/<article>/g,/<svg\b/g,/<figure>/g,/<table\b/g,/class="(?:classification|classTree|flow)"/g]){
      assert.equal((content.match(pattern)||[]).length,(page.html.match(pattern)||[]).length,page.file+' '+pattern);
    }
  }
});
test('Shock alternatives include every block, preserving original first and OR labels',async()=>{
  const [c]=parsePage((await inputs).pages[0]);
  const laqs=c.questions.filter(q=>q.type==='LAQ');
  assert.match(laqs[0].title,/Hypovolaemic/);assert.match(laqs[1].title,/Septic shock/);
  assert.match(laqs[1].label,/OR/);
  assert.match(laqs[0].answer,/Management/i);
});
test('new directory entries are discovered and unknown markup fails closed',async()=>{
  const input=await inputs;
  const page=input.pages[1];
  const copy={...page,file:'paper2/new.html',html:page.html.replace(/class="chapter" id="[^"]+"/,'class="chapter" id="new"').replaceAll('data-question-id="','data-question-id="new-')};
  const r=compile({...input,pages:[...input.pages,copy]});
  assert.equal(r.catalog.chapters.at(-1).id,'new');
  for(const extra of ['<script>bad()</script>','<div onclick="bad()">','<a href="javascript:bad()">','<details>']){
    assert.throws(()=>parsePage({...page,html:page.html.replace('<article>','<article>'+extra)}));
  }
  assert.throws(()=>parsePage({...page,html:page.html.replace('class="entry"','class="moved"')}));
});
test('SVG pattern fills preserve local diagram detail and exclude external paints',async()=>{
  const page=(await inputs).pages[0];
  const parse=svg=>parsePage({...page,html:page.html.replace('<article>','<article>'+svg)});
  const svg='<svg><defs><pattern id="net" width="9" height="9" patternUnits="userSpaceOnUse"><path d="M0 0H9V9H0Z"/></pattern></defs><rect fill="url(#net)"/></svg>';
  assert.ok(parse(svg)[0].questions[0].answer.includes(svg));
  for(const value of ['https://example.org/#net','data:text/plain,abc','#net) url(another']){
    assert.throws(()=>parse(svg.replace('#net',value)),/Unexpected paint/);
  }
  assert.throws(()=>parse(svg.replace('userSpaceOnUse','other')),/Unsupported attribute/);
});
