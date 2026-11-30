/* Harf Kilimi service worker: fresh files when online, instant start offline.
   Bump C on every release so old caches are removed. */
const C='harf-kilimi-v6';
const FILES=['./','index.html','manifest.webmanifest','icon.svg','icon-180.png','icon-192.png','icon-512.png'];
const TIMEOUT=3500; // slow network: fall back to the cached copy instead of a blank screen

self.addEventListener('install',e=>{
  e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('harf-kilimi-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));
});

function fromCache(req,nav){
  return caches.match(req,{ignoreSearch:true}).then(r=>r||(nav?caches.match('index.html'):undefined));
}
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.origin!==self.location.origin)return;
  const nav=req.mode==='navigate';
  const net=fetch(req,{cache:'no-cache'}).then(r=>{
    if(r&&r.ok&&r.type==='basic'){const cp=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(req,cp)));}
    return r;
  });
  e.respondWith(new Promise(resolve=>{
    let done=false;
    const finish=r=>{if(!done&&r){done=true;resolve(r);}};
    const t=setTimeout(()=>fromCache(req,nav).then(finish),TIMEOUT);
    net.then(r=>{clearTimeout(t);
      if(r.ok||!nav)finish(r);else fromCache(req,nav).then(c=>finish(c||r));})
     .catch(()=>{clearTimeout(t);fromCache(req,nav).then(c=>finish(c||Response.error()));});
  }));
});
