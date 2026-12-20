/* ARUS — scene 3D + suara + reveal.
 * Model: assets/models/{orange,white,blue}.glb (Botol.zip, dari klien).
 * Modifikasi: varian "blue" dicat ulang jadi arang (palet hanya putih/hitam/abu/oranye),
 * ditambah cincin, tetesan (Lathe), gelembung (InstancedMesh) & dua botol mini buatan kode.
 * Three.js r160 (MIT) via jsDelivr. Foto referensi di assets/ref/ tidak ditampilkan (memuat logo merek lain). */
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const lerp=(a,b,t)=>a+(b-a)*t,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const damp=(a,b,l,dt)=>lerp(a,b,1-Math.exp(-l*dt));
const easeBack=t=>{t=clamp(t);return 1+2.70158*Math.pow(t-1,3)+1.70158*Math.pow(t-1,2)};
const mobile=matchMedia('(max-width:820px), (pointer:coarse)').matches;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- teks: pecah per kata, reveal berulang tiap section ---------- */
$$('[data-split]').forEach(el=>{const t=el.textContent.trim();el.setAttribute('aria-label',t);
  el.innerHTML=t.split(' ').map((w,i)=>`<span class="w" aria-hidden="true"><i style="--i:${i}">${w}</i></span>`).join(' ')});
$$('section').forEach(s=>$$('#'+s.id+' [data-r]').forEach((el,i)=>el.style.setProperty('--i',i+2)));
const io=new IntersectionObserver(es=>es.forEach(e=>e.target.classList.toggle('in',e.isIntersecting)),{threshold:.15});
let started=false;
function start(){if(started)return;started=true;document.body.classList.add('ready');setTimeout(()=>$$('section').forEach(s=>io.observe(s)),350)}
setTimeout(start,3500); // jaga-jaga bila model lambat: teks tetap muncul

/* ---------- suara (Web Audio, tanpa file) ---------- */
const Snd={ctx:null,muted:false,
  init(){if(this.ctx)return;const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
    const c=this.ctx=new C(),o=this.out=c.createGain();o.gain.value=this.muted?0:1;o.connect(c.destination);
    const n=c.sampleRate*2,b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);let l=0;
    for(let i=0;i<n;i++){l=(l+.03*(Math.random()*2-1))/1.03;d[i]=l*4}
    const s=c.createBufferSource();s.buffer=b;s.loop=true;
    const f=this.f=c.createBiquadFilter();f.type='bandpass';f.Q.value=.8;f.frequency.value=300;
    const g=this.g=c.createGain();g.gain.value=0;s.connect(f);f.connect(g);g.connect(o);s.start()},
  wake(){this.init();if(this.ctx&&this.ctx.state!=='running')this.ctx.resume()},
  pop(){if(!this.ctx)return;const c=this.ctx,t=c.currentTime,o=c.createOscillator(),g=c.createGain();
    o.type='sine';o.frequency.setValueAtTime(480+Math.random()*160,t);o.frequency.exponentialRampToValueAtTime(130,t+.11);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.32,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+.14);
    o.connect(g);g.connect(this.out);o.start(t);o.stop(t+.16)},
  wind(v){if(!this.g)return;const t=this.ctx.currentTime;this.g.gain.setTargetAtTime(v*.5,t,.05);this.f.frequency.setTargetAtTime(220+v*1700,t,.07)},
  mute(m){this.muted=m;if(this.out)this.out.gain.setTargetAtTime(m?0:1,this.ctx.currentTime,.03)}};
const mb=$('#mute');
mb.onclick=()=>{Snd.wake();const m=!Snd.muted;Snd.mute(m);mb.setAttribute('aria-pressed',m);mb.setAttribute('aria-label',m?'Nyalakan suara':'Matikan suara');if(!m)Snd.pop()};
addEventListener('pointerdown',()=>Snd.wake(),{once:true,passive:true});

