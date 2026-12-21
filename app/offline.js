// Whole-paper downloads reuse the reader's content-addressed page cache.
const transfers=new Map();
const paperFiles=paper=>catalog.chapters.filter(c=>c.paper===paper).flatMap(c=>c.groups.map(g=>({c,g})));

async function shellState(files){
  const service=navigator.serviceWorker;
  if(!service)return 'shell';
  let timer,channel,finished=false;
  const timeout=new Promise(resolve=>{timer=setTimeout(()=>resolve('shell'),7000)});
  const verify=async()=>{
    const registration=await service.ready;
    if(finished||!registration.active)return 'shell';
    // A previous release may not understand checkPaper. Never force an
    // update while another tab could have an unsaved annotation.
    if(registration.waiting)return 'update';
    channel=new MessageChannel();
    const reply=new Promise(resolve=>{
      channel.port1.onmessage=e=>resolve(e.data===true?'ready':'shell');
    });
    registration.active.postMessage({checkPaper:files.map(({g})=>g.asset)},[channel.port2]);
    const result=await reply;
    return registration.waiting?'update':result;
  };
  try{return await Promise.race([timeout,verify()])}
  catch{return 'shell'}
  finally{finished=true;clearTimeout(timer);channel?.port1.close()}
}
async function verifiedPage(cache,g){
  const response=await cache.match(g.asset);
  if(!response?.ok)return false;
  const bytes=await response.arrayBuffer();
  const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
  const digest=Array.from(hash.slice(0,8),x=>x.toString(16).padStart(2,'0')).join('');
  return g.asset.endsWith('-'+digest+'.json');
}
async function inspectPaper(cache,files){
  const missing=[];
  for(const file of files)if(!await verifiedPage(cache,file.g))missing.push(file);
  return missing;
}
async function downloadPaper(paper,job){
  const files=paperFiles(paper);
  const cache=await caches.open(pageCache);
  const pending=await inspectPaper(cache,files);
  let count=files.length-pending.length;
  const progress=()=>job.display('Saving '+count+' of '+files.length+' sections…');
  progress();
  async function worker(){
    while(pending.length&&!job.cancelled&&!job.failed){
      const {c,g}=pending.shift();
      try{
        // A cached memory copy is insufficient after browser storage eviction.
        if(readyPages.has(g.asset)||!pages.has(g.asset)){
          await cache.delete(g.asset);
          if(readyPages.has(g.asset)){pages.delete(g.asset);readyPages.delete(g.asset)}
        }
        await loadPage(c,g);
        if(!await verifiedPage(cache,g))throw Error('Could not verify saved file');
        count++;progress();
      }catch{job.failed=true}
    }
  }
  await Promise.all([worker(),worker(),worker()]);
  if(job.cancelled)return 'paused';
  if(job.failed||(await inspectPaper(cache,files)).length)return 'partial';
  return await shellState(files);
}
function paperControl(paper){
  const container=el('div','','download');
  const label=el('span','Checking downloads…'),button=el('button','Download');
  label.setAttribute('role','status');
  container.append(label,button);
  const files=paperFiles(paper);
  let generation=0;
  function state(key){
    button.disabled=false;
    const messages={
      ready:['Available offline','Check again'],
      new:['Save all of '+paperName(paper)+' on this device','Download'],
      partial:['Download incomplete. Check connection and storage.','Retry'],
      continue:['Some sections are saved. Download the rest.','Continue'],
      paused:['Paused. Saved sections are kept.','Resume'],
      update:['Update downloaded. Close all MBBS Companion tabs and the app, then reopen to check your paper.','Check again'],
      shell:['Notes saved. Close all MBBS Companion tabs and the app, then reopen online to finish setup.','Check again'],
      unavailable:['Offline storage unavailable. Check browser settings.','Retry']
    };
    [label.textContent,button.textContent]=messages[key];
    container.dataset.state=key;
    button.onclick=begin;
  }
  function follow(job){
    generation++;
    job.display=message=>{
      job.message=message;
      label.textContent=job.cancelled?'Pausing…':message;
      button.textContent='Pause';
      button.disabled=job.cancelled;
    };
    job.display(job.message||'Preparing download…');
    button.onclick=()=>{job.cancelled=true;job.display(job.message)};
    job.done=state;
  }
  function begin(){
    if(transfers.has(paper)){follow(transfers.get(paper));return}
    const job={};
    transfers.set(paper,job);
    follow(job);
    downloadPaper(paper,job).catch(()=>'unavailable').then(key=>{
      transfers.delete(paper);
      job.done(key);
    });
  }
  async function inspect(){
    const token=++generation;
    button.disabled=true;
    try{
      if(!navigator.serviceWorker||!globalThis.crypto?.subtle||!globalThis.caches)throw Error();
      const cache=await caches.open(pageCache);
      const missing=await inspectPaper(cache,files);
      const key=missing.length?(missing.length===files.length?'new':'continue'):
        await shellState(files);
      if(generation===token)state(key);
    }catch{if(generation===token)state('unavailable')}
  }
  const job=transfers.get(paper);
  if(job)follow(job);else inspect();
  return container;
}
