import * as THREE from 'three';


/* ============================================================
   Terraza NY · Podcast VR  (WebXR + PeerJS, 2 personas)
   ============================================================ */

const $ = (id) => document.getElementById(id);
const ID_PREFIX = 'terraza-ny-';

/* ---------- Render base ---------- */
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local');
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.05, 1200);

// "rig" = el asiento de cada persona. La cámara y los mandos cuelgan de él.
const rig = new THREE.Group();
rig.add(camera);
scene.add(rig);
camera.position.set(0, 1.2, 0); // vista de escritorio (sentado); en VR lo sobrescribe el visor

// Dos asientos frente a frente. El anfitrión mira hacia -Z; el invitado, hacia +Z.
const SEATS = {
  host:  { pos: new THREE.Vector3(0, 0, 1.1),  rotY: 0 },
  guest: { pos: new THREE.Vector3(0, 0, -1.1), rotY: Math.PI },
};
let myRole = 'host';
function placeRig(role) {
  myRole = role;
  rig.position.copy(SEATS[role].pos);
  rig.rotation.y = SEATS[role].rotY;
}
placeRig('host');

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  if(director){studioCam.aspect=innerWidth/innerHeight;studioCam.updateProjectionMatrix();}
  renderer.setSize(innerWidth, innerHeight);
});

