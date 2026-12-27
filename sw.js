// Guarda todo en el teléfono para que funcione sin internet. Cambiar el número al publicar cambios.
const CACHE='retrato-1',ARCHIVOS=['./','rig.js','visor.js','retrato.json','manifest.webmanifest','icono-180.png','icono-192.png','icono-512.png','lib/vision_bundle.mjs','lib/vision_wasm_internal.js','lib/vision_wasm_internal.wasm','lib/face_landmarker.bin'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ARCHIVOS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('retrato-')&&n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method==='GET'&&new URL(e.request.url).origin===location.origin)e.respondWith(caches.open(CACHE).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))});
