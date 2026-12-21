// No signalling server. A private offer and response pair two open apps.
const marks=records('marks');
const progressLimit=512*1024;
for(const [name,set] of [['saved',saved],['done',done]]){
  for(const path of set)marks[name+'/'+path]??={value:true,updated:0};
}
function markProgress(name,path,value){
  marks[name+'/'+path]={value,updated:Date.now()};
  write('marks',JSON.stringify(marks));
  progressChanged();
}
function snapshot(){
  return JSON.stringify({format:'mbbs-study-1',marks,personal,reviews,activity,mastery});
}
function validObject(v){
  return v!==null&&typeof v==='object'&&!Array.isArray(v);
}
function requireValid(ok){
  if(!ok)throw Error('Invalid progress');
}
function validStamp(t){
  return Number.isSafeInteger(t)&&t>=0&&t<=Date.now()+300000;
}
function parseProgress(str){
  requireValid(typeof str==='string'&&str.length<=progressLimit);
  const data=JSON.parse(str);
  requireValid(data?.format==='mbbs-study-1');
  const clean={marks:{},personal:{},reviews:{}};
  for(const key of Object.keys(clean)){
    requireValid(validObject(data[key]));
    for(const [id,item] of Object.entries(data[key])){
      requireValid(validObject(item)&&validStamp(item.updated));
      const {updated}=item;
      if(key==='marks'){
        requireValid(/^(saved|done)\//.test(id)&&titles.has(id.slice(id.indexOf('/')+1))&&typeof item.value==='boolean');
        clean.marks[id]={updated,value:item.value};
      }else if(key==='personal'){
        requireValid(/^my-[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id)&&item.id===id);
        if(item.deleted===true){clean.personal[id]={id,updated,deleted:true};continue}
        const {subject,title,answer}=item;
        requireValid(subjectNames.includes(subject)&&typeof title==='string'&&title.trim()&&title.length<=400
          &&typeof answer==='string'&&answer.trim()&&answer.length<=1800);
        clean.personal[id]={id,subject,title,answer,updated};
      }else{
        requireValid(reviewIds.has(id)||Object.hasOwn(clean.personal,id));
        const {interval,day,retry}=item;
        requireValid(Number.isInteger(interval)&&interval>=0&&interval<=365);
        if(interval===0){
          requireValid(retry===updated+600000);
          clean.reviews[id]={retry,interval,updated};
        }else{
          requireValid(day===dayOf(updated)+interval);
          clean.reviews[id]={day,interval,updated};
        }
      }
    }
  }
  const days=data.activity??{};
  requireValid(validObject(days)&&Object.entries(days).every(([k,v])=>validCount(k,v)));
  clean.activity=days;
  clean.mastery={};
  const states=data.mastery??{};
  requireValid(validObject(states));
  for(const [id,entry] of Object.entries(states)){
    requireValid(cardById.has(id)&&validObject(entry)&&validStamp(entry.updated)&&examStates.includes(entry.value));
    clean.mastery[id]={value:entry.value,updated:entry.updated};
  }
  return clean;
}
function mergeProgress(incoming){
  // Validate the entire file before any mutation. Retain explicit unmarks and deletions.
  const next=parseProgress(snapshot());
  for(const key of ['marks','personal','reviews','mastery']){
    for(const [id,value] of Object.entries(incoming[key])){
      const old=next[key][id];
      if(!old||value.updated>old.updated||
        (value.updated===old.updated&&JSON.stringify(value)>JSON.stringify(old)))next[key][id]=value;
    }
  }
  for(const [id,c] of Object.entries(next.personal)){
    if(c.deleted||c.updated>next.reviews[id]?.updated)delete next.reviews[id];
  }
  for(const [key,value] of Object.entries(incoming.activity)){
    next.activity[key]=Math.max(next.activity[key]||0,value);
  }
  requireValid(JSON.stringify(next).length+40<=progressLimit);
  combineActivity(next.activity);
  write('activity',JSON.stringify(activity));
  Object.assign(mastery,next.mastery);
  write('mastery',JSON.stringify(mastery));
  if(!$('haqs').hidden)showQuestions();
  Object.assign(marks,next.marks);
  Object.assign(personal,next.personal);
  for(const id of Object.keys(reviews))delete reviews[id];
  Object.assign(reviews,next.reviews);
  for(const [key,m] of Object.entries(marks)){
    const path=key.slice(key.indexOf('/')+1);
    const set=key.startsWith('saved/')?saved:done;
    if(m.value)set.add(path);
    else set.delete(path);
  }
  for(const [key,v] of Object.entries({marks,personal,reviews,saved:[...saved],done:[...done]}))write(key,JSON.stringify(v));
  paint();
  if(!$('review').hidden&&!active&&$('editor').hidden)showDeck();
  refreshReminders();
}
$('exportData').onclick=()=>{
  const data=snapshot();
  download('mbbs-progress.json',data,'application/json');
  $('fileState').textContent=data.length>progressLimit?'Backup saved. It exceeds the 512K import limit.':'File prepared. Keep your copy private.';
};
$('importData').onclick=()=>$('progressFile').click();
$('progressFile').onchange=async event=>{
  const input=event.target;
  try{
    const file=input.files[0];
    if(!file)return;
    requireValid(file.size<=4*progressLimit);
    const incoming=parseProgress(await file.text());
    if(!confirm('Merge progress from your own file? Newer changes replace older ones, including deletions.'))return;
    mergeProgress(incoming);
    progressChanged();
    $('fileState').textContent='Progress merged on this device.';
  }catch{$('fileState').textContent='Could not import. Check the file, size, app version and device clocks.'}
  finally{input.value=''}
};
let peer=null,channel=null;
function disconnect(message='Disconnected. Progress stays on this device.'){
  const old=peer;
  peer=channel=null;
  old?.close();
  $('pairPanel').hidden=true;$('pairStep').disabled=false;
  $('host').disabled=$('join').disabled=false;
  $('pairText').value='';
  $('syncState').textContent=message;
}
function failedPair(){
  disconnect('Pairing stopped. Check Wi-Fi and both device clocks, or transfer a file.');
}
function progressChanged(){
  if(channel?.readyState!=='open')return;
  try{
    const str=snapshot();
    requireValid(str.length<=progressLimit&&channel.bufferedAmount<4*progressLimit);
    // Small UTF-8 chunks and a separate terminator keep messages below transport limits.
    const bytes=new TextEncoder().encode(str);
    for(let i=0;i<bytes.length;i+=12000)channel.send(bytes.slice(i,i+12000));
    channel.send('end');
  }catch{failedPair()}
}
function attachChannel(link){
  if(channel||link.label!=='mbbs'){link.close();return}
  channel=link;
  link.binaryType='arraybuffer';
  let pending='',decoder=new TextDecoder('utf-8',{fatal:true});
  link.onopen=()=>{
    if(channel!==link)return;
    $('pairText').value='';
    $('pairText').hidden=$('pairStep').hidden=true;
    $('instruction').textContent='Keep both apps open. Disconnect when finished.';
    $('syncState').textContent='Connected. Receiving progress…';
    progressChanged();
  };
  link.onmessage=event=>{
    if(channel!==link)return;
    try{
      if(event.data==='end'){
        const incoming=parseProgress(pending+decoder.decode());
        pending='';
        mergeProgress(incoming);
        $('syncState').textContent='Connected · Progress merged at '+new Date().toLocaleTimeString();
      }else{
        requireValid(event.data instanceof ArrayBuffer&&event.data.byteLength<=12000);
        pending+=decoder.decode(event.data,{stream:true});
        requireValid(pending.length<=progressLimit);
      }
    }catch{failedPair()}
  };
  link.onclose=link.onerror=()=>{if(channel===link)disconnect()};
}
function startPeer(){
  requireValid(typeof RTCPeerConnection==='function');
  const pc=new RTCPeerConnection({iceServers:[]});
  peer=pc;
  $('host').disabled=$('join').disabled=true;
  $('pairPanel').hidden=$('pairText').hidden=$('pairStep').hidden=false;
  pc.onconnectionstatechange=()=>{
    if(peer===pc&&pc.connectionState==='failed')failedPair();
  };
  return pc;
}
function inputStep(pc,type){
  const box=$('pairText');
  box.value='';box.readOnly=false;
  $('instruction').textContent='Paste the '+type+' from your other device. Confirm only if it is yours.';
  $('pairStep').textContent=type==='offer'?'Create response':'Connect';
  $('pairStep').onclick=async()=>{
    try{
      const encoded=box.value.trim();
      requireValid(encoded.length<=24000);
      const sdp=atob(encoded);
      if(!confirm('Share and merge your study progress with this device?'))return;
      $('pairStep').disabled=true;
      await pc.setRemoteDescription({type,sdp});
      if(peer!==pc)return;
      if(type==='offer')await localStep(pc,await pc.createAnswer());
      else{
        box.value='';
        $('instruction').textContent='Connecting…';
        box.hidden=$('pairStep').hidden=true;
      }
    }catch{if(peer===pc)failedPair()}
    finally{$('pairStep').disabled=false}
  };
}
async function localStep(pc,description){
  $('instruction').textContent='Preparing private pairing text…';
  $('pairStep').disabled=true;
  await pc.setLocalDescription(description);
  if(pc.iceGatheringState!=='complete'){
    await new Promise(resolve=>{
      const timer=setTimeout(resolve,5000);
      pc.onicegatheringstatechange=()=>{
        if(pc.iceGatheringState==='complete'){clearTimeout(timer);resolve()}
      };
    });
  }
  if(peer!==pc)return;
  const box=$('pairText'),isOffer=description.type==='offer';
  requireValid(pc.localDescription.sdp.includes('a=candidate:'));
  box.value=btoa(pc.localDescription.sdp);box.readOnly=true;
  $('instruction').textContent=isOffer?'Copy this offer to “Join a device” on your other device. Then continue.':'Copy this answer back to your first device. Leave this page open.';
  $('pairStep').textContent='I copied the offer';
  $('pairStep').disabled=false;
  $('pairStep').hidden=!isOffer;
  $('pairStep').onclick=()=>inputStep(pc,'answer');
  box.select();
}
$('host').onclick=async()=>{
  let pc;
  try{
    pc=startPeer();
    attachChannel(pc.createDataChannel('mbbs'));
    await localStep(pc,await pc.createOffer());
  }catch{if(!pc||peer===pc)failedPair()}
};
$('join').onclick=()=>{
  try{
    const pc=startPeer();
    pc.ondatachannel=e=>{if(peer===pc)attachChannel(e.channel)};
    $('pairStep').disabled=false;
    inputStep(pc,'offer');
  }catch{failedPair()}
};
$('disconnect').onclick=()=>disconnect();
addEventListener('pagehide',()=>{if(peer)disconnect()});
