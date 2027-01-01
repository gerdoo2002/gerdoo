const VERSION='ffcce04047af';
const CACHE='gerdoo-v'+VERSION+'-warm1';
const ASSETS=['./gerdoo-analytics.js?v=ffcce04047af','./gerdoo-weather.css?v=ffcce04047af','./gerdoo-weather.js?v=ffcce04047af','./gerdoo-mascot.css?v=ffcce04047af','./gerdoo-mascot.js?v=ffcce04047af','./social-memories.css?v=ffcce04047af','./social-memories.js?v=ffcce04047af','./public-reviews.css?v=ffcce04047af','./public-reviews.js?v=ffcce04047af','./admin.css?v=ffcce04047af','./admin.js?v=ffcce04047af','./index.html','./style.css?v=ffcce04047af','./app.js?v=ffcce04047af','./cloud.js?v=ffcce04047af','./gerdoo-arabic-regular.woff','./gerdoo-arabic-bold.woff','./manifest.webmanifest','./gerdoo-brand-mark-v3.png','./hero-yazd.webp','./hero-ahvaz.webp','./banner-trip.webp','./banner-season.webp','./banner-guide.webp','./banner-trip-fa.webp','./banner-season-fa.webp','./banner-guide-fa.webp','./hero-yazd-fa-wide.webp','./hero-ahvaz-fa-wide.webp','./hero-yazd-fa-mobile.webp','./hero-ahvaz-fa-mobile.webp',...['yazd','ahvaz','isfahan'].flatMap(city=>['trip','season','guide'].map(kind=>'./banner-'+kind+'-'+city+'-fa.webp')),...['yazd','ahvaz','isfahan'].flatMap(city=>['en','ar'].flatMap(lang=>[...['trip','season','guide'].map(kind=>'./banner-'+kind+'-'+city+'-'+lang+'.webp'),...['wide','mobile'].map(size=>'./hero-'+city+'-'+lang+'-'+size+'.webp')])),'./hero-isfahan-fa-wide.webp','./hero-isfahan-fa-mobile.webp','./ui-profile.webp','./ui-passport-v2.webp',...['fa','en','ar'].map(lang=>'./assets/language-'+lang+'-v7.webp'),...Array.from({length:3},(_,i)=>'./assets/guide-'+i+'.webp'),...Array.from({length:3},(_,i)=>'./assets/city-'+i+'.webp'),...Array.from({length:8},(_,i)=>'./assets/place-'+i+'.webp'),...['yazd','ahvaz','isfahan'].flatMap(city=>['all','history','nature','food','shopping','hidden'].map(cat=>'./assets/sticker-'+cat+'-'+city+'.webp'))];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE&&(k.startsWith('gerdou-')||k.startsWith('gerdoo-'))).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;
 if(e.request.mode==='navigate'){
  // Static editorial pages must never replace the app's offline index.
  const path=new URL(e.request.url).pathname,scope=new URL(self.registration.scope).pathname;
  if(path!==scope&&path!==scope+'index.html')return;
  e.respondWith((async()=>{
   try{
    // Fetch the current document from the network without using the mobile HTTP cache.
    // The revision also keeps the canonical address pointed at a fresh CDN object.
    const url=new URL(e.request.url);
    url.searchParams.set('v',VERSION);
    const response=await fetch(url.href,{cache:'no-store',credentials:'same-origin'});
    if(response.ok){const cache=await caches.open(CACHE);await cache.put('./index.html',response.clone())}
    return response;
   }catch(error){const cached=await caches.match('./index.html');if(cached)return cached;throw error}
  })());return;
 }
 e.respondWith(caches.match(e.request).then(cached=>cached||fetch(e.request).then(response=>{if(response.ok){const cloned=response.clone();caches.open(CACHE).then(c=>c.put(e.request,cloned))}return response})));
});
