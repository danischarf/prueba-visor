// VISOR 2, edición 3
{
const $=i=>document.getElementById(i),lona=$('escena'),s=lona.getContext('2d'),video=$('video');
const di=t=>{if($('msg').textContent!==t)$('msg').textContent=t};
let rig=null,marco=null,fondo='#f8c62b',fuerza=1.2,P={...REPOSO};
let det=null,flujo=null,base=null,muestras=[],ultV=-1,ultCara=null,vistoEn=0,ocupado=false,quiere=false,ultDet=0;

const quieto=matchMedia('(prefers-reduced-motion: reduce)');
let pestaneo=2,mir=[0,0],mirT=0;
function solo(t){ // animación automática
  if(quieto.matches)return{...REPOSO};
  if(t>pestaneo+.16)pestaneo=t+1.6+Math.random()*3.4;
  if(t>mirT){mirT=t+1.2+Math.random()*2.5;mir=Math.random()<.4?[0,0]:[Math.random()*1.6-.8,Math.random()-.5]}
  const b=t>pestaneo?1:0,h=lim(Math.sin(t*.37)*1.6-.6);
  return{...REPOSO,blinkL:b,blinkR:b,gx:mir[0],gy:mir[1],yaw:Math.sin(t*.5)*.3+mir[0]*.15,pitch:Math.sin(t*.8)*.12,roll:Math.sin(t*.6)*.045,smileL:h*.7,smileR:h*.7,browL:h*.4,browR:h*.4,sube:Math.sin(t*1.9)*7};
}
function medir(r){
  const l=r.faceLandmarks?.[0],c=r.faceBlendshapes?.[0]?.categories;if(!l||!c)return null;
  const o={};for(const x of c)o[x.categoryName]=x.score;
  const prop=video.videoHeight/video.videoWidth||.75;
  o._yaw=((l[1].x-l[234].x)/((l[454].x-l[234].x)||1)-.5)*2;
  o._pitch=(l[1].y-l[10].y)/((l[152].y-l[10].y)||1);
  o._roll=Math.atan2((l[263].y-l[33].y)*prop,l[263].x-l[33].x);
  return o;
}
function pose(o){ // izquierda de la persona = izquierda de la pantalla (espejo)
  const F=fuerza,b=base;
  const v=(k,tope=1)=>{const r=Math.min(b[k]||0,tope*(k.startsWith('brow')?.85:.6));return lim(((o[k]||0)-r)/(tope-r))},f=(k,tope)=>lim(v(k,tope)*F,0,1.25);
  const ceja=L=>lim((v('browOuterUp'+L,.8)*.6+v('browInnerUp',.8)*.6-v('browDown'+L,.7)*.8)*F,-1,1.4);
  const g2=k=>(o[k]||0)-(b[k]||0);
  return{blinkL:v('eyeBlinkLeft',.6),blinkR:v('eyeBlinkRight',.6),jaw:f('jawOpen',.7),smileL:f('mouthSmileLeft',.8),smileR:f('mouthSmileRight',.8),
    frown:lim((v('mouthFrownLeft',.5)+v('mouthFrownRight',.5))/2*F),pucker:lim(Math.max(v('mouthPucker',.95),v('mouthFunnel',.6))*F),
    browL:ceja('Left'),browR:ceja('Right'),
    gx:lim((g2('eyeLookInLeft')+g2('eyeLookOutRight')-g2('eyeLookOutLeft')-g2('eyeLookInRight'))*.9,-1,1),
    gy:lim((g2('eyeLookDownLeft')+g2('eyeLookDownRight')-g2('eyeLookUpLeft')-g2('eyeLookUpRight'))*.8,-1,1),
    yaw:lim(-(o._yaw-b._yaw)*1.3*F,-1,1),pitch:lim((o._pitch-b._pitch)*5*F,-1,1),roll:lim(-(o._roll-b._roll)*Math.min(F,1.3),-.7,.7)};
}

/* ---------- Dibujo ---------- */
let antes=0;
function cuadro(ms){
  requestAnimationFrame(cuadro);if(!rig)return;
  const t=ms/1000,dt=Math.min(.1,t-antes);antes=t;
  const k=Math.min(devicePixelRatio||1,2),w=Math.round(lona.clientWidth*k),h=Math.round(lona.clientHeight*k);
  if(lona.width!==w||lona.height!==h){lona.width=w;lona.height=h}
  const vivo=mirar(ms),auto=solo(t),m=vivo?{...vivo,sube:auto.sube*.4}:auto;
  for(const i in P){const v=/blink|jaw/.test(i)?30:/^g/.test(i)?16:12;P[i]+=(m[i]-P[i])*(1-Math.exp(-dt*v))}
  s.setTransform(1,0,0,1,0,0);s.fillStyle=fondo;s.fillRect(0,0,w,h);
  const e=Math.min(w*.72/marco.w,h*.7/marco.h);
  s.translate(w/2,h*.47);s.scale(e,e);s.translate(-marco.cx,-marco.cy);dibujarCara(s,rig,P);
  grab?.copiar();
}
function mirar(ms){
  if(!flujo||!det||video.readyState<2)return null;
  if(video.currentTime!==ultV&&ms-ultDet>28){
    ultV=video.currentTime;ultDet=ms;let o=null;
    try{o=medir(det.detectForVideo(video,ms))}catch(e){detener();di('El detector se detuvo. Tocá Empezar otra vez. ('+(e?.message||'error')+')');return null}
    
    if(o){vistoEn=ms;
      if(!base){muestras.push(o);if(muestras.length>=15){base={};for(const i in o)base[i]=muestras.reduce((a,m)=>a+m[i],0)/muestras.length;mostrarBarra()}}
      if(base){di('');ultCara=pose(o)}
    }else if(ms-vistoEn>900){ultCara=null;di('No encuentro tu cara. Acercate o buscá más luz.')}
  }
  return ultCara;
}

/* ---------- Cámara ---------- */
async function modelo(){
  if(det)return;
  const u=f=>new URL('lib/'+f,document.baseURI).href;
  const{FaceLandmarker}=await import('./lib/vision_bundle.mjs');
  const r=await fetch('lib/face_landmarker.bin');if(!r.ok)throw new Error('modelo '+r.status);
  const buf=new Uint8Array(await r.arrayBuffer());
  const abrir=delegate=>FaceLandmarker.createFromOptions({wasmLoaderPath:u('vision_wasm_internal.js'),wasmBinaryPath:u('vision_wasm_internal.wasm')},{baseOptions:{modelAssetBuffer:buf.slice(),delegate},runningMode:'VIDEO',numFaces:1,outputFaceBlendshapes:true});
  try{det=await abrir('GPU')}catch{det=await abrir('CPU')}
}
function soltar(){grab?.parar();const f=flujo;flujo=null;f?.getTracks().forEach(t=>{t.onended=null;t.stop()});video.srcObject=null;ultCara=null}
function detener(){quiere=false;soltar();sacarBarra();$('empezar').hidden=!rig}
const recalibrar=()=>{base=null;muestras=[];ultCara=null;vistoEn=performance.now();di('Mirá al frente con cara neutra un segundo…')};
async function empezar(){
  if(ocupado)return;ocupado=true;quiere=true;$('empezar').hidden=$('tip').hidden=$('copiar').hidden=true;
  try{
    if(!navigator.mediaDevices?.getUserMedia)throw Object.assign(new Error(),{name:isSecureContext?'SinCamara':'SinHttps'});
    di('Permití el uso de la cámara. El video no sale de tu teléfono.');
    flujo=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'user',width:{ideal:640},height:{ideal:480}}});
    flujo.getVideoTracks()[0].onended=()=>{detener();di('Se cortó la cámara. Tocá Empezar otra vez.')};
    video.srcObject=flujo;await video.play();
    if(!det)di('Preparando el detector de gestos. La primera vez puede tardar…');
    await modelo();
    if(!quiere||document.hidden)soltar();else{recalibrar();despierto()}
  }catch(e){
    detener();
    di({NotAllowedError:'Sin permiso no puedo usar la cámara. Habilitala para esta página en los ajustes del navegador y tocá Empezar.',NotFoundError:'No encontré una cámara.',NotReadableError:'Otra app está usando la cámara. Cerrala y tocá Empezar.',SinHttps:'La cámara necesita una dirección https.',SinCamara:'Este navegador no da acceso a la cámara. Abrí el enlace en Safari o Chrome.'}[e?.name]||'No se pudo iniciar ('+(e?.message||e?.type||e?.name||'error')+').');
  }finally{ocupado=false}
}
async function despierto(){try{await navigator.wakeLock?.request('screen')}catch{}} // que no se apague la pantalla
document.addEventListener('visibilitychange',()=>{if(document.hidden)soltar();else if(quiere&&!ocupado)empezar()});
$('empezar').onclick=empezar;

