// Personal ink is a separate browser record per stable question. Only the
// displayed DOM is decorated. The cached category and author HTML stay intact.
const inkKey=uid=>'mbbs-ink-v1-'+uid;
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
  marking=on;
  $('markBar').hidden=!on;
  $('pen').setAttribute('aria-pressed',on);
  $('markHelp').textContent='Tap a line or select text.';
  $('useText').hidden=true;
}
function resetNotes(){
  showMarking(false);
  $('pen').hidden=true;
  for(const id of ['noteSheet','backupSheet','markList'])if($(id).open)$(id).close();
  editor=null;selectionBeforeTap=null;strokeId=null;
}
function attachNotes(){
  $('pen').hidden=false;
  for(const node of active.nodes)decorate(node);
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
  for(const id of ['pen','useText']){
    $(id).onpointerdown=()=>{selectionBeforeTap=selectedRange()};
    $(id).onmousedown=e=>{if(selectionBeforeTap)e.preventDefault()};
    $(id).onclick=()=>{
      const selected=selectionBeforeTap||selectedRange();
      selectionBeforeTap=null;
      if(selected)markRange(selected);
      else showMarking(!marking);
    };
  }
  $('stopMarking').onclick=()=>showMarking(false);
  document.addEventListener('selectionchange',()=>{
    if(!active||$('noteSheet').open||$('markList').open)return;
    const selected=selectedRange();
    $('useText').hidden=!selected;
    $('markBar').hidden=!marking&&!selected;
    $('markHelp').textContent=selected?'Selected text':'Tap a line or select text.';
  });
  view.onclick=e=>{
    if(!active||e.target.closest('a,button,svg')||selectedRange())return;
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
    if(active&&e.key?.startsWith('mbbs-ink-v1-'))for(const n of active.nodes)if(inkKey(n.dataset.uid)===e.key)decorate(n);
  });
}

// The portable file only contains ink records. Never import arbitrary storage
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
  return {format:backupFormat,entries};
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
  return {added,kept,unavailable,changes};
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
  $('backups').onclick=()=>{clear();sheet.showModal()};
  $('closeBackup').onclick=()=>sheet.close();
  sheet.onclose=clear;
  $('exportNotes').onclick=()=>{
    clear();
    try{
      const data=backupData();
      if(!data.entries.length){status.textContent='No annotations to back up yet.';return}
      const blob=new Blob([JSON.stringify(data)],{type:'application/json'});
      if(blob.size>maxBackup){status.textContent='Backup exceeds the 12 MB file limit.';return}
      const a=el('a');
      a.download='MBBS-annotations-'+new Date().toISOString().slice(0,10)+'.json';
      a.href=URL.createObjectURL(blob);
      sheet.append(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(a.href),60000);
      status.textContent='Check your downloads or save the file to Files.';
    }catch{status.textContent='Could not create a backup. Check browser storage access.'}
  };
  $('pickBackup').onclick=()=>{clear();file.click()};
  file.onchange=async()=>{
    const selected=file.files[0],ticket=sequence;
    if(!selected)return;
    if(selected.size>maxBackup){status.textContent='Choose a backup up to 12 MB.';return}
    try{
      const text=await selected.text();
      if(ticket!==sequence)return;
      plan=restorePlan(JSON.parse(text));
      status.textContent=plan.added+' new · '+plan.kept+' already here · '+plan.unavailable+
        ' for unavailable questions. Existing notes stay unchanged.';
      restore.hidden=!plan.added;
    }catch{
      if(ticket===sequence)status.textContent='Cannot read this backup or your local notes. Nothing changed.';
    }
  };
  restore.onclick=()=>{
    if(!plan)return;
    const saved=applyRestore(plan);
    status.textContent=saved===plan.added?'Restored '+saved+' annotations.':
      'Restored '+saved+' of '+plan.added+'. Check available space or changes in other tabs, then choose the file again.';
    plan=null;restore.hidden=true;
    for(const node of active.nodes)decorate(node);
    showList();
  };
}
