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
  for(const id of ['noteSheet','markList'])if($(id).open)$(id).close();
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