/* ---------- Botones: aparecen al tocar la pantalla ---------- */
let barraFin=0,titulo='Retrato';
function mostrarBarra(){if(!flujo||!rig)return;$('barra').hidden=false;$('barra').classList.remove('lejos');clearTimeout(barraFin);barraFin=setTimeout(()=>{if(!grab)$('barra').classList.add('lejos')},5000)}
function sacarBarra(){clearTimeout(barraFin);$('barra').hidden=true;$('barra').classList.add('lejos')}
lona.addEventListener('click',()=>$('barra').hidden||$('barra').classList.contains('lejos')?mostrarBarra():!grab&&$('barra').classList.add('lejos'));
$('calibrar').onclick=()=>{if(flujo&&det)recalibrar()};
$('apagar').onclick=()=>{detener();di('')};

/* ---------- Foto y video ---------- */
const MAXIMO=15,TIPO=['video/mp4;codecs=avc1.42E01E','video/mp4','video/webm;codecs=vp8','video/webm'].find(t=>window.MediaRecorder?.isTypeSupported?.(t));
let grab=null,archivo=null,urlToma='';
if(!TIPO||!lona.captureStream)$('video-b').hidden=true;
const nombreArchivo=e=>(titulo.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\w-]+/g,'-').replace(/^-+|-+$/g,'')||'retrato')+'.'+e;
function mostrarToma(blob,ext){
  archivo=new File([blob],nombreArchivo(ext),{type:blob.type.split(';')[0]});URL.revokeObjectURL(urlToma);urlToma=URL.createObjectURL(archivo);
  const m=document.createElement(ext==='png'?'img':'video');if(ext!=='png')Object.assign(m,{muted:true,loop:true,autoplay:true,playsInline:true,controls:true});m.src=urlToma;
  $('ver').replaceChildren(m);$('toma-msg').textContent='';$('compartir').textContent=navigator.canShare?.({files:[archivo]})?'Compartir':'Descargar';$('toma').hidden=false;
}
$('foto').onclick=()=>lona.toBlob(b=>b?mostrarToma(b,'png'):di('No se pudo sacar la foto.'),'image/png');
$('video-b').onclick=()=>{
  if(grab)return grab.parar();
  const e=Math.min(1,1280/Math.max(lona.width,lona.height)),c=lienzo(1),z=(c.width=Math.round(lona.width*e/2)*2,c.height=Math.round(lona.height*e/2)*2,c.getContext('2d')),partes=[];
  z.drawImage(lona,0,0,c.width,c.height);
  let st,m;try{st=c.captureStream(30);m=new MediaRecorder(st,{mimeType:TIPO,videoBitsPerSecond:5e6})}catch{return di('Este teléfono no puede grabar video.')}
  const desde=performance.now(),reloj=setInterval(()=>{const q=Math.floor((performance.now()-desde)/1000);$('video-b').textContent=`Parar ${q} s`;if(q>=MAXIMO)grab?.parar()},250);
  const fin=()=>{clearInterval(reloj);st.getTracks().forEach(t=>t.stop());grab=null;$('video-b').classList.remove('graba');$('video-b').textContent='Video';for(const i of['foto','calibrar','apagar'])$(i).hidden=false};
  m.ondataavailable=e=>{if(e.data.size)partes.push(e.data)};
  m.onstop=()=>{fin();const b=new Blob(partes,{type:TIPO});b.size?mostrarToma(b,TIPO.includes('mp4')?'mp4':'webm'):di('No se pudo grabar el video.')};
  m.onerror=()=>{fin();di('Se cortó la grabación.')};
  grab={copiar:()=>z.drawImage(lona,0,0,c.width,c.height),parar:()=>{if(m.state!=='inactive')m.stop()}};
  $('video-b').classList.add('graba');$('video-b').textContent='Parar 0 s';for(const i of['foto','calibrar','apagar'])$(i).hidden=true;clearTimeout(barraFin);m.start(1000);
};
$('compartir').onclick=async()=>{
  if(navigator.canShare?.({files:[archivo]})){try{await navigator.share({files:[archivo]})}catch(e){if(e.name!=='AbortError')$('toma-msg').textContent='No se pudo compartir. Probá otra vez.'}}
  else{const a=document.createElement('a');a.href=urlToma;a.download=archivo.name;a.click()}
};
$('descartar').onclick=()=>{$('toma').hidden=true;$('ver').replaceChildren();URL.revokeObjectURL(urlToma);urlToma='';archivo=null;mostrarBarra()};