/* ---------- Cielo y estrellas ---------- */
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: {
    top:     { value: new THREE.Color() },
    horizon: { value: new THREE.Color() },
    bottom:  { value: new THREE.Color() },
    sunCol:  { value: new THREE.Color() },
    sunDir:  { value: new THREE.Vector3(-0.55, 0.07, -0.83) },
    sunAmt:  { value: 1 },
  },
  vertexShader: `
    varying vec3 vDir;
    void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `
    uniform vec3 top, horizon, bottom, sunCol, sunDir; uniform float sunAmt;
    varying vec3 vDir;
    void main(){
      float h = vDir.y;
      vec3 col = h > 0.0 ? mix(horizon, top, pow(clamp(h,0.0,1.0), 0.5))
                         : mix(horizon, bottom, clamp(-h*4.0, 0.0, 1.0));
      float s = max(dot(normalize(vDir), normalize(sunDir)), 0.0);
      col += sunCol * (pow(s,64.0)*1.2 + pow(s,6.0)*0.35) * sunAmt;
      gl_FragColor = vec4(col, 1.0);
      #include <colorspace_fragment>
    }`,
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 16), skyMat);
sky.renderOrder = -1;
scene.add(sky);

const starsGeo = new THREE.BufferGeometry();
{
  const n = 700, arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2;
    const y = 0.08 + Math.abs(u) * 0.92, r = Math.sqrt(1 - y * y);
    arr.set([Math.cos(a) * r * 560, y * 560, Math.sin(a) * r * 560], i * 3);
  }
  starsGeo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
}
const stars = new THREE.Points(starsGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, fog: false }));
scene.add(stars);

/* ---------- Panorama real de noche (opcional) ----------
   Pon una foto 360° equirectangular (2:1, ideal 4096×2048) en esta carpeta con el
   nombre  panorama-noche.jpg  y se usará en el ambiente «Noche». Si no existe,
   se usa el skyline dibujado por código. */
let panoMesh = null, panoYaw = 0, currentMood = 'noche';
function installPano(tex) {
  tex.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.SphereGeometry(500, 64, 40);
  geo.scale(-1, 1, 1); // se ve por dentro y sin espejo
  panoMesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, fog: false, depthWrite: false }));
  panoMesh.renderOrder = -2; panoMesh.visible = false;
  panoMesh.rotation.y = THREE.MathUtils.degToRad(panoYaw);
  scene.add(panoMesh);
  $('moodNoche').textContent = 'Noche · Panorama animado';
  setMood(currentMood, true);
}
// 1º se busca un vídeo 360° en bucle (fondo-noche.mp4); si no hay, una imagen fija (panorama-noche.jpg).
let panoVideo = null;
function loadPanoImage() {
  new THREE.TextureLoader().load('panorama-noche.jpg', (t) => { t.anisotropy = 4; installPano(t); }, undefined, () => {});
}
(function loadPanoVideo() {
  const v = document.createElement('video');
  v.crossOrigin = 'anonymous'; v.loop = true; v.muted = true; v.defaultMuted = true;
  v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto';
  v.addEventListener('error', loadPanoImage, { once: true });
  v.addEventListener('loadeddata', () => {
    panoVideo = v;
    const t = new THREE.VideoTexture(v);
    t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
    installPano(t);
  }, { once: true });
  v.src = 'fondo-noche.mp4';
  v.load();
})();
const playPano = () => { if (panoVideo && panoMesh && panoMesh.visible) panoVideo.play().catch(() => {}); };
addEventListener('pointerdown', playPano);
renderer.xr.addEventListener('sessionstart', playPano);
function setPanoYaw(deg, fromRemote = false) {
  panoYaw = deg;
  if (panoMesh) panoMesh.rotation.y = THREE.MathUtils.degToRad(deg);
  if (!fromRemote) send({ t: 'pano', y: deg });
}

/* ---------- Luces ---------- */
const hemi = new THREE.HemisphereLight(0xffc9a0, 0x2a2438, 0.9);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffa56b, 1.6);
sun.position.set(-55, 8, -83);
scene.add(sun);

/* ---------- Skyline de Nueva York (procedural) ---------- */
function windowTexture() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 64, 128);
  const warm = ['#ffd88a', '#ffe9b8', '#ffc470', '#a9d4ff'];
  for (let r = 0; r < 16; r++) for (let col = 0; col < 8; col++) {
    if (Math.random() < 0.45) {
      g.fillStyle = warm[(Math.random() * warm.length) | 0];
      g.fillRect(col * 8 + 2, r * 8 + 2, 4, 5);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const winTex = windowTexture();
const bldMat = new THREE.MeshStandardMaterial({
  color: 0x15151d, roughness: 0.95, metalness: 0,
  emissive: 0xffffff, emissiveMap: winTex, emissiveIntensity: 0.9,
});
const skyline = new THREE.Group();
scene.add(skyline);

function building(x, z, w, d, top, h) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const uv = geo.attributes.uv;
  const su = ((w + d) / 2) / 16, sv = h / 56;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  const m = new THREE.Mesh(geo, bldMat);
  m.position.set(x, top - h / 2, z);
  skyline.add(m);
  return m;
}
function rnd(a, b) { return a + Math.random() * (b - a); }

// Edificios lejanos y cercanos en anillo
for (let i = 0; i < 150; i++) {
  const ang = Math.random() * Math.PI * 2;
  const near = i < 45;
  const r = near ? rnd(22, 55) : rnd(70, 300);
  const w = near ? rnd(8, 18) : rnd(12, 34), d = near ? rnd(8, 18) : rnd(12, 34);
  const top = near ? rnd(-9, 2) : rnd(25, 125) * (0.6 + r / 500);
  const h = top + 60;
  building(Math.cos(ang) * r, Math.sin(ang) * r, w, d, top, h);
}
// Empire State (aprox.): escalones + aguja, al frente-izquierda
{
  const x = -70, z = -150;
  building(x, z, 34, 34, 70, 140);
  building(x, z, 24, 24, 110, 40);
  building(x, z, 15, 15, 140, 30);
  building(x, z, 8, 8, 160, 20);
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 2.2, 40, 8),
    new THREE.MeshBasicMaterial({ color: 0xffe0a8 }));
  spire.position.set(x, 180, z);
  skyline.add(spire);
  const crown = new THREE.Mesh(new THREE.BoxGeometry(7, 14, 7), new THREE.MeshBasicMaterial({ color: 0xffd9a0 }));
  crown.position.set(x, 168, z);
  skyline.add(crown);
}
// Tanques de agua típicos sobre azoteas cercanas
for (let i = 0; i < 4; i++) {
  const ang = rnd(0, Math.PI * 2), r = rnd(26, 46);
  const tank = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 3, 12), new THREE.MeshStandardMaterial({ color: 0x4a3626, roughness: 1 }));
  const cone = new THREE.Mesh(new THREE.ConeGeometry(1.8, 1.2, 12), new THREE.MeshStandardMaterial({ color: 0x33261b, roughness: 1 }));
  cone.position.y = 2.1; body.position.y = 0.6;
  tank.add(body, cone);
  tank.position.set(Math.cos(ang) * r, 3.2, Math.sin(ang) * r);
  skyline.add(tank);
}

/* ---------- Terraza ---------- */
function surfaceTexture(kind) {
 const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');
 let seed=91;const r=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
 g.fillStyle=kind==='fabric'?'#b9aa96':kind==='metal'?'#55565a':'#775039';g.fillRect(0,0,512,512);
 if(kind==='wood'){for(let j=0;j<8;j++){const y=j*64;g.fillStyle=`hsl(27 32% ${29+r()*12}%)`;g.fillRect(0,y,512,62);g.fillStyle='#241a15';g.fillRect(0,y+62,512,2);for(let i=0;i<180;i++){const yy=y+r()*62;g.strokeStyle=r()>.5?'#e0a66a22':'#20140e33';g.lineWidth=.4+r();g.beginPath();g.moveTo(0,yy);g.bezierCurveTo(170,yy+r()*7,330,yy-r()*7,512,yy);g.stroke();}}}
 else {for(let y=0;y<512;y+=4)for(let x=0;x<512;x+=4){g.fillStyle=kind==='metal'?'#111111':'#51453755';g.fillRect(x,y,kind==='metal'?2:3,kind==='metal'?2:1);}}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t;
}
function woodTexture(){const t=surfaceTexture('wood');t.repeat.set(3,2);return t;}
const terrace = new THREE.Group();
scene.add(terrace);

const floor = new THREE.Mesh(new THREE.BoxGeometry(9, 0.2, 7), new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.9 }));
floor.position.y = -0.1;
terrace.add(floor);

// Muro perimetral + barandilla
const wallMat = new THREE.MeshBasicMaterial({color:0x9dc8df,transparent:true,opacity:.035,depthWrite:false,side:THREE.DoubleSide});
const rimMat = new THREE.MeshStandardMaterial({color:0x30343a,roughness:.32,metalness:.65});
function wall(x,z,w,d){
 const horizontal=w>d, length=horizontal?w:d;
 const glass=new THREE.Mesh(new THREE.BoxGeometry(horizontal?w:.012,1.02,horizontal?.012:d),wallMat);glass.position.set(x,.55,z);terrace.add(glass);
 for(const y of [.045,1.08]){const r=new THREE.Mesh(new THREE.BoxGeometry(horizontal?w:.055,.045,horizontal?.055:d),rimMat);r.position.set(x,y,z);terrace.add(r);}
 const n=Math.ceil(length/1.5);for(let i=0;i<=n;i++){const t=-length/2+length*i/n;const post=new THREE.Mesh(new THREE.BoxGeometry(.035,1.08,.035),rimMat);post.position.set(x+(horizontal?t:0),.54,z+(horizontal?0:t));terrace.add(post);}
}
wall(0,-3.45,9,.2);wall(0,3.45,9,.2);wall(-4.45,0,.2,7);wall(4.45,0,.2,7);
// Tráfico ambiental simulado, debajo de la azotea.
const traffic=new THREE.Group();scene.add(traffic);
const wheelGeo=new THREE.CylinderGeometry(.18,.18,.11,12);wheelGeo.rotateZ(Math.PI/2);
const tireMat=new THREE.MeshStandardMaterial({color:0x111216,roughness:.95});
const hubGeo=new THREE.CylinderGeometry(.085,.085,.12,10);hubGeo.rotateZ(Math.PI/2);
const hubMat=new THREE.MeshStandardMaterial({color:0x9299a1,metalness:.7,roughness:.4});
const carGeo=new THREE.BoxGeometry(.72,.38,1.65), lightGeo=new THREE.BoxGeometry(.18,.12,.08);
const cars=[];for(let i=0;i<32;i++){const car=new THREE.Group();const body=new THREE.Mesh(carGeo,new THREE.MeshStandardMaterial({color:[0x343d49,0x9a793c,0x575963][i%3],roughness:.5}));car.add(body);const roof=new THREE.Mesh(new THREE.BoxGeometry(.58,.24,.8),new THREE.MeshStandardMaterial({color:0x263747,roughness:.28,metalness:.3}));roof.position.set(0,.27,-.08);car.add(roof);for(const side of [-1,1])for(const end of [-1,1]){const l=new THREE.Mesh(lightGeo,new THREE.MeshBasicMaterial({color:end===1?0xffe7bb:0xff3525}));l.position.set(side*.23,.02,end*.85);car.add(l);}for(const x of [-.36,.36])for(const z of [-.53,.53]){const wheel=new THREE.Mesh(wheelGeo,tireMat);wheel.position.set(x,-.12,z);car.add(wheel);const hub=new THREE.Mesh(hubGeo,hubMat);hub.position.copy(wheel.position);car.add(hub);}traffic.add(car);cars.push({car,phase:i/32,speed:.022+(i%4)*.004,lane:i%4});}
function moveTraffic(t){for(const {car,phase,speed,lane} of cars){const u=((t*.001*speed+phase)%1)*100-50;const sign=lane%2?1:-1;const side=lane<2?1:-1;car.position.set(u*sign,-7.92,side*17+sign*.8);car.rotation.y=sign*Math.PI/2;}}

// Calles visibles bajo el cristal: geometría alineada con los carriles animados.
const asphalt=new THREE.MeshStandardMaterial({color:0x242830,roughness:.96});const lanePaint=new THREE.MeshBasicMaterial({color:0x9b896a});
for(const z of [-17,17]){const road=new THREE.Mesh(new THREE.BoxGeometry(104,.12,5.8),asphalt);road.position.set(0,-8.29,z);traffic.add(road);for(let x=-48;x<=48;x+=6){const mark=new THREE.Mesh(new THREE.BoxGeometry(2.2,.012,.045),lanePaint);mark.position.set(x,-8.22,z);traffic.add(mark);}for(let x=-45;x<=45;x+=10){const pole=new THREE.Mesh(new THREE.CylinderGeometry(.035,.05,2.6,6),rimMat);pole.position.set(x,-6.95,z+3);traffic.add(pole);const glow=new THREE.Mesh(new THREE.SphereGeometry(.12,8,6),new THREE.MeshBasicMaterial({color:0xffcf88}));glow.position.set(x,-5.65,z+3);traffic.add(glow);}}
// Aceras y pasos peatonales: referencias visuales bajo la barandilla.
const sidewalkMat=new THREE.MeshStandardMaterial({color:0x55535a,roughness:.92});
const curbGeo=new THREE.BoxGeometry(104,.16,1.15), crossingGeo=new THREE.BoxGeometry(.28,.012,4.8);
for(const z of [-17,17]){for(const side of [-1,1]){const curb=new THREE.Mesh(curbGeo,sidewalkMat);curb.position.set(0,-8.20,z+side*3.45);traffic.add(curb);}for(const x of [-36,36])for(let k=0;k<8;k++){const stripe=new THREE.Mesh(crossingGeo,lanePaint);stripe.position.set(x+k*.48,-8.215,z);traffic.add(stripe);}}
// Mesa
const tableMat = new THREE.MeshStandardMaterial({ color: 0xb67a45, map: woodTexture(), roughness: 0.48, metalness: 0.05 });
const table = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.065, 64), tableMat);
table.position.y = 0.74; terrace.add(table);
const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.72, 12), tableMat);
leg.position.y = 0.37; terrace.add(leg);
const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.03, 24), tableMat);
foot.position.y = 0.015; terrace.add(foot);

// Sillones tapizados, accesorios y luz ambiental de mesa.
const weave=surfaceTexture("fabric");weave.repeat.set(3,3);
const fabric = new THREE.MeshStandardMaterial({color:0x8d7967,map:weave,roughness:0.95});
const cushion = new THREE.MeshStandardMaterial({color:0xe2c7a8,map:weave,roughness:0.9});
function decorBox(w,h,d,x,y,z,mat,parent=terrace){
 const r=Math.min(w,h,d)*.18, a=w/2-r,b=h/2-r;const sh=new THREE.Shape();sh.moveTo(-a,-b);sh.lineTo(a,-b);sh.lineTo(a,b);sh.lineTo(-a,b);sh.closePath();const geo=new THREE.ExtrudeGeometry(sh,{depth:d-2*r,bevelEnabled:true,bevelSize:r,bevelThickness:r,bevelSegments:3,steps:1});geo.translate(0,0,-(d-2*r)/2);const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m;
}
for(const sign of [-1,1]){
 const chair=new THREE.Group(); chair.position.z=sign*1.1; chair.rotation.y=sign===1?0:Math.PI; terrace.add(chair);
 decorBox(.65,.15,.62,0,.39,0,fabric,chair);
 decorBox(.59,.10,.55,0,.49,0,cushion,chair);
 decorBox(.65,.58,.13,0,.70,.31,fabric,chair);
 for(const x of [-.34,.34]) decorBox(.09,.30,.60,x,.59,0,fabric,chair);
 const mug=new THREE.Mesh(new THREE.CylinderGeometry(.055,.048,.105,24),new THREE.MeshStandardMaterial({color:0xf4e5cf,roughness:.35}));
 mug.position.set(.30*sign,.835,.35*sign); terrace.add(mug);
 const handle=new THREE.Mesh(new THREE.TorusGeometry(.032,.009,8,20),mug.material); handle.position.copy(mug.position); handle.position.x+=.06; terrace.add(handle);
}
const lamp=new THREE.Mesh(new THREE.CylinderGeometry(.065,.08,.13,24),new THREE.MeshBasicMaterial({color:0xffd49a})); lamp.position.set(-.42,.84,0); terrace.add(lamp);
const lampLight=new THREE.PointLight(0xffbc78,1.1,2,2); lampLight.position.set(-.42,.96,0); terrace.add(lampLight);

// Detalles de estudio: alfombra, costuras, posavasos y luz indirecta.
const rugTex=surfaceTexture('fabric');rugTex.repeat.set(5,5);
const rug=new THREE.Mesh(new THREE.CircleGeometry(1.48,64),new THREE.MeshStandardMaterial({color:0x62554b,map:rugTex,roughness:1}));rug.rotation.x=-Math.PI/2;rug.position.y=.006;terrace.add(rug);
const brass=new THREE.MeshStandardMaterial({color:0x9c774c,metalness:.65,roughness:.35});
const tableRim=new THREE.Mesh(new THREE.TorusGeometry(.692,.009,8,64),brass);tableRim.rotation.x=Math.PI/2;tableRim.position.y=.74;terrace.add(tableRim);
const coasterMat=new THREE.MeshStandardMaterial({color:0x362820,roughness:.85});
for(const sign of [-1,1]){const coaster=new THREE.Mesh(new THREE.CylinderGeometry(.078,.078,.008,32),coasterMat);coaster.position.set(.30*sign,.778,.35*sign);terrace.add(coaster);}
const stripMat=new THREE.MeshBasicMaterial({color:0xffbd75});
for(const z of [-3.39,3.39]){const strip=new THREE.Mesh(new THREE.BoxGeometry(8.7,.018,.025),stripMat);strip.position.set(0,.025,z);terrace.add(strip);}
for(const x of [-4.39,4.39]){const strip=new THREE.Mesh(new THREE.BoxGeometry(.025,.018,6.7),stripMat);strip.position.set(x,.025,0);terrace.add(strip);}
// Volúmenes cercanos bajo la terraza, independientes del panorama distante.
const nearCity=new THREE.Group();scene.add(nearCity);
const roofMat=new THREE.MeshStandardMaterial({color:0x30323a,roughness:.95});
for(const z of [-25,25])for(let x=-40;x<=40;x+=16){const h=5+Math.abs(x%7);const b=new THREE.Mesh(new THREE.BoxGeometry(12,h,8),bldMat);b.position.set(x,-8.35+h/2-2,z);nearCity.add(b);const roof=new THREE.Mesh(new THREE.BoxGeometry(12.2,.18,8.2),roofMat);roof.position.set(x,-10.35+h,z);nearCity.add(roof);}
// Halos suaves en las calles, sin añadir luces dinámicas costosas.
const haloCanvas=document.createElement('canvas');haloCanvas.width=haloCanvas.height=64;const hg=haloCanvas.getContext('2d');const grad=hg.createRadialGradient(32,32,0,32,32,32);grad.addColorStop(0,'rgba(255,190,100,.55)');grad.addColorStop(1,'rgba(255,190,100,0)');hg.fillStyle=grad;hg.fillRect(0,0,64,64);const haloTex=new THREE.CanvasTexture(haloCanvas);
const haloMat=new THREE.MeshBasicMaterial({map:haloTex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
for(const z of [-17,17])for(let x=-45;x<=45;x+=10){const halo=new THREE.Mesh(new THREE.PlaneGeometry(5,5),haloMat);halo.rotation.x=-Math.PI/2;halo.position.set(x,-8.205,z+2);traffic.add(halo);}
// Sombras de contacto precalculadas: sin mapas de sombras dinámicos.
const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=128;
const sg=shadowCanvas.getContext('2d'), sr=sg.createRadialGradient(64,64,8,64,64,64);
sr.addColorStop(0,'rgba(0,0,0,.55)');sr.addColorStop(.45,'rgba(0,0,0,.32)');sr.addColorStop(1,'rgba(0,0,0,0)');sg.fillStyle=sr;sg.fillRect(0,0,128,128);
const contactMat=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
function contactShadow(x,z,w,d,y=.012){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),contactMat);m.rotation.x=-Math.PI/2;m.position.set(x,y,z);terrace.add(m);}
contactShadow(0,0,1.65,1.65);for(const z of [-1.1,1.1])contactShadow(0,z,1.1,1.05);
for(const x of [-4,4])for(const z of [-3,3])contactShadow(x,z,.95,.95);
// Zócalo arquitectónico bajo la cubierta, para evitar una plataforma flotante.
const facadeMat=new THREE.MeshStandardMaterial({color:0x333039,roughness:.85});
const podium=new THREE.Mesh(new THREE.BoxGeometry(8.85,8,6.85),facadeMat);podium.position.y=-4.22;terrace.add(podium);
const fascia=new THREE.Mesh(new THREE.BoxGeometry(9.08,.22,7.08),rimMat);fascia.position.y=-.24;terrace.add(fascia);
// Patas metálicas y costuras de los sillones.
const stitchMat=new THREE.MeshStandardMaterial({color:0xc4aa8e,roughness:.95});
for(const z of [-1.1,1.1]){for(const x of [-.24,.24])for(const dz of [-.22,.22]){const m=new THREE.Mesh(new THREE.CylinderGeometry(.025,.018,.31,8),rimMat);m.position.set(x,.155,z+dz);terrace.add(m);}for(const x of [-.265,.265]){const m=new THREE.Mesh(new THREE.BoxGeometry(.008,.008,.47),stitchMat);m.position.set(x,.545,z);terrace.add(m);}}
// Pequeñas luces de balizamiento con halo, sin fuentes dinámicas adicionales.
for(const x of [-4.1,4.1])for(const z of [-2.1,0,2.1]){const base=new THREE.Mesh(new THREE.CylinderGeometry(.055,.065,.22,12),rimMat);base.position.set(x,.11,z);terrace.add(base);const cap=new THREE.Mesh(new THREE.CylinderGeometry(.052,.052,.035,12),stripMat);cap.position.set(x,.23,z);terrace.add(cap);const glow=new THREE.Mesh(new THREE.PlaneGeometry(.8,.8),haloMat);glow.rotation.x=-Math.PI/2;glow.position.set(x,.016,z);terrace.add(glow);}
// Dos micrófonos de podcast sobre la mesa
for (const sx of [-0.35, 0.35]) {
  const mic = new THREE.Group();
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.32, 8), rimMat);
  stand.position.y = 0.18;
  const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.09, 8, 24), new THREE.MeshStandardMaterial({ color: 0x777777, map:surfaceTexture("metal"), roughness: 0.65, metalness: 0.45 }));
  head.position.y = 0.36;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.015, 16), rimMat);
  mic.add(stand, head, base);for(const yy of [.30,.42]){const ring=new THREE.Mesh(new THREE.TorusGeometry(.037,.003,6,24),rimMat);ring.rotation.x=Math.PI/2;ring.position.y=yy;mic.add(ring);}const cable=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0,.27,0),new THREE.Vector3(.07,.13,0),new THREE.Vector3(.09,.02,.06),new THREE.Vector3(.16,.015,.12)]),12,.004,5,false),rimMat);mic.add(cable);
  mic.position.set(sx, 0.765, 0);
  terrace.add(mic);
}

// Barra lateral: geometría cercana con profundidad real, sin tapar el skyline frontal.
const bar = new THREE.Group(); bar.position.set(-3.55,0,0); terrace.add(bar);
const barWood = new THREE.MeshStandardMaterial({color:0x583525,roughness:.65});
const barTop = new THREE.MeshStandardMaterial({color:0x302725,roughness:.3});
function barBox(w,h,d,x,y,z,mat) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat); m.position.set(x,y,z); bar.add(m); return m;
}
barBox(.65,1.03,2.5,0,.515,0,barWood);
barBox(.85,.08,2.65,0,1.07,0,barTop);
const strip = new THREE.MeshBasicMaterial({color:0xffbd72});
barBox(.025,.035,2.45,.43,1.02,0,strip);
for(let i=0;i<9;i++) {
  const mat = new THREE.MeshStandardMaterial({color:[0x44674a,0x98602e,0x536b82][i%3],roughness:.25});
  const b = new THREE.Mesh(new THREE.CylinderGeometry(.055,.065,.23,12),mat);
  b.position.set(-.15,1.225,-1.05+i*.25); bar.add(b);
  const n = new THREE.Mesh(new THREE.CylinderGeometry(.025,.035,.1,10),mat); n.position.copy(b.position); n.position.y+=.16; bar.add(n);
}
const barLight = new THREE.PointLight(0xffbb77,3,4,2); barLight.position.set(.4,1.65,0); bar.add(barLight);

// Plantas en macetas
function plant(x, z, s = 1) {
  const g = new THREE.Group();
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28 * s, 0.2 * s, 0.4 * s, 14), new THREE.MeshStandardMaterial({ color: 0x9a5a3c, roughness: 1 }));
  pot.position.y = 0.2 * s;
  g.add(pot);const leafMat=new THREE.MeshStandardMaterial({color:0x32623b,roughness:.68,side:THREE.DoubleSide});const leafGeo=new THREE.SphereGeometry(1,10,6);for(let i=0;i<18;i++){const ang=i*2.39996;const h=.42+(i%5)*.12;const leaf=new THREE.Mesh(leafGeo,leafMat);leaf.scale.set(.095*s,.29*s,.022*s);leaf.position.set(Math.cos(ang)*.19*s,h*s,Math.sin(ang)*.19*s);leaf.rotation.set(Math.sin(ang)*.8,ang,Math.cos(ang)*.8);g.add(leaf);}g.position.set(x,0,z);terrace.add(g);
}
plant(-4, -3, 1.2); plant(4, -3, 1); plant(-4, 3, 1.1); plant(4, 3, 1.3); plant(3.8, 0.2, 0.9);

// Guirnaldas de luces cálidas
const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffd9a0 });
const bulbGeo = new THREE.SphereGeometry(0.045, 8, 6);
function stringLights(a, b, sag = 0.5, count = 14) {
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const p = new THREE.Vector3().lerpVectors(a, b, t);
    p.y -= Math.sin(t * Math.PI) * sag;
    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.position.copy(p); terrace.add(bulb);
  }
}
for (const [x, z] of [[-4.4, -3.4], [4.4, -3.4], [-4.4, 3.4], [4.4, 3.4]]) {
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.6, 8), rimMat);
  pole.position.set(x, 1.3, z); terrace.add(pole);
}
const P = (x, z) => new THREE.Vector3(x, 2.55, z);
stringLights(P(-4.4, -3.4), P(4.4, -3.4)); stringLights(P(-4.4, 3.4), P(4.4, 3.4));
stringLights(P(-4.4, -3.4), P(-4.4, 3.4)); stringLights(P(4.4, -3.4), P(4.4, 3.4));
stringLights(P(-4.4, -3.4), P(4.4, 3.4), 0.7, 20); stringLights(P(4.4, -3.4), P(-4.4, 3.4), 0.7, 20);
const warm1 = new THREE.PointLight(0xffc27a, 6, 9, 1.6); warm1.position.set(0, 2.2, 0); scene.add(warm1);

/* ---------- Ambientes (atardecer / noche) ---------- */
const MOODS = {
  atardecer: {
    top: 0x1d2a63, horizon: 0xf08a5d, bottom: 0x2a1d2e, sunCol: 0xffb36b, sunAmt: 1, stars: 0,
    fog: 0x8a4f5f, fogNear: 60, fogFar: 520, hemi: 0.9, sun: 1.6, win: 0.8, warm: 5,
  },
  noche: {
    top: 0x03060f, horizon: 0x1a2848, bottom: 0x05070e, sunCol: 0x000000, sunAmt: 0, stars: 1,
    fog: 0x0f1830, fogNear: 50, fogFar: 460, hemi: 0.35, sun: 0.0, win: 1.5, warm: 9,
  },
};
function setMood(name, fromRemote = false) {
  const m = MOODS[name]; if (!m) return;
  currentMood = name;
  const usePano = name === 'noche' && !!panoMesh;
  sky.visible = !usePano; skyline.visible = !usePano;
  if (panoMesh) panoMesh.visible = usePano;
  if (panoVideo) { if (usePano) panoVideo.play().catch(() => {}); else panoVideo.pause(); }
  $('panoIzq').hidden = $('panoDer').hidden = !usePano;
  skyMat.uniforms.top.value.set(m.top);
  skyMat.uniforms.horizon.value.set(m.horizon);
  skyMat.uniforms.bottom.value.set(m.bottom);
  skyMat.uniforms.sunCol.value.set(m.sunCol);
  skyMat.uniforms.sunAmt.value = m.sunAmt;
  stars.visible = m.stars > 0 && !usePano;
  scene.fog = new THREE.Fog(m.fog, m.fogNear, m.fogFar);
  hemi.intensity = usePano ? 0.55 : m.hemi; sun.intensity = m.sun;
  bldMat.emissiveIntensity = m.win; warm1.intensity = m.warm;
  if (!fromRemote) send({ t: 'mood', m: name });
}

/* ---------- Avatares ---------- */
function makeAvatar(color) {
  const g = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: 0xe0b89a, roughness: 0.8 });
  const cloth = new THREE.MeshStandardMaterial({ color, roughness: 0.9 });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 16), skin);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.09, 0.09), new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.4 }));
  visor.position.set(0, 0.0, -0.07);
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.012, 6, 20), new THREE.MeshStandardMaterial({ color: 0x222 }));
  strap.rotation.x = Math.PI / 2; strap.position.y = 0.02;
  const headG = new THREE.Group(); headG.add(head, visor, strap);
  const earGeo=new THREE.SphereGeometry(.027,12,10);for(const side of [-1,1]){const ear=new THREE.Mesh(earGeo,skin);ear.scale.set(.55,1,.7);ear.position.set(side*.105,-.015,0);headG.add(ear);}
  const mouth=new THREE.Mesh(new THREE.SphereGeometry(.025,16,10),new THREE.MeshStandardMaterial({color:0x693d37,roughness:.9}));mouth.position.set(0,-.065,-.086);mouth.scale.set(1,.22,.3);headG.add(mouth);
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.35, 6, 12), cloth);
  const handGeo = new THREE.SphereGeometry(0.04, 12, 10);
  const hA = new THREE.Mesh(handGeo, skin), hB = new THREE.Mesh(handGeo, skin);
  g.add(headG, torso, hA, hB);
  g.userData = { headG, torso, hA, hB, mouth };
  g.visible = false;
  return g;
}
const remote = makeAvatar(0x3b6ea5);
const localAvatar = makeAvatar(0x59473e); scene.add(localAvatar);
const director = new URLSearchParams(location.search).get('modo')==='realizacion';
const observers = new Set();
let observerConn, observerCall;
const subjectCam=new THREE.PerspectiveCamera(70,16/9,.05,1200);
const studioCam = new THREE.PerspectiveCamera(48,16/9,.05,1200);
const views = [[3.1,1.65,0,0,1,0],[1.45,1.45,-.35,0,1.2,1.1],[1.45,1.45,.35,0,1.2,-1.1]];
function selectView(i){const v=views[i];studioCam.position.set(...v.slice(0,3));studioCam.lookAt(...v.slice(3));}
selectView(0);
$('cameraSelect').onchange=e=>{if(Number(e.target.value)<3)selectView(Number(e.target.value)); else if(e.target.value==='4')selectView(0);};
scene.add(remote);

/* ---------- Mandos (en VR) y botón de grabar ---------- */
const ctrls = [0, 1].map((i) => {
  const c = renderer.xr.getController(i);
  const line = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -2.5)]),
    new THREE.LineBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0.6 }));
  c.add(line);
  rig.add(c);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd9a0 }));
  c.add(ball);
  return c;
});

// Botón físico sobre la mesa, ambos lo ven
const recBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.035, 32),
  new THREE.MeshStandardMaterial({ color: 0xcc2233, emissive: 0x330005, roughness: 0.4 }));
recBtn.position.set(0, 0.78, 0.0);
terrace.add(recBtn);

// Cartel de estado (canvas) frente al botón
const boardCanvas = document.createElement('canvas');
boardCanvas.width = 512; boardCanvas.height = 128;
const boardTex = new THREE.CanvasTexture(boardCanvas);
boardTex.colorSpace = THREE.SRGBColorSpace;
const board = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.15), new THREE.MeshBasicMaterial({ map: boardTex, transparent: true }));
board.position.set(0, 0.95, 0.0);
board.rotation.y = 0;
terrace.add(board);
const board2 = board.clone(); board2.rotation.y = Math.PI; board2.position.z = -0.006; board.position.z = 0.006; terrace.add(board2);
function drawBoard(text, rec) {
  const g = boardCanvas.getContext('2d');
  g.clearRect(0, 0, 512, 128);
  g.fillStyle = 'rgba(14,16,32,.85)'; g.rect(0, 0, 512, 128); g.fill();
  g.fillStyle = rec ? '#ff4d5e' : '#f3efe6';
  g.font = '600 46px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 256, 68, 490);
  boardTex.needsUpdate = true;
}
drawBoard('Esperando a la otra persona…', false);

/* ---------- Red: PeerJS (datos + voz) ---------- */
let peer = null, conn = null, call = null;
let localStream = null, remoteStream = null, audioCtx = null;
const remoteAudioEl = new Audio(); remoteAudioEl.autoplay = true;

function setEstado(txt, warn = false) { const e = $('estado'); e.textContent = txt; e.classList.toggle('warn', warn); }
function send(obj) { if (conn && conn.open) conn.send(obj); if(obj.t==='pose' || obj.t==='mood' || obj.t==='pano') for(const c of observers) if(c.open)c.send({...obj,role:'host'}); }

async function getMic() {
  if (localStream) { await audioCtx.resume(); return localStream; }
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  await audioCtx.resume();
  localStream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
    video: false,
  });
  return localStream;
}
function newCode() {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 8 }, (_, i) => abc[crypto.getRandomValues(new Uint32Array(1))[0] % abc.length]).join('');
}
const params = new URLSearchParams(location.search);
const salaParam = (params.get('sala') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
let connOpen = false;

let xrBusy = false;
let wantHands = false;
async function enterVR(solo = false) {
  if (xrBusy || renderer.xr.isPresenting) return;
  if (!window.isSecureContext || !navigator.xr) return setEstado('VR no disponible. Abre la URL HTTPS en Meta Quest Browser.', true);
  xrBusy = true;
  try {
    if (solo) {
      placeRig('host'); setMood('noche', true); remote.visible = false;
      drawBoard('Modo individual', false);
    }
    // Solicitud directa desde el gesto del usuario, sin esperar comprobaciones previas.
    const session = await navigator.xr.requestSession('immersive-vr', ...(wantHands ? [{optionalFeatures:['hand-tracking']}] : [])).catch(e => { throw new Error('Paso 1 (requestSession): ' + e.name + ' — ' + e.message); });
    try {
      await renderer.xr.setSession(session);
      // El espacio local tiene su origen cerca de la cabeza al iniciar.
      const base = renderer.xr.getReferenceSpace();
      renderer.xr.setReferenceSpace(base.getOffsetReferenceSpace(new XRRigidTransform({ x: 0, y: -1.2, z: 0 })));
    } catch (e) { await session.end().catch(() => {}); throw new Error('Paso 2 (Three.js / espacio local): ' + e.name + ' — ' + e.message); }
    setEstado(solo ? 'Modo individual activo, sin grabación.' : 'VR activo.');
  } catch (e) { setEstado('No se pudo entrar en VR: ' + e.name + ' — ' + e.message, true); }
  finally { xrBusy = false; }
}
const vrButton = document.createElement('button');
vrButton.textContent = 'Entrar en VR (sala)';
vrButton.onclick = () => enterVR(false);
$('vrslot').appendChild(vrButton);
$('handsVR').onclick=()=>{wantHands=true;enterVR(false).finally(()=>wantHands=false);};
$('btnPrueba').onclick = () => {
  if (peer || conn) return setEstado('Ya hay una sala abierta. Recarga para probar individualmente.', true);
  enterVR(true);
};
renderer.xr.addEventListener('sessionend', () => setEstado('Has salido de VR. Puedes volver a entrar.'));
let peerLoading;
function loadPeer() {
  if (window.Peer) return Promise.resolve();
  if (!peerLoading) peerLoading = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
    script.onload = () => window.Peer ? resolve() : reject(new Error('PeerJS no disponible'));
    script.onerror = () => reject(new Error('No se pudo cargar PeerJS'));
    document.head.appendChild(script);
  }).catch(e => { peerLoading = null; throw e; });
  return peerLoading;
}
function showRoom() {
  $('lobby').hidden = true; $('sala').hidden = false; $('intro').hidden = true;
  $('btnPrueba').hidden = true;
}
function wireConn(c) {
  if (conn && conn !== c) { c.close(); return; }
  conn = c;
  const onOpen = () => {
    connOpen = true;
    setEstado('Conectados. Ya podéis hablar. Pulsad «Entrar en VR».');
    $('codigo').hidden = true; $('invitar').hidden = true;
    remote.visible = true;
    showRoom();
    if (myRole === 'host') { send({t:'mood', m:currentMood}); send({t:'pano', y:panoYaw}); }
    maybeStartSession();
  };
  if (conn.open) onOpen(); else conn.on('open', onOpen);
  conn.on('data', onData);
  conn.on('close', () => {
    connOpen = false; remote.visible = false; stopVideo(); $('btnInicio').disabled = true;
    setEstado('La otra persona se desconectó. La sesión grabada está lista para descargar.', true);
    endSession();
  });
  conn.on('error', (e) => setEstado('Error de conexión: ' + e, true));
}
function wireCall(c) {
  if (!c) return setEstado('No se pudo iniciar la voz.', true);
  call = c;
  c.on('close', () => { endSession(); stopVideo(); remoteStream = null; $('btnInicio').disabled = true; setEstado('Voz desconectada. Guarda la grabación y recarga para otra sala.', true); });
  call.on('stream', (s) => {
    remoteStream = s;
    remoteAudioEl.srcObject = s;
    remoteAudioEl.play().catch(() => {});
    maybeStartSession();
  });
  call.on('error', (e) => setEstado('Error de voz: ' + e, true));
}

// Quien abre el enlace sin «?sala=» es el anfitrión: su navegador es quien abre la sala
// y genera el enlace de invitación. Quien abre el enlace de invitación entra directo.
if (salaParam) {
  $('btnCrear').hidden = true;
  $('inpCodigo').value = salaParam; $('inpCodigo').hidden = true;
  $('btnUnir').textContent = 'Unirme a la sesión';
  $('btnUnir').classList.add('primary');
  $('intro').textContent = 'Te han invitado a una sesión de podcast en la terraza. Pulsa para entrar (te pedirá el micrófono).';
}

$('btnCrear').onclick = async () => {
  try { await getMic(); } catch { return setEstado('Necesito permiso de micrófono para continuar.', true); }
  try { await loadPeer(); } catch(e) { return setEstado(e.message, true); }
  if (peer) peer.destroy();
  const code = newCode();
  placeRig('host');
  peer = new Peer(ID_PREFIX + code);
  peer.on('open', () => {
    const link = location.origin + location.pathname + '?sala=' + code;
    $('codigo').hidden = false; $('codigo').textContent = code;
    $('enlace').value = link; $('directorLink').href=link+'&modo=realizacion'; $('directorLink').hidden=false; $('invitar').hidden = false;
    setEstado('Sala abierta. Manda el enlace a la otra persona y espera…');
    $('lobby').hidden = true;
  });
  peer.on('connection', c=>{if(c.metadata?.director){if(observers.size){c.close();return;} observers.add(c);c.on('close',()=>observers.delete(c));c.on('open',()=>{c.send({t:'mood',m:currentMood});c.send({t:'pano',y:panoYaw});});}else wireConn(c);});
  peer.on('call', (c) => { if (call || (conn && conn.peer !== c.peer)) { c.close(); return; } c.answer(localStream); wireCall(c); });
  peer.on('disconnected', () => { try { peer.reconnect(); } catch {} });
  peer.on('error', (e) => {
    if (e.type === 'unavailable-id') setEstado('Ese código ya existe, pulsa «Crear sala» otra vez.', true);
    else setEstado('Error: ' + e.type, true);
    $('lobby').hidden = false;
  });
};

$('btnUnir').onclick = async () => {
  const code = $('inpCodigo').value.trim().toUpperCase();
  if (code.length !== 8) return setEstado('Escribe el código de 8 caracteres.', true);
  try { await getMic(); } catch { return setEstado('Necesito permiso de micrófono para continuar.', true); }
  try { await loadPeer(); } catch(e) { return setEstado(e.message, true); }
  if (peer) peer.destroy();
  placeRig('guest');
  setEstado('Conectando…');
  peer = new Peer();
  peer.on('open', () => {
    const c = peer.connect(ID_PREFIX + code, { reliable: true });
    wireConn(c);
    wireCall(peer.call(ID_PREFIX + code, localStream));
  });
  peer.on('error', (e) => {
    setEstado(e.type === 'peer-unavailable' ? 'No encuentro esa sala. ¿Sigue abierta la persona que invita?' : 'Error: ' + e.type, true);
  });
};

$('btnCopiar').onclick = async () => {
  try { await navigator.clipboard.writeText($('enlace').value); setEstado('Enlace copiado.'); }
  catch { $('enlace').select(); setEstado('Selecciona y copia el enlace.', true); }
};
$('btnCompartir').onclick = () => {
  if (navigator.share) navigator.share({ title: 'Podcast en la terraza de Nueva York', url: $('enlace').value }).catch(() => {});
  else $('btnCopiar').click();
};
if (!navigator.share) $('btnCompartir').hidden = true;

/* ---------- Sincronía de poses ---------- */
let lastSend = 0;
const _q = new THREE.Quaternion();
let voiceMeter=null, voiceSource=null, voiceBuffer=null;
function voiceLevel(){if(!localStream||!audioCtx)return 0;if(voiceSource!==localStream){voiceMeter?.source.disconnect();const source=audioCtx.createMediaStreamSource(localStream), analyser=audioCtx.createAnalyser();analyser.fftSize=256;source.connect(analyser);voiceMeter={source,analyser};voiceSource=localStream;voiceBuffer=new Float32Array(256);}voiceMeter.analyser.getFloatTimeDomainData(voiceBuffer);return Math.sqrt(voiceBuffer.reduce((a,b)=>a+b*b,0)/voiceBuffer.length);}
const voices={host:{level:0,at:0},guest:{level:0,at:0}};let autoShot=0, lastCut=0;
function noteVoice(role,level){if(voices[role])voices[role]={level:Number.isFinite(level)?level:0,at:performance.now()};}
function autoCamera(now){if($('cameraSelect').value!=='4')return;const h=now-voices.host.at<1000?voices.host.level:0,g=now-voices.guest.at<1000?voices.guest.level:0;const next=h>.018&&h>g*1.5?1:g>.018&&g>h*1.5?2:0;if(next!==autoShot&&now-lastCut>(next===0?5500:3500)){autoShot=next;lastCut=now;selectView(next);}$('shotStatus').textContent=['Plano general','Anfitrión','Invitado'][autoShot];}
function packPose() {
  const p = (o) => [o.position.x, o.position.y, o.position.z, o.quaternion.x, o.quaternion.y, o.quaternion.z, o.quaternion.w];
  return { t: 'pose', level:voiceLevel(), h: p(camera), a: p(ctrls[0]), b: p(ctrls[1]), fingers: hands.map(h=>h.visible?jointNames.map(n=>{const j=h.joints[n];return j?.visible?[j.position.x,j.position.y,j.position.z,j.jointRadius||.008]:null;}):null), xr: renderer.xr.isPresenting };
}
function onData(d) {
  if (d.t === 'rec-start') startRec();
  else if (d.t === 'rec-stop') endSession();
  else if (d.t === 'pose') {applyRemotePose(d); if(myRole==='host')for(const c of observers)if(c.open)c.send({...d,role:'guest'});}
  else if (d.t === 'mood') setMood(d.m, true);
  else if (d.t === 'pano') setPanoYaw(d.y, true);
}
function applyRemotePose(d, avatar=remote, role=myRole === 'host' ? 'guest' : 'host') {
  noteVoice(role,d.level); avatar.userData.mouth.scale.y=.22+Math.min(1.1,Math.max(0,Number(d.level)||0)*12);
  const s = SEATS[role];
  avatar.position.copy(s.pos);
  avatar.rotation.y = s.rotY;
  const { headG, torso, hA, hB } = avatar.userData;
  headG.position.set(d.h[0], d.h[1], d.h[2]);
  headG.quaternion.set(d.h[3], d.h[4], d.h[5], d.h[6]);
  _q.copy(headG.quaternion);
  const yaw = new THREE.Euler().setFromQuaternion(_q, 'YXZ').y;
  torso.position.set(d.h[0], Math.max(d.h[1] - 0.45, 0.4), d.h[2] + 0.02);
  torso.rotation.set(0, yaw, 0);
  const showHands = d.xr; updateFingers(avatar,d.fingers);
  hA.visible = showHands && !d.fingers?.[0]; hB.visible = showHands && !d.fingers?.[1];
  hA.position.set(d.a[0], d.a[1], d.a[2]);
  hB.position.set(d.b[0], d.b[1], d.b[2]);
}

/* ---------- Grabación: toda la sesión en UN solo archivo de audio ---------- */
// Empieza sola cuando las dos personas están conectadas y se oyen; termina al
// pulsar «Terminar y guardar» o cuando la otra persona se desconecta.
const rec = { on: false, t0: 0, mr: null, nodes: [], chunks: [] };
const downloads = [];

function pickMime() {
  for (const m of ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/webm']) {
    if (window.MediaRecorder && MediaRecorder.isTypeSupported(m)) return m;
  }
  return '';
}
function maybeStartSession() {
  if (rec.on || !connOpen || !remoteStream || !localStream) return;
  $('btnInicio').disabled = false;
  drawBoard('Listos · pulsa REC', false);
  setEstado('Voz conectada. Podéis iniciar la grabación.');
}
function startRec() {
  if (rec.on || rec.saving || !connOpen || !remoteStream || !localStream) return;
  if (!window.MediaRecorder) return setEstado('Grabación no soportada.', true);
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => setEstado('No se pudo activar el audio.', true));
  const dest = audioCtx.createMediaStreamDestination();
  const srcL = audioCtx.createMediaStreamSource(localStream); srcL.connect(dest);
  const srcR = audioCtx.createMediaStreamSource(remoteStream); srcR.connect(dest);
  rec.nodes = [srcL, srcR]; rec.chunks = [];
  const mime = pickMime();
  try { rec.mr = new MediaRecorder(dest.stream, mime ? { mimeType: mime } : undefined); } catch(e) { rec.nodes.forEach(n=>n.disconnect()); return setEstado('Error de grabación: '+e.message,true); }
  rec.mr.ondataavailable = (e) => e.data.size && rec.chunks.push(e.data);
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  rec.mr.onstop = () => {
    const type = rec.mr.mimeType || 'audio/webm';
    const ext = type.includes('ogg') ? 'ogg' : 'webm';
    const d = { name: `podcast-${stamp}.${ext}`, url: URL.createObjectURL(new Blob(rec.chunks, { type })) };
    downloads.push(d); renderDownloads(); rec.saving = false; $('btnInicio').disabled = !connOpen || !remoteStream; 
    if (!renderer.xr.isPresenting) { const a = document.createElement('a'); a.href = d.url; a.download = d.name; a.click(); }
  };
  try { rec.mr.start(1000); } catch(e) { rec.nodes.forEach(n=>n.disconnect()); return setEstado('No se pudo grabar: '+e.message,true); }
  rec.on = true; rec.t0 = performance.now(); rec.linkedVideo=$('autoVideo').checked&&!videoRec;if(rec.linkedVideo)startVideo();
  $('btnFin').disabled = false; $('btnInicio').disabled = true;
  recBtn.material.emissive.set(0xff1133);
}
function endSession() {
  if (!rec.on) return;
  rec.on = false; rec.saving = true; if(rec.linkedVideo)stopVideo();rec.linkedVideo=false;
  try { rec.mr.stop(); } catch {}
  rec.nodes.forEach((n) => { try { n.disconnect(); } catch {} });
  $('btnFin').disabled = true;
  recBtn.material.emissive.set(0x330005);
  drawBoard('Sesión guardada · sal de VR para descargarla', false);
}
function renderDownloads() {
  const box = $('descargas');
  box.innerHTML = '<h2>Grabación de la sesión</h2>';
  for (const d of downloads) {
    const a = document.createElement('a');
    a.href = d.url; a.download = d.name; a.textContent = '⬇ ' + d.name;
    box.appendChild(a);
  }
}
function toggleRec() { if (!rec.on && (!connOpen || !remoteStream || !localStream)) { drawBoard('Conecta al invitado para grabar',false); menuNotice='Conecta al invitado para grabar'; refreshMenu(); return; } if (rec.on) { endSession(); send({t:'rec-stop'}); } else if (!rec.saving && connOpen && remoteStream) { startRec(); if(rec.on) send({t:'rec-start'}); } }
$('btnInicio').onclick = toggleRec;
$('btnFin').onclick = toggleRec;
const jointNames=['wrist',...['thumb','index-finger','middle-finger','ring-finger','pinky-finger'].flatMap(f=> (f==='thumb'?['metacarpal','phalanx-proximal','phalanx-distal','tip']:['metacarpal','phalanx-proximal','phalanx-intermediate','phalanx-distal','tip']).map(n=>f+'-'+n))];
const jointGeo=new THREE.SphereGeometry(1,8,6), jointMat=new THREE.MeshStandardMaterial({color:0xc99c7d,roughness:.8});
const hands=[0,1].map(i=>{const h=renderer.xr.getHand(i);rig.add(h);h.addEventListener('connected',()=>{});return h;});
function fingerMeshes(parent){return jointNames.map(()=>{const m=new THREE.Mesh(jointGeo,jointMat);m.visible=false;parent.add(m);return m;});}
const ownFingers=hands.map(()=>fingerMeshes(rig));
function drawFingers(meshes,data){meshes.forEach((m,i)=>{const j=data?.[i];m.visible=!!j;if(j){m.position.set(...j.slice(0,3));m.scale.setScalar(j[3]);}});}
function updateFingers(avatar,data){if(!avatar.userData.fingers)avatar.userData.fingers=[fingerMeshes(avatar),fingerMeshes(avatar)];avatar.userData.fingers.forEach((m,i)=>drawFingers(m,data?.[i]));if(data?.[0])avatar.userData.hA.visible=false;if(data?.[1])avatar.userData.hB.visible=false;}
const pinched=[false,false];
function trackHands(pose){ownFingers.forEach((m,i)=>{drawFingers(m,pose.fingers[i]);const h=hands[i],a=h.joints['thumb-tip'],b=h.joints['index-finger-tip'];if(!pose.fingers[i]||!a?.visible||!b?.visible){pinched[i]=false;return;}const pinch=a.position.distanceTo(b.position)<.025;if(pinch&&!pinched[i]){const pos=b.getWorldPosition(new THREE.Vector3());if(pos.distanceTo(recBtn.getWorldPosition(new THREE.Vector3()))<.14&&performance.now()-lastAction>350){lastAction=performance.now();toggleRec();}}pinched[i]=pinch;});}
const ray = new THREE.Raycaster();
// Panel anclado al asiento, no a la cabeza; se excluye de la cámara de producción.
const menu=new THREE.Group();rig.add(menu);menu.position.set(.43,1.24,-.85);menu.rotation.y=-.16;menu.visible=false;
const menuCanvas=document.createElement('canvas');menuCanvas.width=768;menuCanvas.height=768;
const menuTex=new THREE.CanvasTexture(menuCanvas);menuTex.colorSpace=THREE.SRGBColorSpace;
const menuFace=new THREE.Mesh(new THREE.PlaneGeometry(.66,.66),new THREE.MeshBasicMaterial({map:menuTex,transparent:true,depthTest:false}));menuFace.renderOrder=20;menu.add(menuFace);
let menuNotice='',menuStamp='';
const menuRows=[['record',180],['video',282],['close',384],['exit',486]];
function refreshMenu(){const g=menuCanvas.getContext('2d');g.clearRect(0,0,768,768);g.fillStyle='#171c23';g.beginPath();g.roundRect(8,8,752,752,36);g.fill();g.strokeStyle='#9b8060';g.lineWidth=2;g.stroke();g.fillStyle='#e9c28b';g.font='bold 24px sans-serif';g.fillText('PODCAST VR  /  ESTUDIO',48,52);g.fillStyle='#f6f3ed';g.font='bold 44px sans-serif';g.fillText('Terraza NY',48,105);g.font='26px sans-serif';g.fillStyle=rec.on?'#ff9da7':'#b6bec8';g.fillText(rec.on?'● Audio grabando':videoRec?'● Vídeo grabando':'Sin grabación',48,147);const labels=[rec.on?'Detener audio':'Grabar audio',videoRec?'Detener vídeo':'Grabar vídeo','Volver a la terraza','Salir de VR'];menuRows.forEach(([key,y],i)=>{g.fillStyle=i===0?(rec.on?'#842d3a':'#493b2c'):'#292f38';g.beginPath();g.roundRect(40,y,688,82,16);g.fill();g.fillStyle='#f6f3ed';g.font='bold 32px sans-serif';g.fillText(labels[i],68,y+51);});g.fillStyle='#e9c28b';g.font='25px sans-serif';g.fillText(menuNotice||'Gatillo o pinza para seleccionar',40,640,688);g.fillStyle='#b6bec8';g.font='23px sans-serif';g.fillText('Salir de VR no cierra la sala.',40,690);menuTex.needsUpdate=true;}
const menuButtonCanvas=document.createElement('canvas');menuButtonCanvas.width=512;menuButtonCanvas.height=128;{const g=menuButtonCanvas.getContext('2d');g.fillStyle='#14263b';g.beginPath();g.roundRect(3,3,506,122,28);g.fill();g.fillStyle='#ffe1b5';g.font='bold 48px sans-serif';g.textAlign='center';g.fillText('☰  MENÚ',256,82);}
const menuButtonTex=new THREE.CanvasTexture(menuButtonCanvas);menuButtonTex.colorSpace=THREE.SRGBColorSpace;
const menuButton=new THREE.Mesh(new THREE.PlaneGeometry(.27,.068),new THREE.MeshBasicMaterial({map:menuButtonTex,transparent:true}));rig.add(menuButton);menuButton.position.set(.34,.98,-.72);menuButton.visible=false;
function toggleMenu(){menu.visible=!menu.visible;menuNotice='';refreshMenu();}
function menuAction(key){menuNotice='';if(key==='record')toggleRec();if(key==='video'){if(videoRec)stopVideo();else{startVideo();if(!videoRec)menuNotice='Vídeo: conecta el audio de la sala';}}if(key==='close')menu.visible=false;if(key==='exit'){menu.visible=false;renderer.xr.getSession()?.end().catch(()=>{});}refreshMenu();}
let lastAction=0;
function activateRay(){if(performance.now()-lastAction<350)return;scene.updateMatrixWorld(true);const targets=menu.visible?[menuFace,menuButton]:[menuButton,recBtn];const hit=ray.intersectObjects(targets.filter(o=>o.visible),false)[0];if(!hit)return;lastAction=performance.now();if(hit.object===menuButton)toggleMenu();else if(hit.object===recBtn)toggleRec();else{const y=(1-hit.uv.y)*768;const row=menuRows.find(r=>y>=r[1]&&y<=r[1]+82);if(row)menuAction(row[0]);}}
for(const c of ctrls)c.addEventListener('select',()=>{c.updateWorldMatrix(true,false);ray.ray.origin.setFromMatrixPosition(c.matrixWorld);ray.ray.direction.set(0,0,-1).transformDirection(c.matrixWorld);activateRay();});
renderer.xr.addEventListener('sessionstart',()=>{menuButton.visible=true;menu.visible=false;});renderer.xr.addEventListener('sessionend',()=>{menuButton.visible=false;menu.visible=false;});
let shortcutDown=false;
function updateMenu(){const session=renderer.xr.getSession();if(!session)return;const left=[...session.inputSources].find(i=>i.handedness==='left'&&i.gamepad);const down=!!left?.gamepad?.buttons[4]?.pressed;if(down&&!shortcutDown)toggleMenu();shortcutDown=down;const stamp=String(rec.on)+String(!!videoRec);if(menu.visible&&stamp!==menuStamp){menuStamp=stamp;refreshMenu();}}
$('moodAtardecer').onclick = () => setMood('atardecer');
$('moodNoche').onclick = () => setMood('noche');
$('panoIzq').onclick = () => setPanoYaw(panoYaw - 15);
$('panoDer').onclick = () => setPanoYaw(panoYaw + 15);
addEventListener('beforeunload', (e) => { if (rec.on || rec.saving || videoRec) { e.preventDefault(); e.returnValue = ''; } });

/* ---------- Realización y vídeo experimental ---------- */
let lastUiStatus=0;
let videoRec=null, captureRenderer=null, videoNodes=[], videoTracks=[], videoChunks=[], lastVideo=0, observerMix=null;
function mixedAudio(streams){const dest=audioCtx.createMediaStreamDestination();const nodes=streams.filter(Boolean).map(s=>{const n=audioCtx.createMediaStreamSource(s);const gain=audioCtx.createGain();gain.gain.value=.7;n.connect(gain).connect(dest);return n;});return {dest,nodes};}
async function connectDirector(){if(peer)return;await loadPeer();audioCtx=new AudioContext();await audioCtx.resume();peer=new Peer();peer.on('open',()=>{observerConn=peer.connect(ID_PREFIX+salaParam,{reliable:true,metadata:{director:true}});observerConn.on('open',()=>setEstado('Realización conectada; esperando voces.'));observerConn.on('data',d=>{if(d.t==='pose'){const av=d.role==='host'?localAvatar:remote;av.visible=true;applyRemotePose(d,av,d.role);}else onData(d);});observerConn.on('close',()=>{stopVideo();setEstado('Sala cerrada.',true);});});peer.on('call',c=>{if(c.peer!==ID_PREFIX+salaParam){c.close();return;}c.answer();c.on('stream',s=>{remoteStream=s;remoteAudioEl.srcObject=s;remoteAudioEl.play().catch(()=>{});setEstado('Realización: audio recibido.');});});peer.on('error',e=>setEstado(e.message,true));}
function startVideo(){if(videoRec)return;try{if(!audioCtx||!remoteStream)throw Error('Espera a que llegue el audio de la sala.');audioCtx.resume();captureRenderer=new THREE.WebGLRenderer({antialias:true});const hd=$('videoQuality').value==='1080';captureRenderer.outputColorSpace=renderer.outputColorSpace;captureRenderer.setSize(hd?1920:1280,hd?1080:720);const mix=mixedAudio(director?[remoteStream]:[localStream,remoteStream]);videoNodes=mix.nodes;const stream=captureRenderer.domElement.captureStream(30);videoTracks=[...stream.getTracks(),...mix.dest.stream.getTracks()];const combined=new MediaStream(videoTracks);const mime=['video/webm;codecs=vp8,opus','video/webm'].find(m=>MediaRecorder.isTypeSupported(m));videoRec=new MediaRecorder(combined,mime?{mimeType:mime,videoBitsPerSecond:4000000}:undefined);videoChunks=[];videoRec.ondataavailable=e=>{if(e.data.size)videoChunks.push(e.data);};videoRec.onstop=()=>{downloads.push({name:'podcast-video-'+Date.now()+'.webm',url:URL.createObjectURL(new Blob(videoChunks,{type:videoRec.mimeType||'video/webm'}))});renderDownloads();videoTracks.forEach(t=>t.stop());videoNodes.forEach(n=>n.disconnect());captureRenderer.dispose();captureRenderer=null;videoRec=null;$('videoStart').disabled=false;$('videoStop').disabled=true;};videoRec.start(1000);$('videoStart').disabled=true;$('videoStop').disabled=false;setEstado('Grabando vídeo.');}catch(e){videoTracks.forEach(t=>t.stop());videoNodes.forEach(n=>n.disconnect());captureRenderer?.dispose();captureRenderer=null;videoRec=null;setEstado(e.message,true);}}
function stopVideo(){if(videoRec?.state==='recording'){videoRec.stop();$('videoStop').disabled=true;}}
$('videoStart').onclick=startVideo;$('videoStop').onclick=stopVideo;
if(director){$('cameraSelect').querySelector('[value="3"]').disabled=true;$('lobby').hidden=true;$('btnPrueba').hidden=true;$('vrslot').hidden=true;$('handsVR').hidden=true;$('directorConnect').hidden=false;$('directorConnect').onclick=()=>connectDirector().catch(e=>setEstado(e.message,true));}
/* ---------- Bucle ---------- */
let lastBoard = 0;
setMood('noche');
renderer.setAnimationLoop((time) => {
  const now = performance.now();
  moveTraffic(time);updateMenu();autoCamera(now);if(now-lastUiStatus>500){lastUiStatus=now;const sec=rec.on?Math.floor((performance.now()-rec.t0)/1000):0;const label=rec.on?'● Audio '+String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0'):rec.saving?'Guardando audio…':'Sin grabación de audio';$('recordStatus').textContent=label+(videoRec?' · Vídeo activo':'');}
  if(!director){const pose=packPose();trackHands(pose);if(now-lastSend>50){lastSend=now;send(pose);applyRemotePose(pose,localAvatar,myRole);}}
  if(!director && myRole==='host' && observers.size && remoteStream && localStream && !observerCall){const c=[...observers].find(c=>c.open);if(c){observerMix=mixedAudio([localStream,remoteStream]);observerCall=peer.call(c.peer,observerMix.dest.stream);observerCall?.on('close',()=>{observerCall=null;observerMix.nodes.forEach(n=>n.disconnect());});}}
  if(captureRenderer && now-lastVideo>33){lastVideo=now;localAvatar.visible=director||$('cameraSelect').value!=='3';camera.getWorldPosition(subjectCam.position);camera.getWorldQuaternion(subjectCam.quaternion);const oldAspect=studioCam.aspect;studioCam.aspect=16/9;studioCam.updateProjectionMatrix();const mv=menu.visible,bv=menuButton.visible,cv=ctrls.map(c=>c.visible),fv=ownFingers.flat().map(m=>m.visible);menu.visible=false;menuButton.visible=false;ctrls.forEach(c=>c.visible=false);ownFingers.flat().forEach(m=>m.visible=false);captureRenderer.render(scene,$('cameraSelect').value==='3'&&!director?subjectCam:studioCam);menu.visible=mv;menuButton.visible=bv;ctrls.forEach((c,i)=>c.visible=cv[i]);ownFingers.flat().forEach((m,i)=>m.visible=fv[i]);studioCam.aspect=oldAspect;studioCam.updateProjectionMatrix();if(!director)localAvatar.visible=false;}
  if (rec.on && now - lastBoard > 500) {
    lastBoard = now;
    const s = Math.floor((now - rec.t0) / 1000);
    drawBoard(`● GRABANDO  ${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`, true);
  }
  recBtn.scale.y = rec.on ? 0.6 : 1;
  renderer.render(scene, director?studioCam:camera);
});

$('btnPrueba').disabled = $('btnCrear').disabled = $('btnUnir').disabled = false;
setEstado('Terraza lista. Pulsa Probar terraza sin compañero para entrar directamente.');