/* ---------- scene ---------- */
const canvas=$('#stage');let renderer;
try{renderer=new THREE.WebGLRenderer({canvas,antialias:!mobile,alpha:true,powerPreference:'high-performance'})}catch(e){start();throw e}
let dpr=Math.min(devicePixelRatio,mobile?1.5:2);renderer.setPixelRatio(dpr);
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.95;
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(32,1,.1,60);camera.position.z=10;
scene.environment=new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(),.04).texture;
const sun=new THREE.DirectionalLight(0xffffff,1.5);sun.position.set(3,5,4);scene.add(sun);
const view={w:1,h:1};let lastW=0,lastH=0;
function resize(){const w=innerWidth,h=innerHeight;
  if(mobile&&w===lastW&&Math.abs(h-lastH)<160)return; // abaikan naik-turun address bar
  lastW=w;lastH=h;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
  view.h=2*Math.tan(camera.fov*Math.PI/360)*camera.position.z;view.w=view.h*camera.aspect}
addEventListener('resize',resize);resize();

const kick=()=>({k:0,v:0,s:0}); // spring skala + dorongan putar saat diklik
const spring=(q,dt)=>{q.v+=(-q.k*190-q.v*11)*dt;q.k+=q.v*dt;q.s=damp(q.s,0,2.5,dt)};
const press=q=>{q.v=7;q.s=9};

/* normalisasi model: tegak, di tengah, tinggi = 1 */
function prep(gltf,paint){const g=gltf.scene;
  g.traverse(o=>{if(o.isMesh){o.material=o.material.clone();paint&&paint(o)}});
  let s=new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3());
  if(s.z>s.y*1.2)g.rotation.x=-Math.PI/2; // model asli Z-up
  g.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(g);s=b.getSize(new THREE.Vector3());
  g.position.sub(b.getCenter(new THREE.Vector3()));const w=new THREE.Group();w.add(g);w.scale.setScalar(1/s.y);return w}
const charcoal=o=>{const n=o.name,c=o.material.color;
  if(/body|Handle/i.test(n))c.set('#2b2b2b');else if(/^Lid$|socket/i.test(n))c.set('#3d3d3d');else if(/^Straw$/.test(n))c.set('#d2d2d2')};

/* rig utama: botol yang berkeliling halaman */
const H=mobile?2.7:3.4,rig=new THREE.Group(),spin=new THREE.Group(),holder=new THREE.Group(),rk=kick();
holder.scale.setScalar(H);spin.add(holder);rig.add(spin);rig.userData.k=rk;rig.scale.setScalar(0);scene.add(rig);
const bottles={};let current='orange';
const load=new GLTFLoader();
const amb=[];let t0=null,time=0;
function ambient(o,hx,hy,z,par,delay,sp){o.userData.k=kick();scene.add(o);amb.push({o,hx,hy,z,par,delay,sp,ph:Math.random()*6.28,b:o.scale.x});return o}

