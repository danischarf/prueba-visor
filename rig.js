// Dibujo vectorial y "esqueleto" de la cara. Espacio lógico: 1000 x 1000.
// Trazo: {c:"#rrggbb", f:0|1 (relleno), p:[x,y,grosor, x,y,grosor, ...]}
const PARTES=[
 ['cabeza','Cabeza','El contorno de la cara, con orejas y cuello si querés. Usá Relleno para darle color de piel.'],
 ['nariz','Nariz','Solo la nariz. Es lo que más se desplaza al girar la cabeza.'],
 ['ojos','Ojos','Los dos ojos, sin pupilas. Se cierran cuando parpadeás.'],
 ['pupilas','Pupilas','Las dos pupilas, adentro de los ojos. Siguen tu mirada.'],
 ['boca','Boca','La boca cerrada. Con una sola línea alcanza. Si no dibujás una boca abierta, se abre con estos mismos trazos.'],
 ['abierta','Boca abierta','Opcional: la boca abierta del todo, con dientes o lengua si querés. Reemplaza a la cerrada cuando abrís la tuya.'],
 ['cejas','Cejas','Las dos cejas. Suben y bajan con las tuyas.'],
 ['pelo','Pelo','Pelo, anteojos, sombrero: lo que va por delante de todo.']];
const IDS=PARTES.map(p=>p[0]);
const lim=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const vacia=()=>Object.fromEntries(IDS.map(i=>[i,[]]));

