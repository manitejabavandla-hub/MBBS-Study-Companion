const cacheName = 'mbbs-shell-v3';
const shell = ['./','./index.html','./app.css','./app.js','./manifest.webmanifest','./icon.svg','./180.png','./192.png','./512.png'];
const scope = self.registration.scope;
const allowed = new Set(shell.map(path => new URL(path,scope).href));
self.addEventListener('install', event => event.waitUntil(
  caches.open(cacheName).then(cache => cache.addAll(shell))
));
self.addEventListener('activate', event => event.waitUntil(Promise.all([caches.delete('mbbs-shell-v1'),caches.delete('mbbs-shell-v2')])));
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || !allowed.has(req.url)) return;
  event.respondWith(fetch(req).catch(async () => {
    const cache = await caches.open(cacheName);
    return await cache.match(req) || Response.error();
  }));
});
