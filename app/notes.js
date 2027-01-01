// Personal ink is a separate browser record per stable question. Only the
// displayed DOM is decorated. The cached category and author HTML stay intact.
const inkKey=uid=>globalThis.readerPrefix+'ink-v1-'+uid;
const styles=['under','yellow','noteOnly'];
let marking=false,selectionBeforeTap=null,editor=null,strokeId=null;
function annotations(uid){
  try{
    const data=JSON.parse(localStorage.getItem(inkKey(uid))||'[]');
    if(Array.isArray(data)&&data.every(n=>n&&typeof n.id==='string'&&typeof n.quote==='string'&&n.quote&&
        typeof n.body==='string'&&styles.includes(n.style)&&Number.isInteger(n.start)&&Array.isArray(n.lines)))return data;
  }catch{}
  return null;
}
function storeMark(uid,mark,remove=false){
  const records=annotations(uid);
  if(!records)return 'Could not read your annotations. Check storage access.';
  const i=records.findIndex(n=>n.id===mark.id);
  if(records[i]?.version!==mark.version)return 'This note changed in another tab. Reopen it to edit the latest version.';
  if(remove){
    if(i<0)return 'This note is no longer available.';
    records.splice(i,1);
  }else{
    if(mark.style==='noteOnly'&&!mark.body.trim()&&!mark.lines.length)return 'Write a note or choose a mark style.';
    const next={...mark,version:crypto.randomUUID()};
    if(i<0)records.push(next);else records[i]=next;
  }
  try{localStorage.setItem(inkKey(uid),JSON.stringify(records));return ''}
  catch{return 'Not saved. Check free space and browser storage settings.'}
}
// Exact text plus short context follows edits above the passage. An ambiguous
// quotation stays in My notes instead of being assigned to a different line.
function locate(text,n){
  const end=n.start+n.quote.length;
  if(text.slice(n.start,end)===n.quote&&text.slice(Math.max(0,n.start-24),n.start)===n.left&&text.slice(end,end+24)===n.right)return n.start;
  const first=text.indexOf(n.quote);
  if(first<0||text.indexOf(n.quote,first+1)<0)return first;
  const context=n.left+n.quote+n.right,at=text.indexOf(context);
  return at>=0&&text.indexOf(context,at+1)<0?at+n.left.length:-1;
}
function makeMark(text,start,end){
  const quote=text.slice(start,end).trim();
  if(!quote||quote.length>4000)return null;
  start=text.indexOf(quote,start);end=start+quote.length;
  return {id:crypto.randomUUID(),start,quote,left:text.slice(Math.max(0,start-24),start),right:text.slice(end,end+24),
    style:'under',body:'',lines:[]};
}
function decorate(node){
  for(const span of node.querySelectorAll('[data-personal]')){
    const parent=span.parentNode;
    span.replaceWith(...span.childNodes);parent.normalize();
  }
  const items=annotations(node.dataset.uid);
  if(!items?.length)return;
  const text=node.textContent;
  for(const item of items){
    const start=locate(text,item);
    if(start<0)continue;
    const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);
    const ranges=[];
    let pos=0;
    for(let t=walker.nextNode();t;t=walker.nextNode()){
      const a=Math.max(start-pos,0),b=Math.min(start+item.quote.length-pos,t.length);
      if(a<b&&t.data.slice(a,b).trim()&&!t.parentElement.closest('svg,a,[data-personal]'))ranges.push({t,a,b});
      pos+=t.length;
      if(pos>=start+item.quote.length)break;
    }
    let span;
    for(const {t,a,b} of ranges){
      if(b<t.length)t.splitText(b);
      const selected=a?t.splitText(a):t;
      span=el('span','',item.style);span.dataset.personal=item.id;
      selected.replaceWith(span);span.append(selected);
    }
    if(span&&(item.body||item.lines.length))span.dataset.margin='true';
  }
}
function locateOverlap(text,items,selection){
  return items.find(n=>{
    const start=locate(text,n);
    return start>=0&&start<selection.start+selection.quote.length&&selection.start<start+n.quote.length;
  });
}
function showMarking(on){
  if(on&&pageInk.opened)pageInk.close();
  marking=on;
  $('markBar').hidden=!on;
  $('pen').setAttribute('aria-pressed',on);
  $('markHelp').textContent='Tap a line or select text.';
  $('useText').hidden=true;
}
function resetNotes(){
  pageInk.reset();
  showMarking(false);
  $('pen').hidden=true;
  for(const id of ['noteSheet','backupSheet','markList'])if($(id).open)$(id).close();
  editor=null;selectionBeforeTap=null;strokeId=null;
}
function attachNotes(){
  $('pen').hidden=false;
  for(const node of active.nodes)decorate(node);
  pageInk.attach();
}
function selectedRange(){
  const selection=document.getSelection?.();
  if(!selection?.rangeCount||selection.isCollapsed||!active)return null;
  const range=selection.getRangeAt(0);
  const node=active.nodes.find(n=>n.contains(range.startContainer)&&n.contains(range.endContainer));
  if(!node)return null;
  return {node,range:range.cloneRange()};
}
function markRange({node,range}){
  const prefix=range.cloneRange();
  prefix.selectNodeContents(node);
  prefix.setEnd(range.startContainer,range.startOffset);
  const start=prefix.toString().length;
  const text=node.textContent;
  const next=makeMark(text,start,start+range.toString().length);
  if(!next||!Array.from(node.querySelectorAll('article')).some(a=>range.intersectsNode(a))||
    Array.from(node.querySelectorAll('svg,a')).some(a=>range.intersectsNode(a))){
    showMarking(true);
    $('markHelp').textContent='Choose answer text only, up to 4,000 characters.';
    return;
  }
  const overlap=locateOverlap(text,annotations(node.dataset.uid)||[],next);
  document.getSelection()?.removeAllRanges();
  showMarking(marking);
  selectionBeforeTap=null;
  openMark(node,overlap||next);
}
function chooseStyle(style){
  editor.mark.style=style;
  for(const key of styles)$(key).setAttribute('aria-pressed',style===key);
  $('quote').className=style;
}
function showPad(open){
  $('inkBox').hidden=!open;
  $('handwriting').textContent=open?'Hide handwriting':editor.mark.lines.length?'View handwriting':'Add handwriting';
  $('handwriting').setAttribute('aria-expanded',open);
  if(open)paintPad();
}
function openMark(node,mark){
  editor={node,mark:{...mark,lines:mark.lines.map(line=>line.slice())}};
  strokeId=null;
  $('quote').textContent=mark.quote;
  $('margin').value=mark.body;
  $('deleteMark').hidden=!mark.version;
  $('noteError').textContent='';
  chooseStyle(mark.style);
  showPad(!!mark.lines.length);
  $('noteSheet').showModal();
}
function saveMark(remove){
  const {node,mark}=editor;
  mark.body=$('margin').value.trim();
  const error=storeMark(node.dataset.uid,mark,remove);
  if(error){$('noteError').textContent=error;return}
  $('noteSheet').close();
  decorate(node);
  pageInk.reload();
  if($('markList').open)showList();
  else if(marking)$('markHelp').textContent=remove?'Annotation deleted.':'Saved. Tap another line or finish.';
}
function showList(){
  const list=$('marks');
  $('scope').textContent=active.c.title+' · '+active.group.type+'s';
  list.replaceChildren();
  for(const node of active.nodes){
    const records=annotations(node.dataset.uid);
    if(!records){list.append(el('p','Could not read personal notes.'));continue}
    for(const mark of records){
      const item=el('div','','savedMark');
      const edit=el('button','Edit'),jump=el('button','Find passage');
      const quote=el('blockquote',mark.quote,mark.style);
      item.append(quote);
      if(mark.body)item.append(el('p',mark.body));
      if(mark.lines.length)item.append(el('small','Includes handwriting'));
      const actions=el('div','','sheetFoot');
      edit.onclick=()=>openMark(node,mark);
      const span=Array.from(node.querySelectorAll('[data-personal]')).find(s=>s.dataset.personal===mark.id);
      if(!span){jump.textContent='Source changed';jump.disabled=true}
      jump.onclick=()=>{$('markList').close();span.scrollIntoView({block:'center'})};
      actions.append(edit,jump);item.append(actions);list.append(item);
    }
  }
  if(!list.childElementCount)list.append(el('p','Tap a line in the answer to add your first annotation.'));
  if(!$('markList').open)$('markList').showModal();
}

