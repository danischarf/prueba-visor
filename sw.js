// Guarda todo en el teléfono para que funcione sin internet. Cambiar el número al publicar cambios.
const CACHE='visor-2',ARCHIVOS=['./','rig.js','visor.js','icono-180.png','icono-192.png','icono-512.png','lib/vision_bundle.mjs','lib/vision_wasm_internal.js','lib/vision_wasm_internal.wasm','lib/face_landmarker.bin'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ARCHIVOS.map(a=>new Request(a,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  const viejos=(await caches.keys()).filter(n=>/^(retrato|visor)-\d+$/.test(n)&&n!==CACHE);
  await Promise.all(viejos.map(n=>caches.delete(n)));await self.clients.claim();
  if(viejos.includes('retrato-1'))for(const c of await self.clients.matchAll({type:'window'}))c.navigate(c.url).catch(()=>{}); // la prueba anterior
})()));
self.addEventListener('fetch',e=>{if(e.request.method==='GET'&&new URL(e.request.url).origin===location.origin)e.respondWith(caches.open(CACHE).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))});