function leer(txt){ // valida lo que llega de otro equipo
  const ok=a=>Array.isArray(a)&&a.every(Number.isFinite);
  try{return JSON.parse(txt).filter(t=>/^#[0-9a-f]{6}$/i.test(t.c)&&ok(t.p)&&t.p.length>2&&t.p.length%3===0).map(t=>{
    const r={c:t.c,f:t.f?1:0,p:t.p};if(t.e)r.e=1; // e: goma
    if(typeof t.b==='string'&&/^[a-z0-9-]{1,40}$/.test(t.b)){r.b=t.b;r.s=t.s|0;if(ok(t.o)&&t.o.length===t.p.length/3)r.o=t.o} // b: pincel, s: semilla, o: opacidad
    return r})}
  catch{return[]}
}
const texturado=t=>{const P=t.b&&PINCELES[t.b];return P&&P._punta?P:null};
function trazo(g,t,fn){
  const P=!fn&&texturado(t);if(P)return trazoTexturado(g,t,P);
  const p=t.p,n=p.length/3,q=new Array(n),k=t.e&&fn?.k||1;
  for(let i=0;i<n;i++)q[i]=fn?fn(p[i*3],p[i*3+1]):[p[i*3],p[i*3+1]];
  if(t.f){g.fillStyle=t.c;g.beginPath();q.forEach(a=>g.lineTo(a[0],a[1]));g.closePath();g.fill();return}
  g.strokeStyle=g.fillStyle=t.c;g.lineCap=g.lineJoin='round';
  if(n===1){g.beginPath();g.arc(q[0][0],q[0][1],p[2]/2*k,0,7);g.fill();return}
  for(let i=1;i<n;i++){g.lineWidth=(p[i*3-1]+p[i*3+2])/2*k;g.beginPath();g.moveTo(q[i-1][0],q[i-1][1]);g.lineTo(q[i][0],q[i][1]);g.stroke()}
}
// F recibe los rellenos y L las líneas; la goma borra en los dos lo dibujado antes que ella.
function repartir(F,L,trazos,fn){
  for(const t of trazos){
    if(!t.e){const g=t.f?F:L;if(g)trazo(g,t,fn);continue}
    for(const g of[F,L])if(g){g.globalCompositeOperation='destination-out';trazo(g,t,fn);g.globalCompositeOperation='source-over'}
  }
}
let auxF,auxL;
function pintar(g,trazos,fn,solo){ // solo: 'f' rellenos, 'l' líneas
  if(!trazos.length)return;
  if(!trazos.some(t=>t.e)){for(const f of[1,0])if(!solo||(solo==='f')===!!f)for(const t of trazos)if(!!t.f===!!f)trazo(g,t,fn);return}
  const M=g.getTransform(),W=g.canvas.width,H=g.canvas.height,listo=c=>{c=c||lienzo(1);if(c.width!==W||c.height!==H){c.width=W;c.height=H}const z=c.getContext('2d');z.setTransform(1,0,0,1,0,0);z.clearRect(0,0,W,H);z.setTransform(M);return c};
  const F=solo!=='l'&&(auxF=listo(auxF)),L=solo!=='f'&&(auxL=listo(auxL));
  repartir(F&&F.getContext('2d'),L&&L.getContext('2d'),trazos,fn);
  g.save();g.setTransform(1,0,0,1,0,0);if(F)g.drawImage(F,0,0);if(L)g.drawImage(L,0,0);g.restore();
}
function capa(trazos,k){ // la parte ya dibujada como imagen, a k píxeles por unidad
  let a=1e9,b=1e9,c=-1e9,d=-1e9;
  for(const t of trazos)if(!t.e){const P=texturado(t),q=P?.75+P.disp:.5;for(let i=0;i<t.p.length;i+=3){const m=t.f?1:t.p[i+2]*q+1;a=Math.min(a,t.p[i]-m);c=Math.max(c,t.p[i]+m);b=Math.min(b,t.p[i+1]-m);d=Math.max(d,t.p[i+1]+m)}}
  if(c<a)return null;a=Math.max(-150,Math.floor(a));b=Math.max(-150,Math.floor(b));c=Math.min(1150,c);d=Math.min(1150,d);
  const C={x:a,y:b,w:Math.max(1,c-a),h:Math.max(1,d-b),k},hacer=()=>{const q=lienzo(C.w*k,C.h*k);q.getContext('2d').setTransform(k,0,0,k,-a*k,-b*k);return q};
  if(trazos.some(t=>t.f))C.f=hacer();if(trazos.some(t=>!t.f&&!t.e))C.l=hacer();
  repartir(C.f?.getContext('2d'),C.l?.getContext('2d'),trazos);return C;
}
function malla(g,C,cual,fn,xs,ys){ // deforma la imagen por celdas
  const I=C[cual];if(!I)return;const k=C.k;xs=xs||[C.x,C.x+C.w];
  for(let i=0;i<xs.length-1;i++){const Y=ys?ys((xs[i]+xs[i+1])/2):[C.y,C.y+C.h];
    for(let j=0;j<Y.length-1;j++){
      const x=xs[i],y=Y[j],w=xs[i+1]-x,h=Y[j+1]-y;if(w<=0||h<=0)continue;
      const A=fn(x,y),B=fn(x+w,y),D=fn(x,y+h),a=(B[0]-A[0])/w,b=(B[1]-A[1])/w,c=(D[0]-A[0])/h,d=(D[1]-A[1])/h;
      const sw=Math.min(w+(i<xs.length-2?.35:0),C.x+C.w-x),sh=Math.min(h+(j<Y.length-2?.35:0),C.y+C.h-y);if(sw<=0||sh<=0)continue;
      g.save();g.transform(a,b,c,d,A[0]-a*x-c*y,A[1]-b*x-d*y);g.drawImage(I,(x-C.x)*k,(y-C.y)*k,sw*k,sh*k,x,y,sw,sh);g.restore();
    }}
}
function caja(ts){
  let a=1e9,b=1e9,c=-1e9,d=-1e9;
  for(const t of ts)if(!t.e)for(let i=0;i<t.p.length;i+=3){a=Math.min(a,t.p[i]);c=Math.max(c,t.p[i]);b=Math.min(b,t.p[i+1]);d=Math.max(d,t.p[i+1])}
  return c<a?null:{x:a,y:b,w:Math.max(c-a,1),h:Math.max(d-b,1),cx:(a+c)/2,cy:(b+d)/2};
}
function casco(ts){ // envolvente convexa, para recortar las pupilas dentro del ojo
  const P=[];for(const t of ts)if(!t.e)for(let i=0;i<t.p.length;i+=3)P.push([t.p[i],t.p[i+1]]);
  P.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const m=l=>{const h=[];for(const p of l){while(h.length>1){const[a,b]=h.slice(-2);if((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])<=0)h.pop();else break}h.push(p)}h.pop();return h};
  return m(P).concat(m(P.reverse()));
}
function armar(partes){
  const todo=IDS.flatMap(i=>partes[i]),H=caja(partes.cabeza)||caja(todo)||{x:200,y:150,w:600,h:700,cx:500,cy:500};
  const lados=ts=>{const r=[[],[]];for(const t of ts)if(t.e){r[0].push(t);r[1].push(t)}else r[caja([t]).cx<H.cx?0:1].push(t);return r};
  const ojos=lados(partes.ojos),pup=lados(partes.pupilas),cej=lados(partes.cejas);
  const R={partes,H,ojos:[0,1].map(i=>({t:ojos[i],pup:pup[i],b:caja(ojos[i])||caja(pup[i]),casco:caja(ojos[i])?casco(ojos[i]):null})),cejas:cej.map(t=>({t,b:caja(t)})),boca:null,abierta:caja(partes.abierta)};
  const b=caja(partes.boca),lineas=partes.boca.filter(t=>!t.e);
  if(b){ // línea media de la boca, promediada por tramos
    const N=12,s=Array(N+1).fill(0),k=Array(N+1).fill(0);
    for(const t of lineas)for(let i=0;i<t.p.length;i+=3){const j=Math.round((t.p[i]-b.x)/b.w*N);s[j]+=t.p[i+1];k[j]++}
    let u=b.cy;const m=s.map((v,i)=>k[i]?(u=v/k[i]):null);for(let i=N;i>=0;i--)m[i]===null?m[i]=u:u=m[i];
    b.base=x=>{const f=lim((x-b.x)/b.w)*N,i=Math.min(N-1,f|0);return m[i]+(m[i+1]-m[i])*(f-i)};
    let e=0;for(const t of lineas)for(let i=0;i<t.p.length;i+=3)e=Math.max(e,Math.abs(t.p[i+1]-b.base(t.p[i])));
    b.fina=e<b.w*.09;b.e=Math.max(e,1);R.boca=b;
  }
  return R;
}
const REPOSO={blinkL:0,blinkR:0,jaw:0,smileL:0,smileR:0,frown:0,pucker:0,browL:0,browR:0,gx:0,gy:0,yaw:0,pitch:0,roll:0,sube:0};
// L y R son izquierda y derecha de la pantalla, como en un espejo.
function dibujarCara(g,R,P){
  const H=R.H,A=R.abierta,B=R.boca,yBoca=B?B.cy:H.y+H.h*.72,abre=P.jaw*Math.max(B?B.w*.42:0,H.h*.13);
  const prof=d=>(x,y)=>[H.cx+(x-H.cx)*(1-.14*Math.abs(P.yaw)*d)+P.yaw*H.w*.17*d,y+P.pitch*H.h*.13*d];
  const con=(d,f)=>{const q=prof(d);return(x,y)=>{const r=f(x,y);return q(r[0],r[1])}};
  // Las partes con pinceles se dibujan una vez como imagen y después solo se deforman.
  const poner=(id,ts,fn,{solo,xs,ys}={})=>{
    let C=R.fijas?.[id]; // imágenes ya hechas (versión para celular)
    if(!C&&!ts.some(texturado))return pintar(g,ts,fn,solo);
    const k=R.res||1,m=R.capas||(R.capas={}),fija=!!C;C=C||m[id];
    if(!fija&&(!C||C.k!==k||C.v!==version)){C=m[id]=capa(ts,k)||{k};C.v=version}
    if(!C.w)return;const X=xs?Array.from({length:xs+1},(_,i)=>C.x+C.w*i/xs):null,Y=ys&&(x=>ys(x,C));
    for(const c of solo?[solo]:['f','l'])malla(g,C,c,fn,X,Y);
  };
  g.save();
  const px=H.cx,py=H.y+H.h;g.translate(px,py+P.sube);g.rotate(P.roll);g.translate(-px,-py);
  const pera=H.y+H.h-yBoca;
  poner('cabeza',R.partes.cabeza,(x,y)=>[x+P.yaw*H.w*.03*(1-lim((y-H.y)/H.h)),y+(y>yBoca&&pera>0?abre*.55*lim((y-yBoca)/pera):0)],
    {ys:(x,C)=>[C.y,lim(yBoca,C.y,C.y+C.h),lim(H.y+H.h,C.y,C.y+C.h),C.y+C.h]});
  R.ojos.forEach((o,i)=>{ if(!o.b)return;
    const c=1-.94*lim(i?P.blinkR:P.blinkL),y0=o.b.cy+o.b.h*.18,f=con(.6,(x,y)=>[x,y0+(y-y0)*c]);
    f.k=c;poner('ojo'+i,o.t,f,{solo:'f'});
    if(caja(o.pup)){
    g.save();
    if(o.casco&&o.casco.length>2){g.beginPath();o.casco.forEach(p=>g.lineTo(...f(p[0],p[1])));g.closePath();g.clip()}
    const pb=caja(o.pup),mx=Math.max((o.b.w-pb.w)*.42,pb.w*.12),my=Math.max((o.b.h-pb.h)*.42,pb.h*.08);
    const v=(x,y)=>f(x+P.gx*mx,y+P.gy*my);v.k=c;poner('pup'+i,o.pup,v);g.restore()}
    poner('ojo'+i,o.t,f,{solo:'l'}); // el borde del ojo queda sobre la pupila
    if(c<.4&&(R.fijas?.['ojo'+i]||o.t.some(texturado))){const e=((o.t.find(texturado)||o.t.find(t=>!t.f&&!t.e))?.p[2]||8)*.38*(1-c/.4),n=Math.ceil(e/1.5);for(let d=-n;d<=n;d++)if(d)poner('ojo'+i,o.t,(x,y)=>{const r=f(x,y);return[r[0],r[1]+d*e/n]},{solo:'l'})} // que el ojo cerrado no quede finito
  });
  // Con boca abierta dibujada: se muestra ese dibujo, aplastado según cuánto se abre.
  if(A&&(P.jaw>.12||!B)){
    const y0=lim(B?B.cy:A.cy,A.y,A.y+A.h*.5),e=lim(.1+P.jaw*1.15),q=prof(.65);
    poner('abierta',R.partes.abierta,(x,y)=>{const u=(x-A.cx)/(A.w/2),m=lim(u*.8+.5),s=P.smileL+(P.smileR-P.smileL)*m*m*(3-2*m);
      return q(A.cx+(x-A.cx)*(1-.42*P.pucker)+u*s*A.w*.07,y0+(y-y0)*e-(s-P.frown)*(u*u-.35)*A.w*.12)},{xs:24});
  }else if(B){
    const mover=(x,y,dy)=>{const u=(x-B.cx)/(B.w/2),m=lim(u*.8+.5),s=P.smileL+(P.smileR-P.smileL)*m*m*(3-2*m),k=u*u;
      return[B.cx+(x-B.cx)*(1-.42*P.pucker)+u*s*B.w*.07,y+dy-(s-P.frown)*(k-.35)*B.w*.2]};
    const arco=x=>Math.pow(lim(1-Math.pow((x-B.cx)/(B.w/2),2)),.6),q=prof(.65);
    const sup=x=>-abre*.22*arco(x),inf=x=>abre*.78*arco(x);
    if(B.fina){ // una línea: se separa en labio de arriba y de abajo
      if(abre>1.5)poner('boca',R.partes.boca,(x,y)=>q(...mover(x,y,inf(x))),{xs:32});
      poner('boca',R.partes.boca,(x,y)=>q(...mover(x,y,sup(x))),{xs:32});
    }else poner('boca',R.partes.boca,(x,y)=>{const l=lim((y-B.base(x))/(B.e*.35),-1,1);return q(...mover(x,y,l<0?-l*sup(x):l*inf(x)))},
      {xs:32,ys:(x,C)=>{const b=B.base(x),e=B.e*.35,z=v=>lim(v,C.y,C.y+C.h);return[C.y,z(b-e),z(b),z(b+e),C.y+C.h]}});
  }
  poner('nariz',R.partes.nariz,prof(1));
  R.cejas.forEach((c,i)=>{if(c.b){const v=i?P.browR:P.browL;poner('ceja'+i,c.t,con(.6,(x,y)=>[x,y-v*H.h*.06]))}});
  poner('pelo',R.partes.pelo,prof(.3));
  g.restore();
}
function ejemplo(){
  const o=(cx,cy,rx,ry,c,f,w=14,a=0,b=Math.PI*2)=>{const p=[];for(let i=0;i<=48;i++){const t=a+(b-a)*i/48;p.push(Math.round(cx+rx*Math.cos(t)+Math.sin(t*3)*3),Math.round(cy+ry*Math.sin(t)),w)}return{c,f,p}};
  const l=(c,w,...p)=>{const r=[];for(let i=0;i<p.length-2;i+=2)for(let k=0;k<8;k++)r.push(Math.round(p[i]+(p[i+2]-p[i])*k/8),Math.round(p[i+1]+(p[i+3]-p[i+1])*k/8),w);r.push(p.at(-2),p.at(-1),w);return{c,f:0,p:r}};
  const T='#1b1a17',par=(f)=>[f(-1),f(1)].flat();
  return{cabeza:[...par(s=>[o(500+s*285,520,48,66,'#ffb98a',1),o(500+s*285,520,48,66,T,0)]),o(500,520,280,345,'#ffcfa6',1),o(500,520,280,345,T,0)],
   nariz:[l(T,13,512,500,478,590,520,600)],
   ojos:par(s=>[o(500+s*112,455,68,56,'#ffffff',1),o(500+s*112,455,68,56,T,0,12)]),
   pupilas:par(s=>[o(500+s*112,460,25,28,T,1),{c:'#ffffff',f:0,p:[492+s*112+16,450,13]}]),
   boca:[o(500,640,115,60,T,0,15,Math.PI*.95,Math.PI*.05)],
   abierta:[o(500,675,105,72,'#6d1626',1),o(500,712,60,30,'#ef7583',1),o(500,675,105,72,T,0,15)],
   cejas:par(s=>[l(T,24,500+s*50,362,500+s*110,340,500+s*175,368)]),
   pelo:[l('#e0452c',46,250,330,300,200,360,260,410,130,470,220,520,110,580,220,640,130,690,260,740,210,755,340)]};
}
