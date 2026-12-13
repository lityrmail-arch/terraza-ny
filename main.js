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
function woodTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  for (let i = 0; i < 8; i++) {
    const l = 30 + Math.random() * 10;
    g.fillStyle = `hsl(28 40% ${l}%)`; g.fillRect(0, i * 32, 256, 30);
    g.fillStyle = '#00000055'; g.fillRect(0, i * 32 + 30, 256, 2);
    for (let k = 0; k < 40; k++) { g.fillStyle = `hsla(28 30% ${l - 8}% / .35)`; g.fillRect(Math.random() * 256, i * 32 + Math.random() * 28, 30 + Math.random() * 60, 1); }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 2);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const terrace = new THREE.Group();
scene.add(terrace);

const floor = new THREE.Mesh(new THREE.BoxGeometry(9, 0.2, 7), new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.9 }));
floor.position.y = -0.1;
terrace.add(floor);

// Muro perimetral + barandilla
const wallMat = new THREE.MeshStandardMaterial({ color: 0x5b4a43, roughness: 1 });
const rimMat = new THREE.MeshStandardMaterial({ color: 0x2b2b33, roughness: 0.6, metalness: 0.4 });
function wall(x, z, w, d) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.9, d), wallMat);
  m.position.set(x, 0.45, z); terrace.add(m);
  const r = new THREE.Mesh(new THREE.BoxGeometry(w + (w > d ? 0 : 0.1), 0.06, d + (d > w ? 0 : 0.1)), rimMat);
  r.position.set(x, 0.93, z); terrace.add(r);
}
wall(0, -3.45, 9, 0.2); wall(0, 3.45, 9, 0.2); wall(-4.45, 0, 0.2, 7); wall(4.45, 0, 0.2, 7);

// Mesa
const tableMat = new THREE.MeshStandardMaterial({ color: 0x23232b, roughness: 0.4, metalness: 0.5 });
const table = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.05, 32), tableMat);
table.position.y = 0.74; terrace.add(table);
const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.72, 12), tableMat);
leg.position.y = 0.37; terrace.add(leg);
const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.03, 24), tableMat);
foot.position.y = 0.015; terrace.add(foot);

// Dos taburetes (siéntate en una silla real a la altura de estos)
for (const s of Object.values(SEATS)) {
  const stool = new THREE.Group();
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.05, 20), new THREE.MeshStandardMaterial({ color: 0x8a4b2f, roughness: 0.8 }));
  top.position.y = 0.46;
  const st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.44, 8), rimMat);
  st.position.y = 0.22;
  stool.add(top, st);
  stool.position.copy(s.pos);
  terrace.add(stool);
}

// Dos micrófonos de podcast sobre la mesa
for (const sx of [-0.35, 0.35]) {
  const mic = new THREE.Group();
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.32, 8), rimMat);
  stand.position.y = 0.18;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), new THREE.MeshStandardMaterial({ color: 0x111116, roughness: 0.5, metalness: 0.7 }));
  head.position.y = 0.36;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.015, 16), rimMat);
  mic.add(stand, head, base);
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
  const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4 * s, 1), new THREE.MeshStandardMaterial({ color: 0x2f6b3d, roughness: 1, flatShading: true }));
  leaf.position.y = 0.7 * s;
  g.add(pot, leaf); g.position.set(x, 0, z); terrace.add(g);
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
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.35, 6, 12), cloth);
  const handGeo = new THREE.SphereGeometry(0.04, 12, 10);
  const hA = new THREE.Mesh(handGeo, skin), hB = new THREE.Mesh(handGeo, skin);
  g.add(headG, torso, hA, hB);
  g.userData = { headG, torso, hA, hB };
  g.visible = false;
  return g;
}
const remote = makeAvatar(0x3b6ea5);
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
const recBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.03, 24),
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
const board2 = board.clone(); board2.rotation.y = Math.PI; terrace.add(board2);
function drawBoard(text, rec) {
  const g = boardCanvas.getContext('2d');
  g.clearRect(0, 0, 512, 128);
  g.fillStyle = 'rgba(14,16,32,.85)'; g.rect(0, 0, 512, 128); g.fill();
  g.fillStyle = rec ? '#ff4d5e' : '#f3efe6';
  g.font = '600 46px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 256, 68);
  boardTex.needsUpdate = true;
}
drawBoard('Esperando a la otra persona…', false);

/* ---------- Red: PeerJS (datos + voz) ---------- */
let peer = null, conn = null, call = null;
let localStream = null, remoteStream = null, audioCtx = null;
const remoteAudioEl = new Audio(); remoteAudioEl.autoplay = true;

function setEstado(txt, warn = false) { const e = $('estado'); e.textContent = txt; e.classList.toggle('warn', warn); }
function send(obj) { if (conn && conn.open) conn.send(obj); }

