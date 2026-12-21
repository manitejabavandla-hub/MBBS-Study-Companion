// Build injects the exact shell revision and immutable reading URLs. Only
// activate a complete shell. An open older reader can finish on its edition.
const shellName='mbbs-shell-'+release.version;
const pageName='mbbs-reading-pages-v1';
const url=file=>new URL(file==='index.html'?'./':file,self.registration.scope).href;
const allowed=new Set(release.shell.map(url));
const currentPages=new Set(release.pages.map(url));
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const shell=await caches.open(shellName);
  await shell.addAll([...allowed].map(href=>new Request(href,{cache:'reload'})));
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const name of await caches.keys()){
    if(name!==shellName&&/^mbbs-shell-(v\d+|[a-f0-9]{16})$/.test(name))await caches.delete(name);
  }
  const pages=await caches.open(pageName);
  for(const req of await pages.keys()){
    if(!currentPages.has(req.url))await pages.delete(req);
  }
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  const target=req.url===url('./index.html')?url('./'):req.url;
  if(!allowed.has(target))return;
  e.respondWith((async()=>{
    const cache=await caches.open(shellName);
    return await cache.match(target)||fetch(req);
  })());
});
// Verify that the active worker has this edition and the full offline shell.
self.addEventListener('message',event=>{
  const assets=event.data?.checkPaper,port=event.ports?.[0];
  if(!port||!Array.isArray(assets)||!assets.length)return;
  event.waitUntil((async()=>{
    try{
      if(!assets.every(asset=>release.pages.includes(asset)))return port.postMessage(false);
      const shell=await caches.open(shellName);
      for(const href of allowed)if(!await shell.match(href))return port.postMessage(false);
      port.postMessage(true);
    }catch{port.postMessage(false)}
  })());
});
