const cache='declic-clairiere-35c64f190c33'
const entry='./declic-4-1-0.html'
const files=[...Array.from({length:7},(_,i)=>'./scene'+i+'.webp'),'./originaux.bin','./manifest.webmanifest','./192.png','./512.png','./180.png','./icon.svg']
const root=self.registration.scope
const home=new Set([root,new URL('declic-4-0-0.html',root).href,new URL('declic-3-0-1.html',root).href,new URL('index.html',root).href,new URL(entry,root).href])
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const store=await caches.open(cache)
 // Avoid caching a previous edition from a stale CDN response for the root.
 const page=await fetch(entry,{cache:'no-store'})
 if(!page.ok||!(await page.clone().text()).includes('name="declic-build" content="4.1.0"'))throw Error('Édition indisponible')
 await store.put(entry,page)
 await store.addAll(files.map(path=>new Request(path,{cache:'reload'})))
 await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 await self.clients.claim()
 await Promise.all((await caches.keys()).filter(k=>k.startsWith('declic-clairiere-')&&k!==cache).map(k=>caches.delete(k)))
})()))
self.addEventListener('fetch',event=>{
 const req=event.request
 if(req.method!=='GET'||!req.url.startsWith(root))return
 const url=new URL(req.url)
 url.search=''
 const key=home.has(url.href)?entry:req
 event.respondWith(caches.open(cache).then(async store=>(await store.match(key))||fetch(req)))
})
