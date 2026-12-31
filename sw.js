// Static/offline app shell for independent public HTTPS hosting.
// Never cache personal data: records live solely in browser localStorage.
const BASE=new URL('./',self.registration.scope);
const PREFIX='fitness-shell:'+BASE.pathname+':';
const CACHE=PREFIX+'v1.0.1-release';
const assets=['index.html','Fitness.html','fitness.webmanifest','icon.png'].map(p=>new URL(p,BASE).href);
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 await cache.addAll(assets);
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==CACHE)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url);
 if(req.method!=='GET'||u.origin!==BASE.origin||!u.pathname.startsWith(BASE.pathname))return;
 const relative=u.pathname.slice(BASE.pathname.length);
 if(req.mode==='navigate'&&['','index.html','Fitness.html'].includes(relative)){
  event.respondWith((async()=>{
   try{const response=await fetch(req);if(response.ok&&!response.redirected)return response;}catch{}
   const cache=await caches.open(CACHE);return await cache.match(new URL(relative==='Fitness.html'?'Fitness.html':'index.html',BASE).href)||Response.error();
  })());return;
 }
 if(assets.includes(u.href))event.respondWith((async()=>{const cache=await caches.open(CACHE);return await cache.match(req)||fetch(req)})());
});
