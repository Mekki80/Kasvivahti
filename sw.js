const CACHE = 'kasvivahti-v16';
const ROOT = new URL('./', self.location.href);
const FILES = ['./','./index.html','./push-client.js?v=1.2','./plant-library-data.js','./plant-library.js','./plant-care.js','./environment-rules.js','./environment.js','./plant-health.js','./plant-identify.js?v=1.0.2','./push-server/src/care-rules.js','./push-server/src/learning-rules.js','./push-server/src/backup-rules.js?v=1.2','./cloud-backup.js?v=1.1','./push-server/src/garden-rules.js?v=1.2','./garden-data.js?v=1.2','./garden.js?v=1.2','./dashboard-rules.js?v=1.3','./dashboard.js?v=1.4','./botanical.css?v=1.6','./plant-art.js?v=1.6','./botanical.js?v=1.6','./manifest.webmanifest','./icon-192.png','./icon-512.png'].map(x=>new URL(x,ROOT).href);
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate', e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('kasvivahti-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch', e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(ROOT.href)) return;
 if(e.request.mode==='navigate') { e.respondWith(fetch(e.request).catch(()=>caches.open(CACHE).then(c=>c.match(new URL('./index.html',ROOT).href)))); return; }
 if(FILES.includes(e.request.url)) e.respondWith(fetch(e.request).then(async r=>{if(r.ok){const c=await caches.open(CACHE);await c.put(e.request,r.clone());}return r;}).catch(()=>caches.match(e.request)));
});

self.addEventListener('push',e=>{
 let d={};try{d=e.data?.json()||{};}catch{}
 e.waitUntil(self.registration.showNotification(d.title||'Kasvivahti',{body:d.body||'Avaa Kasvivahti ja tarkista kasvien hoitotarpeet.',icon:new URL('./icon-192.png',ROOT).href,tag:d.tag||'kasvivahti-reminder',data:{url:ROOT.href}}));
});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil((async()=>{const list=await self.clients.matchAll({type:'window',includeUncontrolled:true});const c=list.find(c=>c.url.startsWith(ROOT.href));if(c)return c.focus();return self.clients.openWindow(ROOT.href);})());});
