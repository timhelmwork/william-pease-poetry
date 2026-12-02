const PREFIX='pease-poetry-'+self.registration.scope+'-';
const CACHE=PREFIX+'__VERSION__';
const FILES=__FILES__;
self.addEventListener('install',event=>event.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll(FILES.map(p=>new Request(new URL(p,self.registration.scope),{cache:'reload'})));await self.skipWaiting();})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==CACHE)await caches.delete(key);await self.clients.claim();})()));
self.addEventListener('fetch',event=>{const r=event.request;const u=new URL(r.url);if(r.method!=='GET'||u.origin!==self.location.origin||!u.href.startsWith(self.registration.scope))return;
if(r.mode==='navigate'){event.respondWith((async()=>{try{const response=await fetch(r,{cache:'no-cache'});if(response.ok){const c=await caches.open(CACHE);await c.put(new URL('index.html',self.registration.scope),response.clone());return response;}return response;}catch{ return (await caches.match(new URL('index.html',self.registration.scope),{cacheName:CACHE}))||Response.error();}})());return;}
if(!FILES.some(p=>new URL(p,self.registration.scope).href===u.href))return;
event.respondWith((async()=>{try{const response=await fetch(r);if(response.ok){const c=await caches.open(CACHE);await c.put(r,response.clone());}return response;}catch{return (await caches.match(r,{cacheName:CACHE}))||Response.error();}})());});
