const cacheName = 'mbbs-shell-v9';
const shell = ['./','./index.html','./app.css','./app.js','./study.js','./review.js','./activity.js','./exam.js','./sync.js','./assistant.js','./today.js','./study.webp','./questions-data.js','./manifest.webmanifest','./icon.svg','./180.png','./192.png','./512.png'];
const scope = self.registration.scope;
const allowed = new Set(shell.map(path => new URL(path,scope).href));
self.addEventListener('install', event => event.waitUntil(
  caches.open(cacheName).then(cache => cache.addAll(shell))
));
self.addEventListener('activate', event => event.waitUntil((async () => {
  // CacheStorage is shared by the origin; remove only older app shell caches.
  await Promise.all(['mbbs-shell-v1','mbbs-shell-v2','mbbs-shell-v3','mbbs-shell-v4','mbbs-shell-v5','mbbs-shell-v6','mbbs-shell-v7','mbbs-shell-v8']
    .map(key => caches.delete(key)));
  // The first installed worker should control the already-open app, too.
  await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || !allowed.has(req.url)) return;
  event.respondWith(fetch(req).catch(async () => {
    const cache = await caches.open(cacheName);
    return await cache.match(req) || Response.error();
  }));
});
self.addEventListener('notificationclick',event=>{
  if(event.notification.tag!=='mbbs-review')return;
  event.notification.close();
  event.waitUntil((async()=>{
    const url=new URL('./#review',scope).href;
    const windows=await self.clients.matchAll({type:'window'});
    const app=windows.find(client=>client.url.startsWith(scope));
    if(!app)return self.clients.openWindow(url);
    await app.focus();
    app.postMessage('review');
  })());
});