function inkPoint(e){
  const pad=$('ink'),box=pad.getBoundingClientRect();
  return [Math.round((e.clientX-box.left)*pad.width/box.width),Math.round((e.clientY-box.top)*pad.height/box.height)];
}
function drawLine(line,from=2){
  const ctx=$('ink').getContext('2d');
  ctx.strokeStyle='#174b9b';ctx.lineWidth=5;ctx.lineCap=ctx.lineJoin='round';
  ctx.beginPath();ctx.moveTo(line[from-2],line[from-1]);
  if(line.length===2)ctx.lineTo(line[0]+.1,line[1]);
  for(let i=from;i<line.length;i+=2)ctx.lineTo(line[i],line[i+1]);
  ctx.stroke();
}
function paintPad(){
  const pad=$('ink');
  pad.getContext('2d').clearRect(0,0,pad.width,pad.height);
  for(const line of editor.mark.lines)drawLine(line);
  $('undoStroke').disabled=!editor.mark.lines.length;
}
function initNotes(){
  initBackup();
  pageInk.init();
  for(const id of ['pen','useText']){
    $(id).onpointerdown=()=>{selectionBeforeTap=selectedRange()};
    $(id).onmousedown=e=>{if(selectionBeforeTap)e.preventDefault()};
    $(id).onclick=()=>{
      if(pageInk.opened)pageInk.close();
      const selected=selectionBeforeTap||selectedRange();
      selectionBeforeTap=null;
      if(selected)markRange(selected);
      else showMarking(!marking);
    };
  }
  $('stopMarking').onclick=()=>showMarking(false);
  document.addEventListener('selectionchange',()=>{
    if(!active||pageInk.opened||$('noteSheet').open||$('markList').open)return;
    const selected=selectedRange();
    $('useText').hidden=!selected;
    $('markBar').hidden=!marking&&!selected;
    $('markHelp').textContent=selected?'Selected text':'Tap a line or select text.';
  });
  view.onclick=e=>{
    if(!active||pageInk.opened||e.target.closest('a,button,svg')||selectedRange())return;
    const node=e.target.closest('.question');
    if(!node)return;
    const id=e.target.closest('[data-personal]')?.dataset.personal;
    if(id){
      const mark=annotations(node.dataset.uid)?.find(n=>n.id===id);
      if(mark)openMark(node,mark);
      return;
    }
    if(!marking)return;
    const block=e.target.closest('li,p,h3,h4,td,th,.ask,.node,.root,.trunk,.flow>div,aside,figcaption');
    if(!block){$('markHelp').textContent='Tap a bullet, heading or paragraph.';return}
    const range=document.createRange();range.selectNodeContents(block);
    markRange({node,range});
  };
  $('myNotes').onclick=showList;
  $('closeList').onclick=()=>$('markList').close();
  for(const style of styles)$(style).onclick=()=>chooseStyle(style);
  $('saveMark').onclick=()=>saveMark(false);
  $('cancelMark').onclick=()=>$('noteSheet').close();
  $('deleteMark').onclick=()=>{if(confirm('Delete this annotation and its handwriting?'))saveMark(true)};
  $('handwriting').onclick=()=>showPad($('inkBox').hidden);
  const pad=$('ink');
  pad.onpointerdown=e=>{
    if(strokeId!==null||e.button!==0)return;
    pad.setPointerCapture(e.pointerId);
    strokeId=e.pointerId;
    const line=inkPoint(e);
    editor.mark.lines.push(line);drawLine(line);
    $('undoStroke').disabled=false;
  };
  pad.onpointermove=e=>{
    if(e.pointerId!==strokeId)return;
    const line=editor.mark.lines.at(-1),from=line.length;
    const events=e.getCoalescedEvents?.();
    for(const event of events?.length?events:[e]){
      const [x,y]=inkPoint(event);
      if(Math.abs(line.at(-2)-x)+Math.abs(line.at(-1)-y)>=2)line.push(x,y);
    }
    if(line.length>from)drawLine(line,from);
  };
  pad.onlostpointercapture=pad.onpointerup=pad.onpointercancel=e=>{if(strokeId===e.pointerId)strokeId=null};
  $('undoStroke').onclick=()=>{strokeId=null;editor.mark.lines.pop();paintPad()};
  addEventListener('storage',e=>{
    if(active&&e.key?.startsWith(globalThis.readerPrefix+'ink-v1-'))for(const n of active.nodes)if(inkKey(n.dataset.uid)===e.key){decorate(n);pageInk.reload()}
  });
}

