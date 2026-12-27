const prefix='ember-pact:'+self.registration.scope+':';
const cacheName=prefix+version;
const urls=new Set(files.map(path=>new URL(path,self.registration.scope).href));
const index=new URL('index.html',self.registration.scope).href;
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(cache=>cache.addAll([...urls]))));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==cacheName)await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url);
  url.hash="";
  if(e.request.mode==='navigate')url.search='';
  const key=url.href===self.registration.scope?index:url.href;
  if(!urls.has(key))return;
  e.respondWith(caches.open(cacheName).then(async cache=>(await cache.match(key))||fetch(e.request)));
});
