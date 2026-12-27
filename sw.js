// Guarda todo en el teléfono para que funcione sin internet. Al publicar cambios, subir el número de CACHE.
// lib/ (13 MB) va aparte: una actualización no la vuelve a bajar.
const CACHE='visor-3',LIB='visor-lib-1',BASE=['./','rig.js','visor.js','icono-180.png','icono-192.png','icono-512.png'],PESADO=['lib/vision_bundle.mjs','lib/vision_wasm_internal.js','lib/vision_wasm_internal.wasm','lib/face_landmarker.bin'];
const viejas=async()=>(await caches.keys()).filter(n=>/^(retrato|visor)-\d+$/.test(n)&&n!==CACHE);
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const l=await caches.open(LIB);
  for(const a of PESADO)if(!await l.match(a)){
    let r;for(const n of await viejas())r=r||await(await caches.open(n)).match(a);
    r=r||await fetch(a);if(!r.ok)throw new Error(a);await l.put(a,r);
  }
  await(await caches.open(CACHE)).addAll(BASE.map(a=>new Request(a,{cache:'reload'})));await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  const v=await viejas();await Promise.all(v.map(n=>caches.delete(n)));await self.clients.claim();
  // Las dos primeras versiones no saben actualizarse solas.
  if(v.includes('retrato-1')||v.includes('visor-2'))for(const c of await self.clients.matchAll({type:'window'}))c.navigate(c.url).catch(()=>{});
})()));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith((async()=>{for(const n of[CACHE,LIB]){const r=await(await caches.open(n)).match(e.request,{ignoreSearch:true});if(r)return r}return fetch(e.request)})());
});