// Local snapshots and older imports only contain ink records. Never import arbitrary storage
// keys or markup. Existing IDs win even when versions differ across devices.
const backupFormat='mbbs-annotations-v1',maxBackup=12*1024*1024;
function validInk(n){
  const uuid=v=>typeof v==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(v);
  const str=(v,max)=>typeof v==='string'&&v.length<=max;
  return n&&uuid(n.id)&&uuid(n.version)&&styles.includes(n.style)&&
    Number.isSafeInteger(n.start)&&n.start>=0&&str(n.quote,4000)&&n.quote.trim()&&
    str(n.left,24)&&str(n.right,24)&&str(n.body,2400)&&Array.isArray(n.lines)&&
    n.lines.every(line=>Array.isArray(line)&&line.length>=2&&line.length%2===0&&line.every(Number.isSafeInteger))&&
    (n.style!=='noteOnly'||n.body.trim()||n.lines.length);
}
function backupData(){
  const entries=[],prefix=inkKey('');
  for(let i=0;i<localStorage.length;i++){
    const key=localStorage.key(i);
    if(!key?.startsWith(prefix))continue;
    const uid=key.slice(prefix.length),marks=annotations(uid);
    if(!marks?.every(validInk))throw Error('Unreadable annotations');
    if(marks.length)entries.push({uid,marks});
  }
  const freehand=pageInk.backup();
  return {format:backupFormat,entries,...(freehand.length?{freehand}:{})};
}
function restorePlan(data){
  if(data?.format!==backupFormat||!Array.isArray(data.entries))throw Error('Unexpected file');
  const known=new Set(catalog.chapters.flatMap(c=>c.groups.flatMap(g=>g.ids)));
  const seen=new Set(),changes=[];
  let added=0,kept=0,unavailable=0;
  for(const entry of data.entries){
    const {uid,marks}=entry||{};
    if(typeof uid!=='string'||!/^[-\w]{1,240}$/.test(uid)||seen.has(uid)||
       !Array.isArray(marks)||!marks.every(validInk))throw Error('Invalid question or annotation');
    seen.add(uid);
    if(!known.has(uid)){unavailable+=marks.length;continue}
    const before=localStorage.getItem(inkKey(uid)),local=annotations(uid);
    if(!local)throw Error('Unreadable local notes');
    const ids=new Set(local.map(n=>n.id)),count=local.length;
    for(const {id,version,start,quote,left,right,style,body,lines} of marks){
      if(ids.has(id)){kept++;continue}
      ids.add(id);
      local.push({id,version,start,quote,left,right,style,body,lines});
      added++;
    }
    if(local.length>count)changes.push({key:inkKey(uid),before,value:JSON.stringify(local),count:local.length-count});
  }
  const freehand=data.freehand===undefined?{added:0,kept:0,unavailable:0,changes:[]}:pageInk.plan(data.freehand,known);
  return {added:added+freehand.added,kept:kept+freehand.kept,unavailable:unavailable+freehand.unavailable,changes:[...changes,...freehand.changes]};
}
function applyRestore(plan){
  let saved=0;
  for(const {key,before,value,count} of plan.changes){
    try{
      if(localStorage.getItem(key)!==before)break;
      localStorage.setItem(key,value);
      saved+=count;
    }catch{break}
  }
  return saved;
}
function initBackup(){
  const sheet=$('backupSheet'),file=$('backupFile'),status=$('backupStatus'),restore=$('restoreNotes');
  let plan,sequence=0;
  function clear(){
    plan=null;sequence++;file.value='';status.textContent='';restore.hidden=true;
  }
  const copyKey=globalThis.readerPrefix+'annotation-recovery-v1';
  function refresh(){
    try{
      const exists=localStorage.getItem(copyKey)!==null;
      $('loadLocal').hidden=$('removeLocal').hidden=!exists;
      $('saveLocal').textContent=exists?'Update saved copy':'Save in this app';
    }catch{status.textContent='Browser storage is unavailable.'}
  }
  function review(text){
    plan=restorePlan(JSON.parse(text));
    status.textContent=plan.added+' new · '+plan.kept+' already here · '+plan.unavailable+
      ' for unavailable questions. Existing notes stay unchanged.';
    restore.hidden=!plan.added;
  }
  $('backups').onclick=()=>{clear();refresh();sheet.showModal()};
  $('closeBackup').onclick=()=>sheet.close();
  sheet.onclose=clear;
  $('saveLocal').onclick=()=>{
    clear();
    try{
      const data=backupData();
      if(!data.entries.length&&!data.freehand?.length){status.textContent='No annotations to back up yet.';return}
      const text=JSON.stringify(data);
      if(new TextEncoder().encode(text).length>maxBackup)throw Error();
      if(localStorage.getItem(copyKey)!==null&&!confirm('Replace your recovery copy with the annotations currently in this browser?'))return;
      localStorage.setItem(copyKey,text);
      status.textContent='Recovery copy saved in this browser.';
      refresh();
    }catch{status.textContent='Could not save a recovery copy. Check storage space. Your annotations are unchanged.'}
  };
  $('loadLocal').onclick=()=>{
    clear();
    try{review(localStorage.getItem(copyKey))}
    catch{status.textContent='Could not read the recovery copy. Nothing changed.'}
  };
  $('removeLocal').onclick=()=>{
    clear();
    if(!confirm('Delete only the recovery copy? Your current annotations will stay.'))return;
    try{
      localStorage.removeItem(copyKey);
      status.textContent='Recovery copy deleted. Current annotations kept.';
      refresh();
    }catch{status.textContent='Could not delete the recovery copy.'}
  };
  $('pickBackup').onclick=()=>{clear();file.click()};
  file.onchange=async()=>{
    const selected=file.files[0],ticket=sequence;
    if(!selected)return;
    if(selected.size>maxBackup){status.textContent='Choose a backup up to 12 MB.';return}
    try{
      const text=await selected.text();
      if(ticket!==sequence)return;
      review(text);
    }catch{
      if(ticket===sequence)status.textContent='Cannot read this backup or your local notes. Nothing changed.';
    }
  };
  restore.onclick=()=>{
    if(!plan)return;
    const saved=applyRestore(plan);
    status.textContent=saved===plan.added?'Restored '+saved+' annotations.':
      'Restored '+saved+' of '+plan.added+'. Check available space or changes in other tabs, then review the copy again.';
    plan=null;restore.hidden=true;
    for(const node of active.nodes)decorate(node);
    pageInk.reload();
    showList();
  };
}