/* cincin */
const mat=(c,r=.35,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
ambient(new THREE.Mesh(new THREE.TorusGeometry(.8,.055,16,72),mat('#ff5a14',.3)),-.36,.2,-1,.45,1.0,[.2,.5,0]);
ambient(new THREE.Mesh(new THREE.TorusGeometry(1.3,.035,12,80),mat('#222',.25,.6)),.34,-.28,-3,.3,1.3,[.1,-.3,.15]);
/* tetesan air */
const pts=[];for(let i=0;i<=26;i++){const t=i/26*Math.PI;pts.push(new THREE.Vector2(.5*Math.sin(t)*Math.sin(t/2),.5*Math.cos(t)))}
const dropG=new THREE.LatheGeometry(pts,28);
[[.4,.08,-.5,.55,'#ff5a14'],[-.15,-.3,-2,.35,'#d6d6d6'],...(mobile?[]:[[.2,.38,-4,.25,'#8a8a8a']])].forEach(([x,y,z,p,c],i)=>{
  const m=new THREE.Mesh(dropG,mat(c,.12));m.scale.setScalar(.8);ambient(m,x,y,z,p,1.6+i*.2,[0,.7,0])});

/* gelembung: satu InstancedMesh, bisa dipecahkan dengan klik */
const NB=mobile?10:22,bub=new THREE.InstancedMesh(new THREE.SphereGeometry(1,20,14),new THREE.MeshStandardMaterial({roughness:.12,transparent:true,opacity:.9}),NB);
bub.frustumCulled=false;bub.boundingSphere=new THREE.Sphere(new THREE.Vector3(),100);scene.add(bub);
const bd=[],tmp=new THREE.Object3D(),cols=['#ffffff','#bdbdbd','#ff5a14','#ffffff'];
for(let i=0;i<NB;i++){bd.push({x:Math.random()-.5,y:Math.random()-.5,z:-4+Math.random()*5.5,p:.25+Math.random()*.7,s:.07+Math.random()*.16,ph:Math.random()*6.28,pop:0,d:2.2+i*.14});
  bub.setColorAt(i,new THREE.Color(cols[i%4]))}

/* ---------- muat model ---------- */
const files=[['orange',null],['white',null],['blue',charcoal]];
async function boot(){
  const [n,p]=files[0],g=prep(await load.loadAsync(`assets/models/${n}.glb`),p);bottles[n]=g;holder.add(g);
  t0=time;start();
  // varian lain dimuat setelah frame pertama agar loading awal ringan
  for(const [n2,p2] of files.slice(1)){
    const gg=prep(await load.loadAsync(`assets/models/${n2}.glb`),p2);gg.visible=false;bottles[n2]=gg;holder.add(gg);
    $(`[data-v=${n2}]`).disabled=false;
    const mini=gg.clone();mini.visible=true;mini.scale.multiplyScalar(.3*H);const wrap=new THREE.Group();wrap.add(mini);
    n2==='white'?ambient(wrap,.38,.3,-.6,.6,.2,[0,.6,0]):ambient(wrap,-.4,-.22,-1.8,.4,.4,[0,-.5,0]);
  }
}
boot().catch(e=>{console.error(e);start()});

$$('[data-v]').forEach(b=>b.onclick=()=>{const v=b.dataset.v;if(!bottles[v]||v===current)return;
  bottles[current].visible=false;bottles[v].visible=true;current=v;press(rk);Snd.wake();Snd.pop();
  $$('[data-v]').forEach(x=>x.setAttribute('aria-pressed',x===b))});

/* ---------- input: drag/putar, pinch/zoom, tap = pop ---------- */
const ptrs=new Map(),rc=new THREE.Raycaster(),ndc=new THREE.Vector2();
let rotY=0,velY=0,tilt=0,Z=1,Zt=1,wind=0,moved=0,pinch=0,dragging=false,px=0,py=0;
const dist=()=>{const [a,b]=[...ptrs.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
canvas.addEventListener('pointerdown',e=>{Snd.wake();canvas.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY,t:e.timeStamp});
  if(ptrs.size===1)moved=0;else pinch=dist();dragging=true});
canvas.addEventListener('pointermove',e=>{px=e.clientX/innerWidth*2-1;py=e.clientY/innerHeight*2-1;const p=ptrs.get(e.pointerId);if(!p)return;
  const dx=e.clientX-p.x,dy=e.clientY-p.y,dt=Math.max(e.timeStamp-p.t,1);p.x=e.clientX;p.y=e.clientY;p.t=e.timeStamp;
  if(ptrs.size===2){const d=dist();Zt=clamp(Zt*d/pinch,.7,1.7);pinch=d;return}
  moved+=Math.abs(dx)+Math.abs(dy);rotY+=dx*.012;velY=dx*.012/(dt/1000);tilt=clamp(tilt+dy*.006,-.7,.7);
  wind=Math.max(wind,clamp(Math.hypot(dx,dy)/dt/2.2))});
const end=e=>{if(!ptrs.has(e.pointerId))return;const was=ptrs.size===1&&moved<8&&e.type==='pointerup';ptrs.delete(e.pointerId);dragging=ptrs.size>0;if(was)tap(e)};
canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);
canvas.addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey){e.preventDefault();Zt=clamp(Zt*(1-e.deltaY*.01),.7,1.7)}},{passive:false});
function tap(e){ndc.set(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1);rc.setFromCamera(ndc,camera);
  const h=rc.intersectObjects(scene.children,true)[0];if(!h)return;
  if(h.object===bub){const b=bd[h.instanceId];if(b.pop===0){b.pop=.001;Snd.pop()}return}
  let o=h.object;while(o&&!o.userData.k)o=o.parent;if(o){press(o.userData.k);Snd.pop()}}

