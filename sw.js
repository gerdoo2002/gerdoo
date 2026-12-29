const CACHE='gerdoo-v4';
const ASSETS=['./','./index.html','./style.css?v=4','./app.js?v=4','./manifest.webmanifest','./assets/icon.png',...Array.from({length:3},(_,i)=>'./assets/person-'+i+'.webp'),...Array.from({length:2},(_,i)=>'./assets/guide-'+i+'.webp'),...Array.from({length:2},(_,i)=>'./assets/city-'+i+'.webp'),...Array.from({length:8},(_,i)=>'./assets/place-'+i+'.webp')];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE&&(k.startsWith('gerdou-')||k.startsWith('gerdoo-'))).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;
 if(e.request.mode==='navigate'){e.respondWith(fetch(e.request).catch(()=>caches.match('./index.html')));return}
 e.respondWith(caches.match(e.request).then(cached=>cached||fetch(e.request).then(response=>{if(response.ok){const cloned=response.clone();caches.open(CACHE).then(c=>c.put(e.request,cloned))}return response})));
});
