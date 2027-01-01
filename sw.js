const V="okuma-1",APP=["./","manifest.webmanifest","icon-192.png","fonts/a-latin.woff2","fonts/a-ext.woff2","fonts/p-latin.woff2","fonts/p-ext.woff2"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(APP)));self.skipWaiting()});
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(e.request.method!=="GET"||u.origin!==location.origin)return;
  const fix=/\/(bodies|fonts)\//.test(u.pathname),key=e.request.mode==="navigate"?"./":e.request;
  const net=()=>fetch(e.request).then(r=>{if(r.ok){const k=r.clone();e.waitUntil(caches.open(V).then(c=>c.put(key,k)))}return r});
  e.respondWith(fix?caches.match(key).then(r=>r||net()):net().catch(()=>caches.match(key).then(r=>r||Response.error())))});
