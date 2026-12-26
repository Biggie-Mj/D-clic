const cache='declic-clairiere-33c9cd1cccf1'
const files=[...Array.from({length:7},(_,i)=>'./scene'+i+'.webp'),'./originaux.bin','./','./index.html','./manifest.webmanifest','./192.png','./512.png','./180.png','./icon.svg']
self.addEventListener('install',e=>e.waitUntil(caches.open(cache).then(async c=>{for(const path of files)await c.add(new Request(path,{cache:'reload'}))}).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('declic-clairiere-')&&k!==cache).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return
 e.respondWith(caches.open(cache).then(async c=>(await c.match(e.request,{ignoreSearch:true}))||fetch(e.request)))
})