/* ---------- Retrato: viene cerrado y la clave está en el enlace, después del # ---------- */
const comoApp=matchMedia('(display-mode: standalone)').matches||!!navigator.standalone;
const iOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
let quien=null; // {id,clave}
const enlace=()=>`${location.origin}${location.pathname}?r=${quien.id}#${quien.clave}`;
function buscar(){
  const id=new URLSearchParams(location.search).get('r')||'',clave=location.hash.slice(1),bien=q=>q&&/^[\w-]{16,40}$/.test(q.id)&&/^[\w-]{22}$/.test(q.clave);
  if(bien({id,clave}))return{id,clave};
  let v=null;try{v=JSON.parse(localStorage.getItem('retrato'))}catch{}
  return bien(v)&&(!id||id===v.id)?v:null;
}
async function traer(id){ // primero lo guardado en el teléfono
  const f='r/'+id+'.txt',c=await caches.open('mis-retratos').catch(()=>null),h=await c?.match(f);if(h)return h.arrayBuffer();
  const u=location.hostname.match(/^([\w-]+)\.github\.io$/)?.[1],p=location.pathname.split('/')[1];
  const de=u?[[`https://raw.githubusercontent.com/${u}/${p}/retratos/${f}`],[`https://api.github.com/repos/${u}/${p}/contents/${f}?ref=retratos`,{headers:{accept:'application/vnd.github.raw+json'}}]]:[[f]];
  let falta=false;
  for(const[a,o]of de)try{const r=await fetch(a,{cache:'no-store',...o});if(r.ok){const b=await r.arrayBuffer();await c?.put(f,new Response(b.slice(0))).catch(()=>{});return b}if(r.status===404)falta=true}catch{}
  throw new Error(falta?'Este retrato ya no está disponible.':'No pude bajar el retrato. Revisá la conexión y volvé a abrir.');
}
const imagen=src=>new Promise((ok,no)=>{const i=new Image;i.onload=()=>{const c=lienzo(i.width,i.height);c.getContext('2d').drawImage(i,0,0);ok(c)};i.onerror=no;i.src=src});
async function abrirRetrato(){
  $('pegar').hidden=true;quien=buscar();
  if(!quien){di(comoApp?'Falta el enlace del retrato. Pegalo una sola vez y queda guardado.':'Para ver un retrato, escaneá su código QR o pegá el enlace.');$('pegar').hidden=false;return}
  let r;
  try{
    const b=new Uint8Array(await traer(quien.id)),k=await crypto.subtle.importKey('raw',Uint8Array.from(atob(quien.clave.replace(/-/g,'+').replace(/_/g,'/')+'=='),c=>c.charCodeAt(0)),'AES-GCM',false,['decrypt']).catch(()=>null);
    try{r=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.subarray(0,12)},k,b.subarray(12))))}catch{throw new Error('El enlace está incompleto. Copialo entero y volvé a probar.')}
  }catch(e){di(e.message);$('pegar').hidden=false;return}
  const p=Object.fromEntries(IDS.map(i=>[i,leer(JSON.stringify(r.partes[i]||[]))])),R=armar(p),fijas={};
  for(const i in r.capas||{}){const o=r.capas[i],C=fijas[i]={x:+o.x,y:+o.y,w:+o.w,h:+o.h,k:+o.k};for(const c of['f','l'])if(/^data:image\/(webp|png);base64,/.test(o[c]||''))C[c]=await imagen(o[c])}
  R.fijas=fijas;fuerza=lim(+r.fuerza||1.2,.5,2.2);marco=caja(IDS.filter(i=>i!=='abierta').flatMap(i=>p[i]))||R.H;if(/^#[0-9a-f]{6}$/i.test(r.fondo))fondo=r.fondo;rig=R;
  try{localStorage.setItem('retrato',JSON.stringify(quien))}catch{}
  navigator.storage?.persist?.().catch(()=>{});
  vestir(String(r.nombre||'Retrato'));di('');$('empezar').hidden=false;
  if(!comoApp){$('copiar').hidden=false;$('tip').hidden=false;$('tip').textContent=iOS?'Para que te quede: Compartir y después «Agregar a inicio».':'Para que te quede: menú ⋮ y después «Agregar a pantalla principal».'}
}
function vestir(nombre){ // nombre e ícono propios para la pantalla de inicio
  document.title=titulo=nombre;document.querySelector('[name=apple-mobile-web-app-title]').content=nombre;document.body.style.background=document.documentElement.style.background=fondo;
  document.querySelector('[name=theme-color]').content=fondo;const n=parseInt(fondo.slice(1),16),claro=(n>>16)*.3+(n>>8&255)*.59+(n&255)*.11>110;$('tip').style.color=claro?'#1b1a17':'#fff';$('msg').style.background=claro?fondo+'e0':'#fff';
  const icono=t=>{const c=lienzo(t),g=c.getContext('2d'),e=t*.7/Math.max(marco.w,marco.h);g.fillStyle=fondo;g.fillRect(0,0,t,t);g.translate(t/2,t/2);g.scale(e,e);g.translate(-marco.cx,-marco.cy);dibujarCara(g,rig,REPOSO);return c.toDataURL('image/png')};
  document.querySelector('[rel=apple-touch-icon]').href=icono(180);document.querySelector('[rel=icon]').href=icono(192);
  if(!iOS){ // en iPhone no se usa: así el ícono recuerda la dirección completa, con la clave
    const m={id:location.pathname+'?r='+quien.id,name:nombre,short_name:nombre,lang:'es',start_url:enlace(),scope:location.origin+location.pathname,display:'standalone',background_color:fondo,theme_color:fondo,icons:[192,512].map(t=>({src:icono(t),sizes:t+'x'+t,type:'image/png'}))};
    const l=document.createElement('link');l.rel='manifest';l.href='data:application/manifest+json,'+encodeURIComponent(JSON.stringify(m));document.head.append(l)}
}
$('pegar').onsubmit=e=>{e.preventDefault();let u;try{u=new URL($('enlace').value.trim())}catch{return di('Ese texto no es un enlace.')}
  if(!u.searchParams.get('r')||u.hash.length!==23)return di('Ese enlace no es de un retrato, o está incompleto.');history.replaceState(null,'',location.pathname+u.search+u.hash);di('');abrirRetrato()};
$('copiar').onclick=async()=>{if(!quien)return;try{await navigator.clipboard.writeText(enlace());$('copiar').textContent='Copiado'}catch{}};
addEventListener('hashchange',()=>location.reload());
abrirRetrato();
requestAnimationFrame(cuadro);
// Actualización: si hay una versión nueva se baja sola y se aplica cuando la cámara no está en uso.
if('serviceWorker'in navigator){
  const tenia=!!navigator.serviceWorker.controller;let nueva=false;
  const aplicar=()=>{if(nueva&&!quiere&&!ocupado&&$('toma').hidden)location.reload()};
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(tenia){nueva=true;aplicar()}});
  $('apagar').addEventListener('click',aplicar);
  addEventListener('load',()=>navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>{
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)r.update().catch(()=>{})});r.update().catch(()=>{})}).catch(()=>{}));
}
}
