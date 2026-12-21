const cacheName = 'mbbs-shell-v5';
const shell = ['./','./index.html','./app.css','./app.js','./manifest.webmanifest','./icon.svg','./180.png','./192.png','./512.png'];
const scope = self.registration.scope;
const allowed = new Set(shell.map(path => new URL(path,scope).href));
self.addEventListener('install', event => event.waitUntil(
  caches.open(cacheName).then(cache => cache.addAll(shell))
));
self.addEventListener('activate', event => event.waitUntil((async () => {
  // CacheStorage is shared by the origin; remove only older app shell caches.
  await Promise.all(['mbbs-shell-v1','mbbs-shell-v2','mbbs-shell-v3','mbbs-shell-v4']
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
