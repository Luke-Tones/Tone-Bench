// Keeps a copy of Tone Bench on the device, so the app opens without the internet.
// With a connection the newest version is used; if it takes more than 2.5 seconds the saved copy opens and the new one is ready next time.
const BOX='tone-bench-1',HOME=new URL('./',self.location).href,KEEP=[HOME,...['manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','note-fixer.html'].map(f=>HOME+f)];
self.addEventListener('install',e=>e.waitUntil((async()=>{await(await caches.open(BOX)).addAll(KEEP.map(u=>new Request(u,{cache:'reload'})));await self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('tone-bench-')&&k!==BOX)await caches.delete(k);await self.clients.claim()})()));
async function fresh(url){const r=await fetch(url,{cache:'no-cache'});if(!r.ok||r.redirected||url===HOME&&!(await r.clone().text()).includes('const VERSION='))throw Error('not Tone Bench');await(await caches.open(BOX)).put(url,r.clone());return r}
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);let url=u.origin+u.pathname;if(url===HOME+'index.html')url=HOME;if(e.request.method!=='GET'||!KEEP.includes(url))return;
  e.respondWith((async()=>{const old=await(await caches.open(BOX)).match(url),now=fresh(url);if(!old)return now;e.waitUntil(now.catch(()=>{}));return Promise.race([now.catch(()=>old),new Promise(r=>setTimeout(()=>r(old),2500))])})())});
