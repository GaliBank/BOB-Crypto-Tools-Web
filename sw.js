const CACHE='bob-web-4.3.2-helius1';
const FILES=['./','./index.html','./styles.css?v=4.3.2','./security-config.js?v=4.3.2','./api.js?v=4.3.2-helius1','./app.js?v=4.3.2','./core.js?v=4.3.2','./manifest.webmanifest','./assets/bob-hero.jpg','./assets/icon-192.png','./assets/icon-512.png','./assets/icon-180.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('bob-web-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;
 if(e.request.mode==='navigate'){e.respondWith(fetch(e.request).catch(()=>caches.match('./index.html')));return}
 if(!FILES.some(p=>new URL(p,self.registration.scope).href===e.request.url))return;
 if(new URL(e.request.url).pathname.endsWith('/security-config.js')){e.respondWith(fetch(e.request,{cache:'no-store'}).then(async r=>{if(r.ok){const c=await caches.open(CACHE);await c.put(e.request,r.clone());return r}return await caches.match(e.request)||r}).catch(()=>caches.match(e.request)));return}
 e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)));
});
