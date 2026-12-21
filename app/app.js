const papers = [
  [
    ['theory.html','Surgery theory · Shock & blood transfusion'],
    ['nutrition.html','Nutrition and acid–base balance'],
    ['misc.html','Miscellaneous'],
    ['wounds.html','Wound healing and care'],
    ['infections.html','Surgical infections'],
    ['ulcer.html','Ulcers'],
    ['arteries.html','Arterial diseases'],
    ['veins.html','Venous diseases'],
    ['lymph.html','Lymphatics'],
    ['skin.html','Skin tumours'],
    ['burns.html','Burns and skin grafting'],
    ['neoplasms.html','Neoplasms'],
    ['surgery.html','Surgery overview']
  ],
  ['thyroid:Thyroid surgery','parathyroid:Parathyroid & adrenals','breast:Breast surgery',
   'uppergi:Oesophagus and stomach','intestine:Small and large intestine',
   'obstruction:Intestinal obstruction','appendix:Appendix','rectum:Rectum and anal canal']
    .map(item => {
      const [slug,title] = item.split(':');
      return ['paper2/'+slug+'.html',title];
    })
];
const entries = papers.flat();
const titles = new Map(entries);
const $ = id => document.getElementById(id);
const route = path => '#read/'+path;
const source = path => '../'+path+(path==='theory.html'?'#paper1':'');
function read(key){
  try {return localStorage.getItem('mbbs-'+key)}
  catch {$('warning').hidden=false}
}
function write(key,value){
  try {localStorage.setItem('mbbs-'+key,value)}
  catch {$('warning').hidden=false}
}
function restore(key){
  try {
    const data=JSON.parse(read(key));
    if(Array.isArray(data)) return new Set(data.filter(path=>titles.has(path)));
  } catch {}
  return new Set();
}
const saved=restore('saved'), done=restore('done');
let filter=0, recent=read('recent');
function toggle(list,path){
  if(list.has(path)) list.delete(path);
  else list.add(path);
  const key=list===saved?'saved':'done';
  write(key,JSON.stringify([...list]));
  globalThis.markProgress?.(key,path,list.has(path));
}
function element(tag,label){
  const node=document.createElement(tag);
  node.textContent=label;
  return node;
}
function paint(){
  const box=$('library');
  box.replaceChildren();
  $('meter').max=entries.length;
  $('meter').value=done.size;
  $('status').textContent=done.size+' of '+entries.length+' sections completed';
  if(titles.has(recent)){
    $('resume').hidden=false;
    $('resume').href=route(recent);
    $('resume').textContent='Resume · '+titles.get(recent)+' →';
  }
  const query=$('search').value.trim().toLowerCase();
  const paperChoice=$('paper').value;
  let matches=0;
  $('clear').hidden=!query&&filter===0&&(!paperChoice||paperChoice==='all');
  document.querySelectorAll('.paper-filter button:not(#clear)').forEach((button,i)=>{
    button.setAttribute('aria-pressed',filter===i);
    button.onclick=()=>{filter=i;paint()};
  });
  papers.forEach((paper,i)=>{
    if(paperChoice&&paperChoice!=='all'&&paperChoice!==String(i+1)) return;
    const grid=element('div','');
    grid.className='grid';
    paper.forEach(([path,title],j)=>{
      if(filter===1&&!saved.has(path)||filter===2&&!done.has(path)) return;
      if(!(title+' '+path).toLowerCase().includes(query)) return;
      matches++;
      const card=element('article','');
      const link=element('a',title);
      link.href=route(path);
      card.append(element('span',String(j+1).padStart(2,'0')),link);
      for(const [list,label] of [[saved,'Bookmark'],[done,'Completed']]){
        const b=element('button',list===done?'✓':saved.has(path)?'★':'☆');
        b.setAttribute('aria-label',label+' '+title);
        b.setAttribute('aria-pressed',list.has(path));
        b.onclick=()=>{toggle(list,path);paint()};
        card.append(b);
      }
      grid.append(card);
    });
    if(grid.children.length) box.append(element('h2',i?'Paper II':'Paper I'),grid);
  });
  $('results').textContent=matches+' of '+entries.length+' sections shown';
  if(!matches) box.append(element('p',query?'No matching sections.':filter===1?'No saved sections match these filters.':filter===2?'No completed sections match these filters.':'No sections match these filters.'));
}
function render(){
  const question=location.hash.startsWith('#answer/') && globalThis.examQuestions?.find(q=>q.id===location.hash.slice(8));
  const path=question?question.path:location.hash.startsWith('#read/')?location.hash.slice(6):'';
  const idx=entries.findIndex(([p])=>p===path);
  $('page').replaceChildren();
  $('home').hidden=idx>=0;
  $('reader').hidden=idx<0;
  if(idx<0){paint();return}
  $('back').href=question?(globalThis.answerOrigin||'#haqs'):'#home';
  $('back').textContent=question?({'#today':'‹ Today','#review':'‹ Cards','#tools':'‹ Tools'}[$('back').hash]||'‹ HAQs'):'‹ Chapters';
  const title=titles.get(path);
  $('title').textContent=title;
  $('original').href=source(path);
  for(const [id,n] of [['prev',idx-1],['next',idx+1]]){
    if(entries[n]) $(id).href=route(entries[n][0]);
    else $(id).removeAttribute('href');
  }
  function update(){
    $('finish').textContent=done.has(path)?'✓ Completed':'Mark complete';
    $('finish').setAttribute('aria-pressed',done.has(path));
    $('bookmark').textContent=saved.has(path)?'★ Saved':'☆ Save';
    $('bookmark').setAttribute('aria-pressed',saved.has(path));
  }
  update();
  $('finish').onclick=()=>{toggle(done,path);update()};
  $('bookmark').onclick=()=>{toggle(saved,path);update()};
  function unavailable(){
    const retry=element('button','Retry');
    retry.onclick=render;
    $('page').replaceChildren(element('p','Chapter unavailable. Check your connection and retry.'),retry);
  }
  if(!navigator.onLine){unavailable();return}
  const frame=element('iframe','');
  frame.title=title;
  frame.src=source(path);
  frame.onload=()=>{
    if(!frame.isConnected) return;
    const doc=frame.contentDocument;
    if(!doc?.querySelector('h1')){unavailable();return}
    if(question){
      const target=doc.querySelectorAll('details.entry')[question.position];
      const heading=target?.querySelector('summary')?.textContent.replace(/\s+/g,' ').trim();
      if(!heading?.endsWith(question.title)){unavailable();return}
      for(let el=target;el;el=el.parentElement) if(el.tagName==='DETAILS') el.open=true;
      target.scrollIntoView();
    }
    recent=path;
    write('recent',path);
    write('recentQuestion',question?question.id:'');
    doc.addEventListener('click',event=>{
      const a=event.target.closest('a[href]');
      if(!a||a.getAttribute('href').startsWith('#')) return;
      event.preventDefault();
      if(a.getAttribute('href')==='./#cards'){location.hash='#review';return}
      const dest=entries.find(([p])=>new URL('../'+p,location.href).pathname===a.pathname);
      if(dest&&dest[0]!==path) location.hash=route(dest[0]);
      else if(dest) frame.contentWindow.location.hash=a.hash;
      else if(a.protocol==='https:'||a.protocol==='http:') window.open(a.href,'_blank','noopener');
    });
  };
  $('page').append(frame);
}
function theme(dark){
  document.body.classList.toggle('dark',dark);
  $('theme').setAttribute('aria-label',dark?'Light mode':'Dark mode');
  $('theme').title=dark?'Light mode':'Dark mode';
  document.querySelector?.('meta[name="theme-color"]')?.setAttribute('content',dark?'#101114':'#f5f5f7');
}
theme(read('theme')==='dark'||(!read('theme')&&globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches));
$('theme').onclick=()=>{
  const dark=!document.body.classList.contains('dark');
  theme(dark);
  write('theme',dark?'dark':'light');
};
$('search').oninput=paint;
$('paper').onchange=paint;
$('clear').onclick=()=>{
  $('search').value='';
  $('paper').value='all';
  filter=0;
  paint();
  $('search').focus();
};
addEventListener('hashchange',render);
render();
if('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(()=>{
  $('warning').hidden=false;
  $('warning').textContent='Offline start unavailable. Keep your connection active.';
});