async function getMic() {
  if (localStream) return localStream;
  localStream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
    video: false,
  });
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  return localStream;
}
function newCode() {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 4 }, () => abc[(Math.random() * abc.length) | 0]).join('');
}
const params = new URLSearchParams(location.search);
const salaParam = (params.get('sala') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
let connOpen = false;

let xrBusy = false;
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
    const session = await navigator.xr.requestSession('immersive-vr').catch(e => { throw new Error('Paso 1 (requestSession): ' + e.name + ' — ' + e.message); });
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
    connOpen = false; remote.visible = false;
    setEstado('La otra persona se desconectó. La sesión grabada está lista para descargar.', true);
    endSession();
  });
  conn.on('error', (e) => setEstado('Error de conexión: ' + e, true));
}
function wireCall(c) {
  call = c;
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
  const code = newCode();
  placeRig('host');
  peer = new Peer(ID_PREFIX + code);
  peer.on('open', () => {
    const link = location.origin + location.pathname + '?sala=' + code;
    $('codigo').hidden = false; $('codigo').textContent = code;
    $('enlace').value = link; $('invitar').hidden = false;
    setEstado('Sala abierta. Manda el enlace a la otra persona y espera…');
    $('lobby').hidden = true;
  });
  peer.on('connection', wireConn);
  peer.on('call', (c) => { c.answer(localStream); wireCall(c); });
  peer.on('disconnected', () => { try { peer.reconnect(); } catch {} });
  peer.on('error', (e) => {
    if (e.type === 'unavailable-id') setEstado('Ese código ya existe, pulsa «Crear sala» otra vez.', true);
    else setEstado('Error: ' + e.type, true);
    $('lobby').hidden = false;
  });
};

$('btnUnir').onclick = async () => {
  const code = $('inpCodigo').value.trim().toUpperCase();
  if (code.length !== 4) return setEstado('Escribe el código de 4 caracteres.', true);
  try { await getMic(); } catch { return setEstado('Necesito permiso de micrófono para continuar.', true); }
  try { await loadPeer(); } catch(e) { return setEstado(e.message, true); }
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
function packPose() {
  const p = (o) => [o.position.x, o.position.y, o.position.z, o.quaternion.x, o.quaternion.y, o.quaternion.z, o.quaternion.w];
  return { t: 'pose', h: p(camera), a: p(ctrls[0]), b: p(ctrls[1]), xr: renderer.xr.isPresenting };
}
function onData(d) {
  if (d.t === 'pose') applyRemotePose(d);
  else if (d.t === 'mood') setMood(d.m, true);
  else if (d.t === 'pano') setPanoYaw(d.y, true);
}
function applyRemotePose(d) {
  const role = myRole === 'host' ? 'guest' : 'host';
  const s = SEATS[role];
  remote.position.copy(s.pos);
  remote.rotation.y = s.rotY;
  const { headG, torso, hA, hB } = remote.userData;
  headG.position.set(d.h[0], d.h[1], d.h[2]);
  headG.quaternion.set(d.h[3], d.h[4], d.h[5], d.h[6]);
  _q.copy(headG.quaternion);
  const yaw = new THREE.Euler().setFromQuaternion(_q, 'YXZ').y;
  torso.position.set(d.h[0], Math.max(d.h[1] - 0.45, 0.4), d.h[2] + 0.02);
  torso.rotation.set(0, yaw, 0);
  const showHands = d.xr;
  hA.visible = hB.visible = showHands;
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
  if (rec.on || rec.finished || !connOpen || !remoteStream || !localStream) return;
  startRec();
}
function startRec() {
  if (audioCtx.state === 'suspended') audioCtx.resume();
  const dest = audioCtx.createMediaStreamDestination();
  const srcL = audioCtx.createMediaStreamSource(localStream); srcL.connect(dest);
  const srcR = audioCtx.createMediaStreamSource(remoteStream); srcR.connect(dest);
  rec.nodes = [srcL, srcR]; rec.chunks = [];
  const mime = pickMime();
  rec.mr = new MediaRecorder(dest.stream, mime ? { mimeType: mime } : undefined);
  rec.mr.ondataavailable = (e) => e.data.size && rec.chunks.push(e.data);
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  rec.mr.onstop = () => {
    const type = rec.mr.mimeType || 'audio/webm';
    const ext = type.includes('ogg') ? 'ogg' : 'webm';
    const d = { name: `podcast-${stamp}.${ext}`, url: URL.createObjectURL(new Blob(rec.chunks, { type })) };
    downloads.push(d); renderDownloads();
    if (!renderer.xr.isPresenting) { const a = document.createElement('a'); a.href = d.url; a.download = d.name; a.click(); }
  };
  rec.mr.start(1000);
  rec.on = true; rec.t0 = performance.now();
  $('btnFin').disabled = false;
  recBtn.material.emissive.set(0xff1133);
}
function endSession() {
  if (!rec.on) return;
  rec.on = false; rec.finished = true;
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
$('btnFin').onclick = endSession;
$('moodAtardecer').onclick = () => setMood('atardecer');
$('moodNoche').onclick = () => setMood('noche');
$('panoIzq').onclick = () => setPanoYaw(panoYaw - 15);
$('panoDer').onclick = () => setPanoYaw(panoYaw + 15);
addEventListener('beforeunload', (e) => { if (rec.on) { e.preventDefault(); e.returnValue = ''; } });

/* ---------- Bucle ---------- */
let lastBoard = 0;
setMood('noche');
renderer.setAnimationLoop((time) => {
  const now = performance.now();
  if (now - lastSend > 50) { lastSend = now; send(packPose()); }
  if (rec.on && now - lastBoard > 500) {
    lastBoard = now;
    const s = Math.floor((now - rec.t0) / 1000);
    drawBoard(`● GRABANDO  ${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`, true);
  }
  recBtn.scale.y = rec.on ? 0.6 : 1;
  renderer.render(scene, camera);
});

$('btnPrueba').disabled = $('btnCrear').disabled = $('btnUnir').disabled = false;
setEstado('Terraza lista. Pulsa Probar terraza sin compañero para entrar directamente.');
