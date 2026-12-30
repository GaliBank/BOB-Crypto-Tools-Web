const CACHE='bob-web-4.2.0';
const FILES=['./','./index.html','./styles.css?v=4.2','./api.js?v=4.2','./app.js?v=4.2','./core.js?v=4.2','./manifest.webmanifest','./assets/bob-hero.jpg','./assets/icon-192.png','./assets/icon-512.png','./assets/icon-180.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('bob-web-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;
 if(e.request.mode==='navigate'){e.respondWith(fetch(e.request).catch(()=>caches.match('./index.html')));return}
 if(!FILES.some(p=>new URL(p,self.registration.scope).href===e.request.url))return;
 e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)));
});
