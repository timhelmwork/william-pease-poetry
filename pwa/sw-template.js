const PREFIX='pease-poetry-'+self.registration.scope+'-';
const VERSION='__VERSION__';
const CACHE=PREFIX+VERSION;
const FILES=__FILES__;
const base=self.registration.scope;
const index=new URL('index.html',base).href;
const fresh=url=>{const u=new URL(url);u.searchParams.set('__pease_fresh',Date.now().toString());return u.href;};
// Install a complete, matching snapshot before replacing the previous offline copy.
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  try {
    const responses=await Promise.all(FILES.map(async name=>{
      const url=new URL(name,base).href;
      const response=await fetch(fresh(url),{cache:'no-store'});
      if(!response.ok)throw new Error('Incomplete publication: '+name);
      if(name==='release.json'&&(await response.clone().json()).version!==VERSION)throw new Error('Release mismatch');
      if(name==='index.html'&&!(await response.clone().text()).includes('name="pease-release" content="'+VERSION+'"'))throw new Error('Page mismatch');
      return [url,response];
    }));
    await Promise.all(responses.map(([url,response])=>cache.put(url,response)));
    await self.skipWaiting();
  } catch(error){await caches.delete(CACHE);throw error;}
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  await self.clients.claim();
  for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==CACHE)await caches.delete(key);
})()));
self.addEventListener('fetch',event=>{
  const r=event.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==self.location.origin||!u.href.startsWith(base))return;
  if(r.mode==='navigate'&&(u.pathname===new URL(base).pathname||u.pathname===new URL(index).pathname)){
    event.respondWith((async()=>{
      try{const response=await fetch(fresh(r.url),{cache:'no-store'});if(response.ok)return response;}
      catch{}
      const saved=await caches.match(index,{cacheName:CACHE});
      if(!saved)return Response.error();
      const body=(await saved.text()).replace('<body','<body data-offline-copy="true"');
      return new Response(body,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
    })());return;
  }
  const clean=new URL(u);clean.search='';clean.hash='';
  if(clean.href===new URL('release.json',base).href){event.respondWith(fetch(r,{cache:'no-store'}));return;}
  if(!FILES.some(p=>new URL(p,base).href===clean.href))return;
  event.respondWith((async()=>{
    try{const response=await fetch(r,{cache:'no-store'});if(response.ok)return response;}catch{}
    return (await caches.match(clean.href,{cacheName:CACHE}))||Response.error();
  })());
});
