// Retire the former offline reader. Never cache identities or answer responses.
// Wait for old tabs to close so unsaved ink is not interrupted.
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const name of await caches.keys()){
    if(name==='mbbs-reading-pages-v1'||/^mbbs-shell-(v\d+|[a-f0-9]{16})$/.test(name))
      await caches.delete(name);
  }
  await self.clients.claim();
})()));