// Direct page ink is deliberately distinct from selection-based annotations.
// Coordinates are tied to the question's rendered edition and geometry; never
// stretch a handwritten mark onto a different line after text reflows.
const pageInk=(()=>{
  const format='mbbs-page-ink-v1',maxPoints=4000,maxStrokes=500,maxRecord=1500000;
  const colors=['blue','red','green','graphite','gold'];
  const palette={blue:'#2367c7',red:'#d03e52',green:'#148668',graphite:'var(--pen)',gold:'#e6b800'};
  const prefix=()=>{
    const scope=document.querySelector('meta[name="reader-scope"]')?.content;
    if(scope===undefined&&!globalThis.readerScope)return format+'-';
    if(!/^[a-f0-9]{64}$/.test(scope)||scope!==globalThis.readerScope)throw Error('Invalid reading account');
    return 'mbbs-account-'+scope+'-page-ink-v1-';
  };
  const key=uid=>prefix()+uid;
  const uuid=v=>typeof v==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(v);
  const validLayout=v=>typeof v==='string'&&v.length<=400&&/^pages\/[a-zA-Z0-9-]+-[a-f0-9]{16}\.json\|[1-9]\d{0,5}\|[1-9]\d{0,5}\|\d+(?:\.\d+)?\|(?:standard|hand|fallback)\|\d{1,10}$/.test(v);
  const validOpacity=v=>Number.isInteger(v)&&v>=10&&v<=100;
  const validStroke=s=>s&&(s.opacity===undefined||validOpacity(s.opacity))&&uuid(s.id)&&['pen','highlight'].includes(s.tool)&&colors.includes(s.color)&&
    Number.isInteger(s.width)&&(s.tool==='pen'?s.width>=1&&s.width<=12:s.width>=8&&s.width<=40)&&Array.isArray(s.points)&&s.points.length>=2&&
    s.points.length<=maxPoints*2&&s.points.length%2===0&&s.points.every(p=>Number.isFinite(p)&&p>=0&&p<=200000);
  function validRecords(records){
    if(!Array.isArray(records)||records.length>30)return false;
    const layouts=new Set(),ids=new Set();
    let count=0;
    for(const r of records){
      if(!r||!validLayout(r.layout)||layouts.has(r.layout)||!Array.isArray(r.strokes))return false;
      layouts.add(r.layout);
      for(const s of r.strokes){
        if(!validStroke(s)||ids.has(s.id)||++count>maxStrokes)return false;
        ids.add(s.id);
      }
    }
    return true;
  }
  function decode(raw){
    if(raw===null)return [];
    if(raw.length>maxRecord)throw Error('Ink storage limit');
    const r=JSON.parse(raw);
    if(!validRecords(r))throw Error('Invalid page ink');
    return r;
  }
  function read(uid){return decode(localStorage.getItem(key(uid)))}
  const svg=tag=>document.createElementNS('http://www.w3.org/2000/svg',tag);
  let opened=false,tool='pen',gesture=null,frame=0,layoutFrame=0,observer=null;
  const ranges={pen:[1,12],highlight:[8,40],erase:[4,52]};
  const brushes={pen:{color:'blue',width:4,opacity:100},highlight:{color:'gold',width:24,opacity:32},erase:{width:22}};
  let input='all';
  const preferenceKey=()=>prefix().replace(/page-ink-v1-$/,'draw-preferences-v1');
  function readPreferences(){
    try{
      const p=JSON.parse(localStorage.getItem(preferenceKey())||'null');
      if(!p)return;
      if(['all','pen','touch'].includes(p.input))input=p.input;
      for(const t of Object.keys(brushes)){
        const b=p.brushes?.[t],r=ranges[t];
        if(Number.isInteger(b?.width)&&b.width>=r[0]&&b.width<=r[1])brushes[t].width=b.width;
        if(t!=='erase'&&validOpacity(b?.opacity))brushes[t].opacity=b.opacity;
        if(t!=='erase'&&colors.includes(b?.color))brushes[t].color=b.color;
      }
    }catch{}
  }
  function savePreferences(){try{localStorage.setItem(preferenceKey(),JSON.stringify({input,brushes}))}catch{}}
  function acceptsPointer(type,mode){
    return mode==='pen'?type==='pen':mode==='touch'?type==='touch'||type==='mouse':type==='pen'||type==='touch'||type==='mouse';
  }
  function settings(open){
    $('drawSettings').hidden=!open||tool==='scroll';
    for(const t of ['pen','highlight','erase'])$('draw'+t[0].toUpperCase()+t.slice(1)).setAttribute('aria-expanded',open&&t===tool);
  }
  function updatePreview(){
    if(!brushes[tool])return;
    const b=brushes[tool],r=ranges[tool],erasing=tool==='erase';
    $('lineOption').hidden=$('opacityOption').hidden=erasing;
    if(!erasing){$('inkOpacity').value=b.opacity;$('opacityValue').textContent=b.opacity+'%'}
    $('drawWidth').min=r[0];$('drawWidth').max=r[1];$('drawWidth').value=b.width;
    $('drawWidth').setAttribute('aria-label',erasing?'Eraser diameter':tool==='pen'?'Pen width':'Highlighter width');
    $('drawWidth').setAttribute('aria-valuetext',b.width+' pixels');
    $('drawSizeValue').textContent=b.width+' px';
    $('drawToolName').textContent=tool==='pen'?'Pen':erasing?'Eraser':'Highlighter';
    $('drawSample').setAttribute('stroke',palette[b.color]||'none');
    $('drawSample').setAttribute('stroke-width',b.width);
    $('drawSample').setAttribute('opacity',erasing?'0':String(b.opacity/100));
    $('drawPoint').setAttribute('r',b.width/2);
    $('drawPoint').setAttribute('fill','none');$('drawPoint').setAttribute('stroke','currentColor');
    $('drawPoint').setAttribute('stroke-width','1.5');$('drawPoint').setAttribute('opacity',erasing?'1':'0');
    $('drawSwatches').hidden=erasing;$('eraseHint').hidden=!erasing;
    for(const swatch of $('drawSwatches').querySelectorAll('[data-ink-color]'))swatch.setAttribute('aria-pressed',swatch.dataset.inkColor===b.color);
  }
  const layers=new Map(),undo=[],redo=[];
  let message='';
  const ui=()=>Boolean($('drawBar'));
  const ended=()=>document.documentElement?.dataset?.ended!==undefined;
  function pathData(points){
    const [x,y]=points;
    if(points.length===2)return 'M'+x+' '+y+'l.01 0';
    // Midpoint quadratic smoothing, with a final segment to the real endpoint.
    let d='M'+x+' '+y;
    for(let i=2;i<points.length-2;i+=2)d+='Q'+points[i]+' '+points[i+1]+' '+(points[i]+points[i+2])/2+' '+(points[i+1]+points[i+3])/2;
    return d+'L'+points.at(-2)+' '+points.at(-1);
  }
  function path(stroke){
    const p=svg('path');
    p.setAttribute('d',pathData(stroke.points));
    p.setAttribute('fill','none');p.setAttribute('stroke',palette[stroke.color]);
    p.setAttribute('stroke-width',stroke.width);p.setAttribute('stroke-linecap','round');p.setAttribute('stroke-linejoin','round');
    p.setAttribute('opacity',String((stroke.opacity??(stroke.tool==='highlight'?32:100))/100));
    return p;
  }
  function status(){
    if(!ui()||ended())return;
    let elsewhere=0;
    for(const entry of layers.values())elsewhere+=entry.other||0;
    const hint=message||(elsewhere?elsewhere+' stroke(s) saved at another page size or edition. Return to that layout to see them.':
      tool==='scroll'?'Scroll and use links normally. Ink remains visible.':input==='pen'?'Stylus only: touch and palm ignored. Use Scroll to move around.':input==='touch'?'Finger or mouse drawing. Use Scroll to move around.':'Pencil, finger or mouse. Use Scroll to move around.');
    if($('drawStatus').textContent!==hint)$('drawStatus').textContent=hint;
    $('drawRedo').disabled=!redo.length;
    $('drawUndo').disabled=!undo.length;
    $('draw').setAttribute('aria-pressed',opened);
    $('draw').dataset.hiddenInk=elsewhere?'true':'false';
    $('draw').title=elsewhere?'Page drawing – some ink is saved in another layout':'Draw directly on answers';
  }
  function layout(layer,box){
    const css=getComputedStyle(layer.node);
    const markers=Array.from(layer.node.querySelectorAll('[data-margin="true"]')).map(n=>n.dataset.personal).join('|');
    // The revision, font and margin decorations are part of the layout identity.
    // Hash potentially long marker IDs rather than storing any medical text.
    let hash=2166136261;
    for(const c of markers)hash=Math.imul(hash^c.charCodeAt(0),16777619);
    const asset=layer.node.dataset.points?active.group.asset.replace('pages/','pages/points-'):active.group.asset;
    return [asset,Math.round(box.width),Math.round(box.height),css.fontSize.replace('px',''),
      document.body.classList.contains('standard')?'standard':document.fonts?.check('700 24px Notes')===false?'fallback':'hand',hash>>>0].join('|');
  }
  function createLayer(node){
    const surface=svg('svg');
    surface.setAttribute('class','pageInk');surface.setAttribute('aria-hidden','true');
    surface.setAttribute('preserveAspectRatio','none');
    node.append(surface);
    const entry={node,surface,layout:'',raw:null,records:[],other:0};
    layers.set(node,entry);observer?.observe(node);
    return entry;
  }
  function refresh(entry,force=false){
    if(ended()||!active)return;
    const box=entry.surface.getBoundingClientRect();
    if(!box.width||!box.height)return;
    const id=layout(entry,box);
    let raw,records;
    try{raw=localStorage.getItem(key(entry.node.dataset.uid));records=decode(raw)}
    catch{message='Page ink could not be read. Existing data is unchanged.';status();return}
    if(!force&&id===entry.layout&&raw===entry.raw)return;
    entry.layout=id;entry.raw=raw;entry.records=records;
    entry.surface.setAttribute('viewBox','0 0 '+Math.round(box.width)+' '+Math.round(box.height));
    const current=records.find(r=>r.layout===id)?.strokes||[];
    entry.other=records.reduce((n,r)=>n+(r.layout===id?0:r.strokes.length),0);
    entry.surface.replaceChildren(...current.map(path));
    status();
  }
  function schedulePaint(){
    if(frame)return;
    frame=requestAnimationFrame(()=>{
      frame=0;
      const g=gesture;
      if(ended()||!g)return;
      if(g.preview)g.preview.setAttribute('d',pathData(g.stroke.points));
      else for(const i of g.erasePreview)g.entry.surface.children[i]?.style.setProperty('visibility','hidden');
      g.erasePreview.clear();
    });
  }
  function scheduleLayout(){
    if(layoutFrame)return;
    layoutFrame=requestAnimationFrame(()=>{
      layoutFrame=0;
      if(ended()||gesture)return;
      for(const entry of layers.values())refresh(entry);
    });
  }
  function attach(){
    if(!ui())return;
    $('draw').hidden=false;
    // Only create SVGs for saved drawings in ordinary reading mode.
    for(const node of active.nodes){
      try{if(read(node.dataset.uid).length)refresh(createLayer(node))}
      catch{message='Some saved page ink could not be read.'}
    }
    status();
  }
  function cancel(){
    if(!gesture)return;
    const g=gesture;gesture=null;
    g.preview?.remove();
    if(g.entry.surface.hasPointerCapture?.(g.pointer))g.entry.surface.releasePointerCapture(g.pointer);
    refresh(g.entry,true);
  }
  function setTool(next,showSettings=false){
    cancel();tool=next;message='';
    view.classList.toggle('drawingPage',opened&&tool!=='scroll');
    for(const t of ['pen','highlight','erase','scroll'])$('draw'+t[0].toUpperCase()+t.slice(1)).setAttribute('aria-pressed',t===tool);
    settings(showSettings);updatePreview();status();
  }
  function close(){
    cancel();opened=false;settings(false);view.classList.toggle('drawingPage',false);
    $('drawBar').hidden=true;status();
  }
  function open(){
    if(!active||ended())return;
    if(opened){close();return}
    showMarking(false);document.getSelection?.()?.removeAllRanges();
    readPreferences();$('drawInput').value=input;opened=true;$('drawBar').hidden=false;
    for(const node of active.nodes)if(!layers.has(node))refresh(createLayer(node));
    setTool('pen');
  }
  function reset(){
    if(!ui())return;
    close();observer?.disconnect();layers.clear();redo.length=undo.length=0;message='';
    $('draw').hidden=true;
  }
  function commit(entry,records){
    const uid=entry.node.dataset.uid,old=entry.raw;
    const raw=JSON.stringify(records.filter(r=>r.strokes.length));
    try{
      if(!validRecords(records)||raw.length>maxRecord)throw Error('Ink storage limit');
      if(ended()||localStorage.getItem(key(uid))!==old)throw Error('Ink changed in another tab');
      if(raw==='[]')localStorage.removeItem(key(uid));else localStorage.setItem(key(uid),raw);
      redo.length=0;undo.push({entry,before:old,after:raw==='[]'?null:raw});if(undo.length>20)undo.shift();
      message='';refresh(entry,true);
    }catch{message='Ink not saved. Storage may be full or another tab changed it. Your earlier strokes are unchanged.';refresh(entry,true);status()}
  }
  function replay(source,target){
    cancel();
    const action=source.pop();if(!action)return;
    try{
      const k=key(action.entry.node.dataset.uid);
      if(ended()||localStorage.getItem(k)!==action.after)throw Error('Changed');
      if(action.before===null)localStorage.removeItem(k);else localStorage.setItem(k,action.before);
      target.push({entry:action.entry,before:action.after,after:action.before});
      message='';refresh(action.entry,true);
    }catch{message='Cannot restore: ink changed in another tab or storage is unavailable.';refresh(action.entry,true)}
    status();
  }
  const clamp=(n,max)=>Math.round(Math.max(0,Math.min(max,n))*2)/2;
  function point(g,e){
    return [clamp(e.clientX-g.box.left,g.box.width),clamp(e.clientY-g.box.top,g.box.height)];
  }
  function hit(points,x,y,r){
    for(let i=0;i<points.length;i+=2){
      const ax=points[Math.max(0,i-2)],ay=points[Math.max(1,i-1)],bx=points[i],by=points[i+1];
      const dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy;
      const t=l?Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/l)):0;
      if((x-ax-t*dx)**2+(y-ay-t*dy)**2<=r*r)return true;
    }
    return false;
  }
  function bounds(stroke){
    let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
    for(let i=0;i<stroke.points.length;i+=2){
      const x=stroke.points[i],y=stroke.points[i+1];
      left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
    }
    return {left,right,top,bottom};
  }
  function sample(g,e){
    const [x,y]=point(g,e);
    if(g.stroke){
      const p=g.stroke.points;
      if(g.straight){p.splice(2,2,x,y);return}
      if(p.length<maxPoints*2&&(!p.length||Math.hypot(x-p.at(-2),y-p.at(-1))>=.7))p.push(x,y);
    }else{
      const current=g.entry.records.find(r=>r.layout===g.entry.layout)?.strokes||[];
      const last=g.last||[x,y],steps=Math.max(1,Math.min(100,Math.ceil(Math.hypot(x-last[0],y-last[1])/6)));
      for(let i=0;i<current.length;i++){
        const s=current[i];if(g.erased.has(s.id))continue;
        const b=g.bounds[i],r=g.eraserRadius+s.width/2;
        if(Math.max(x,last[0])+r<b.left||Math.min(x,last[0])-r>b.right||
           Math.max(y,last[1])+r<b.top||Math.min(y,last[1])-r>b.bottom)continue;
        for(let j=1;j<=steps;j++)if(hit(s.points,last[0]+(x-last[0])*j/steps,last[1]+(y-last[1])*j/steps,r)){
          g.erased.add(s.id);g.erasePreview.add(i);break;
        }
      }
      g.last=[x,y];
    }
  }
  function down(e){
    if(!opened||tool==='scroll'||gesture||ended()||e.button!==0||e.isPrimary===false||!acceptsPointer(e.pointerType,input))return;
    const node=e.target.closest('.question'),entry=layers.get(node);
    if(!entry||e.target!==entry.surface)return;
    e.preventDefault();e.stopPropagation();settings(false);refresh(entry);
    if(!entry.layout)return;
    try{entry.surface.setPointerCapture(e.pointerId)}catch{return}
    const g={entry,pointer:e.pointerId,box:entry.surface.getBoundingClientRect(),erased:new Set(),erasePreview:new Set(),layout:entry.layout};
    if(tool!=='erase'){
      g.straight=$('straightInk').checked;
      g.stroke={id:crypto.randomUUID(),tool,opacity:brushes[tool].opacity,color:brushes[tool].color,width:brushes[tool].width,points:[]};
      g.stroke.points.push(...point(g,e));g.preview=path(g.stroke);entry.surface.append(g.preview);
    }else{
      g.eraserRadius=brushes.erase.width/2;
      g.bounds=(entry.records.find(r=>r.layout===entry.layout)?.strokes||[]).map(bounds);
      sample(g,e);
    }
    gesture=g;
    schedulePaint();
  }
  function move(e){
    const g=gesture;if(!g||e.pointerId!==g.pointer)return;
    e.preventDefault();
    const events=e.getCoalescedEvents?.();for(const event of events?.length?events:[e])sample(g,event);
    schedulePaint();
  }
  function up(e){
    const g=gesture;if(!g||e.pointerId!==g.pointer)return;
    e.preventDefault();sample(g,e);gesture=null;
    g.preview?.remove();
    if(g.entry.surface.hasPointerCapture?.(g.pointer))g.entry.surface.releasePointerCapture(g.pointer);
    const box=g.entry.surface.getBoundingClientRect();
    if(layout(g.entry,box)!==g.layout){message='Page layout changed during drawing. Please try again.';refresh(g.entry,true);return}
    const records=g.entry.records.map(r=>({layout:r.layout,strokes:r.strokes.slice()}));
    let r=records.find(r=>r.layout===g.layout);
    if(g.stroke){if(!r){r={layout:g.layout,strokes:[]};records.push(r)}r.strokes.push(g.stroke)}
    else if(r&&g.erased.size)r.strokes=r.strokes.filter(s=>!g.erased.has(s.id));
    else{refresh(g.entry,true);return}
    commit(g.entry,records);
  }
  function init(){
    if(!ui())return;
    if(typeof ResizeObserver==='function')observer=new ResizeObserver(()=>{
      if(gesture&&layout(gesture.entry,gesture.entry.surface.getBoundingClientRect())!==gesture.layout)cancel();
      scheduleLayout();
    });
    $('draw').onclick=open;$('drawDone').onclick=close;$('drawUndo').onclick=()=>replay(undo,redo);
    $('drawRedo').onclick=()=>replay(redo,undo);
    for(const t of ['pen','highlight','erase','scroll'])$('draw'+t[0].toUpperCase()+t.slice(1)).onclick=()=>setTool(t,t!=='scroll'&&(t!==tool||$('drawSettings').hidden));
    $('drawSettingsDone').onclick=()=>settings(false);
    $('drawInput').onchange=()=>{if(['all','pen','touch'].includes($('drawInput').value)){cancel();input=$('drawInput').value;savePreferences();message='';status()}};
    $('drawWidth').oninput=()=>{if(!brushes[tool])return;const n=Number($('drawWidth').value),r=ranges[tool];if(Number.isInteger(n)&&n>=r[0]&&n<=r[1]){brushes[tool].width=n;updatePreview()}};
    $('inkOpacity').oninput=()=>{
      const value=Number($('inkOpacity').value);
      if(brushes[tool]&&tool!=='erase'&&validOpacity(value)){brushes[tool].opacity=value;updatePreview()}
    };
    $('inkOpacity').onchange=()=>savePreferences();
    $('drawWidth').onchange=()=>savePreferences();
    for(const swatch of $('drawSwatches').querySelectorAll('[data-ink-color]'))swatch.onclick=()=>{if(brushes[tool]&&tool!=='erase'&&colors.includes(swatch.dataset.inkColor)){brushes[tool].color=swatch.dataset.inkColor;updatePreview();savePreferences()}};
    view.addEventListener('pointerdown',down);view.addEventListener('pointermove',move);
    view.addEventListener('pointerup',up);
    for(const type of ['pointercancel','lostpointercapture'])view.addEventListener(type,e=>{if(gesture?.pointer===e.pointerId)cancel()});
    addEventListener('resize',()=>{cancel();scheduleLayout()});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&opened&&!document.querySelector('dialog[open]'))close()});
    // The original storage-event handler remains installed; this one only reads
    // page-ink records belonging to the current account.
    if(typeof window!=='undefined')window.addEventListener('storage',e=>{
      if(!active||ended())return;
      try{
        const p=prefix();if(!e.key?.startsWith(p))return;
        const node=active.nodes.find(n=>key(n.dataset.uid)===e.key);if(!node)return;
        if(gesture?.entry.node===node)cancel();
        refresh(layers.get(node)||createLayer(node),true);
      }catch{}
    });
  }
  function backup(){
    const entries=[];
    for(let i=0;i<localStorage.length;i++){
      const k=localStorage.key(i);if(!k?.startsWith(prefix()))continue;
      const records=decode(localStorage.getItem(k));
      if(records.some(r=>r.strokes.length))entries.push({uid:k.slice(prefix().length),records});
    }
    return entries;
  }
  function plan(entries,known){
    if(!Array.isArray(entries))throw Error('Invalid page ink backup');
    const seen=new Set(),changes=[];let added=0,kept=0,unavailable=0;
    for(const {uid,records} of entries){
      if(typeof uid!=='string'||!/^[-\w]{1,240}$/.test(uid)||seen.has(uid)||!validRecords(records))throw Error('Invalid drawing');
      seen.add(uid);
      const count=records.reduce((n,r)=>n+r.strokes.length,0);
      if(!known.has(uid)){unavailable+=count;continue}
      const k=key(uid),before=localStorage.getItem(k),local=decode(before),ids=new Set(local.flatMap(r=>r.strokes.map(s=>s.id)));
      let inserted=0;
      for(const record of records){
        let r=local.find(r=>r.layout===record.layout);
        if(!r){r={layout:record.layout,strokes:[]};local.push(r)}
        for(const s of record.strokes){
          if(ids.has(s.id)){kept++;continue}
          // Copy only the supported fields, never markup or storage keys.
          const {id,tool,color,width,points}=s;
          r.strokes.push({id,tool,color,width,points,...(s.opacity===undefined?{}:{opacity:s.opacity})});ids.add(id);inserted++;
        }
      }
      const value=JSON.stringify(local);
      if(!validRecords(local)||value.length>maxRecord)throw Error('Drawing storage limit');
      if(inserted)changes.push({key:k,before,value,count:inserted});added+=inserted;
    }
    return {added,kept,unavailable,changes};
  }
  function reload(){
    if(!active)return;
    for(const node of active.nodes)try{
      if(layers.has(node)||read(node.dataset.uid).length)refresh(layers.get(node)||createLayer(node),true);
    }catch{}
  }
  return {init,attach,reset,close,reload,backup,plan,acceptsPointer,get opened(){return opened}};
})();