/* ---------- loop ---------- */
const dummy=new THREE.Object3D(),sec=$('#galeri');
let P=0,SY=0,G=0,last=performance.now(),slow=0,frames=0,lowQ=false;
function frame(now){requestAnimationFrame(frame);if(document.hidden){last=now;return}
  const dt=Math.min((now-last)/1000,.05);last=now;time+=dt;
  const max=Math.max(1,document.documentElement.scrollHeight-innerHeight),pT=scrollY/max,pPrev=P;
  P=damp(P,pT,4.5,dt);SY=damp(SY,scrollY/innerHeight,4.5,dt);
  // galeri: botol berhenti di tengah layar
  const r=sec.getBoundingClientRect(),gc=(r.top+r.height/2)/innerHeight-.5,gT=clamp(1.15-Math.abs(gc)*1.7);G=damp(G,gT*gT*(3-2*gT),5,dt);
  // jalur keliling: satu putaran penuh mengitari halaman, lewat di belakang teks lalu muncul lagi
  const th=P*Math.PI*2+.9,rx=view.w*(mobile?.2:.3),rz=mobile?2.2:3.2;
  const tx=lerp(Math.sin(th)*rx,0,G),ty=lerp(Math.cos(th*2)*view.h*.06+Math.sin(time*.9)*.07,0,G),tz=lerp((Math.cos(th)-1)*rz,.4,G);
  rig.position.x=damp(rig.position.x,tx+px*.12,5,dt);rig.position.y=damp(rig.position.y,ty-py*.08,5,dt);rig.position.z=damp(rig.position.z,tz,5,dt);
  // rotasi: idle + ikut scroll (360°) + drag dengan inersia
  if(!dragging)velY=damp(velY,calm?.1:.35,1.8,dt);
  rotY+=(dragging?0:velY*dt)+(P-pPrev)*Math.PI*2*3+rk.s*dt;tilt=damp(tilt,0,dragging?0:1.4,dt);
  spin.rotation.y=rotY;spin.rotation.x=tilt+Math.sin(time*.7)*.04;rig.rotation.z=damp(rig.rotation.z,px*.06,3,dt);
  Z=damp(Z,Zt,6,dt);spring(rk,dt);
  rig.scale.setScalar((t0===null?0:easeBack((time-t0-.3)/1.4))*Z*(1+.12*G)*(1+.22*rk.k));
  // ambient: parallax lambat + loop vertikal
  const R=view.h*1.5;
  for(const a of amb){const e=t0===null?0:easeBack((time-t0-a.delay)/1.3),q=a.o.userData.k;spring(q,dt);
    let y=a.hy*view.h+SY*a.par*view.h;y=((y+R/2)%R+R)%R-R/2;
    a.o.position.set(a.hx*view.w+Math.sin(time*.5+a.ph)*.18+px*.25*(1+a.z*.15),y+Math.sin(time*.8+a.ph)*.1,a.z);
    a.o.rotation.x+=a.sp[0]*dt;a.o.rotation.y+=(a.sp[1]+q.s)*dt;a.o.rotation.z+=a.sp[2]*dt;
    a.o.scale.setScalar(a.b*e*(1+.3*q.k))}
  const nb=lowQ?NB>>1:NB;
  for(let i=0;i<NB;i++){const b=bd[i];let s=b.s*(t0===null?0:easeBack((time-t0-b.d)/1.1));
    if(b.pop>0){b.pop+=dt;s*=Math.max(0,1-b.pop*6);if(b.pop>2.2)b.pop=0}
    if(i>=nb)s=0;
    let y=b.y*view.h+SY*b.p*view.h;y=((y+R/2)%R+R)%R-R/2;
    dummy.position.set(b.x*view.w+Math.sin(time*.6+b.ph)*.12,y+Math.sin(time*1.1+b.ph)*.08,b.z);dummy.scale.setScalar(s);dummy.updateMatrix();bub.setMatrixAt(i,dummy.matrix)}
  bub.instanceMatrix.needsUpdate=true;
  wind=damp(wind,0,5,dt);if(Snd.ctx)Snd.wind(wind);
  renderer.render(scene,camera);
  // kualitas adaptif: bila rata-rata frame lambat, turunkan DPR & jumlah gelembung
  if(t0!==null&&time-t0>3&&!lowQ){slow+=dt;frames++;if(frames===90){if(slow/90>.026){lowQ=true;dpr=1;renderer.setPixelRatio(1);renderer.setSize(innerWidth,innerHeight,false)}slow=0;frames=0}}}
requestAnimationFrame(frame);
