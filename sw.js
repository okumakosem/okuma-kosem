const V="okuma-2",F="foto-1",APP=["./", "manifest.webmanifest", "icon-192.png", "fonts/figtree-latin-ext-wght-normal.woff2", "fonts/figtree-latin-wght-normal.woff2", "fonts/literata-latin-ext-wght-italic.woff2", "fonts/literata-latin-ext-wght-normal.woff2", "fonts/literata-latin-wght-italic.woff2", "fonts/literata-latin-wght-normal.woff2"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(APP)));self.skipWaiting()});
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V&&x!==F).map(x=>caches.delete(x)))).then(()=>clients.claim())));
const foto=async q=>{const c=await caches.open(F),h=await c.match(q);if(h)return h;const r=await fetch(q);if(r.ok||r.type==="opaque"){await c.put(q,r.clone());const k=await c.keys();if(k.length>150)await Promise.all(k.slice(0,40).map(x=>c.delete(x)))}return r};
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(e.request.method!=="GET")return;if(u.hostname==="images.pexels.com"){e.respondWith(foto(e.request));return}if(u.origin!==location.origin)return;
  const fix=/\/(bodies|fonts)\//.test(u.pathname),key=e.request.mode==="navigate"?"./":e.request;
  const net=()=>fetch(e.request).then(r=>{if(r.ok){const k=r.clone();e.waitUntil(caches.open(V).then(c=>c.put(key,k)))}return r});
  e.respondWith(fix?caches.match(key).then(r=>r||net()):net().catch(()=>caches.match(key).then(r=>r||Response.error())))});
