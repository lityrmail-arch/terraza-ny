// Three.js is selected by the protected bootstrap before importing this module.
import {chooseDetail} from './visibilidad.js?v=530';
import {captureRenderedPNG} from './captura.js?v=530';
import {createCityProbe} from './iluminacion.js?v=530';
const THREE=globalThis.__terrazaThree;
if(!THREE || THREE.REVISION!=='160')throw new Error('Three.js r160 no está disponible. Recarga desde la entrada principal.');


/* ============================================================
   Terraza NY · Podcast VR  (WebXR + PeerJS, 2 personas)
   ============================================================ */

const $ = (id) => document.getElementById(id);
const ID_PREFIX = 'terraza-ny-';
const VERSION = '5.3';
const spectator = new URLSearchParams(location.search).get('modo') === 'espectador';
// El panorama 360° viaja dentro del motor: se muestra en una esfera invertida WebXR.
const PANORAMA_ALTA = new URL('../ambientes/panoramico/imagenes/ciudad-4k-nativa.webp?revision=530',import.meta.url).href;
const PANORAMA_LIGERA = new URL('../ambientes/panoramico/imagenes/ciudad-4k-nativa.webp?revision=530',import.meta.url).href;
// Se elige la textura compatible con el tamaño máximo de GPU después de crear WebGLRenderer.

/* ---------- Render base ---------- */
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.20));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
// Los menús VR siguen siendo MeshBasicMaterial (no expuestos a iluminación física).
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local');
// Ligero aumento real de nitidez por ojo en VR. No aumenta la resolución
// de las texturas; afecta al render estereoscópico del visor.
if(renderer.xr.setFramebufferScaleFactor)renderer.xr.setFramebufferScaleFactor(1.12);
// Arranque ligero: el 8K queda opcional para no saturar la memoria de Quest.
const PANORAMA_INTEGRADO = PANORAMA_LIGERA; // 4096 x 2048: render nativo, sin reescalar fotos.
document.body.prepend(renderer.domElement);
renderer.domElement.addEventListener('webglcontextlost', e=>{e.preventDefault(); $('estado').textContent='La GPU perdió el contexto gráfico. Sal de VR, elige Híbrido y recarga.'; $('estado').classList.add('warn');});

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.05, 1200);

// "rig" = el asiento de cada persona. La cámara y los mandos cuelgan de él.
const rig = new THREE.Group();
let menuAnchor = null; // Panel anclado al asiento, no a la referencia local del visor.
rig.add(camera);
scene.add(rig);
camera.position.set(0, 1.2, 0); // vista de escritorio (sentado); en VR lo sobrescribe el visor

// Dos asientos frente a frente. El anfitrión mira hacia -Z; el invitado, hacia +Z.
const SEATS = {
  host:  { pos: new THREE.Vector3(0, 0, 1.1),  rotY: 0 },
  guest: { pos: new THREE.Vector3(0, 0, -1.1), rotY: Math.PI },
  spectator: { pos: new THREE.Vector3(2.5, 0, 2.4), rotY: 0.8 },
};
let myRole = 'host';
function placeRig(role) {
  myRole = role;
  rig.position.copy(SEATS[role].pos);
  rig.rotation.y = SEATS[role].rotY;
  if(menuAnchor){menuAnchor.position.copy(SEATS[role].pos);menuAnchor.rotation.y=SEATS[role].rotY;}
  seatCalibrationPending = true;
}
let seatCalibrationPending = false;
let seatCalibrationDescription = 'pendiente';
const EYE_HEIGHT_SEATED = 1.24; // altura de los ojos respecto al suelo virtual, no al origen XR.
const _calibrationQuat = new THREE.Quaternion();
const _calibrationY = new THREE.Euler(0,0,0,'YXZ');
function calibrateSeatedView(frame){
  if(!renderer.xr.isPresenting || !seatCalibrationPending || !frame?.getViewerPose)return;
  const ref=renderer.xr.getReferenceSpace();
  if(!ref)return;
  const pose=frame.getViewerPose(ref);
  if(!pose?.transform?.position || !pose.transform.orientation)return;
  const {position:p,orientation:o}=pose.transform;
  if(![p.x,p.y,p.z,o.x,o.y,o.z,o.w].every(Number.isFinite) || Math.abs(p.y)>4)return;
  _calibrationQuat.set(o.x,o.y,o.z,o.w);
  _calibrationY.setFromQuaternion(_calibrationQuat,'YXZ');
  const seat=SEATS[myRole];
  const yaw=seat.rotY-_calibrationY.y;
  rig.rotation.y=yaw;
  rig.position.set(
    seat.pos.x-(Math.cos(yaw)*p.x+Math.sin(yaw)*p.z),
    EYE_HEIGHT_SEATED-p.y,
    seat.pos.z-(-Math.sin(yaw)*p.x+Math.cos(yaw)*p.z)
  );
  seatCalibrationPending=false;
  seatCalibrationDescription='ojos a '+EYE_HEIGHT_SEATED.toFixed(2)+' m · casco '+p.y.toFixed(2)+' m';
  const diag=$('diagInfo');if(diag)diag.dataset.seat=seatCalibrationDescription;
  setEstado('Asiento centrado: ojos a '+EYE_HEIGHT_SEATED.toFixed(2)+' m. Mira al invitado.');
}
function requestSeatRecenter(){
  if(!renderer.xr.isPresenting){setEstado('Entra en VR para centrar el asiento.',true);return;}
  seatCalibrationPending=true;
  menuNotice='Centrando asiento…';
  refreshMenu();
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
    cloudMap: { value: null },
  },
  vertexShader: `
    varying vec3 vDir;
    varying vec2 vSkyUV;
    void main(){ vDir = normalize(position); vSkyUV = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `
    uniform vec3 top, horizon, bottom, sunCol, sunDir; uniform float sunAmt;
    varying vec3 vDir;
    varying vec2 vSkyUV;
    uniform sampler2D cloudMap;
    void main(){
      float h = vDir.y;
      vec3 col = h > 0.0 ? mix(horizon, top, pow(clamp(h,0.0,1.0), 0.5))
                         : mix(horizon, bottom, clamp(-h*4.0, 0.0, 1.0));
      float s = max(dot(normalize(vDir), normalize(sunDir)), 0.0);
      col += sunCol * (pow(s,64.0)*1.2 + pow(s,6.0)*0.35) * sunAmt;
      // Capa atmosférica de nubes originales a 2K, oscura y restringida al cielo.
      vec4 cloud = texture2D(cloudMap,vSkyUV);
      float cloudCoverage = cloud.a * smoothstep(-.035,.10,h);
      col = mix(col,cloud.rgb,cloudCoverage*.78);
      // Lunar disc (~0.52 degrees diameter) and a subdued halo through clouds.
      float moonCos=dot(normalize(vDir),normalize(vec3(.35,.50,-.79)));
      float disc=smoothstep(.999986,.999991,moonCos);
      float halo=pow(max(moonCos,0.0),1150.0);
      float moonVisibility=1.0-clamp(cloudCoverage*.93,0.0,.93);
      col+=vec3(.67,.76,.89)*(disc*.78+halo*.022)*moonVisibility;
      // Luces urbanas difusas en el horizonte sin colorear de naranja el cenit.
      float cityAzimuth=.55+.45*max(dot(normalize(vec3(vDir.x,0.001,vDir.z)),normalize(vec3(0.08,0.001,-1.0))),0.0);
      col += vec3(.015,.019,.026)*pow(1.0-clamp(abs(h)*7.0,0.0,1.0),2.0)*cityAzimuth;
      gl_FragColor = vec4(col, 1.0);
      #include <colorspace_fragment>
    }`,
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 16), skyMat);
sky.renderOrder = -1;
scene.add(sky);
// Textura generada al tamaño de trabajo (2048×1024): nube nocturna con
// variación de opacidad, no una fotografía de Google Street View.
new THREE.TextureLoader().load(new URL('../ambientes/brooklyn/imagenes/cielo/cielo-nubes-nocturnas-37.webp',import.meta.url).href,t=>{
  t.colorSpace=THREE.SRGBColorSpace;t.wrapS=THREE.RepeatWrapping;
  skyMat.uniforms.cloudMap.value=t;
},undefined,()=>{
  // Shader de cielo siempre debe recibir un sampler válido.
  skyMat.uniforms.cloudMap.value=new THREE.DataTexture(new Uint8Array([0,0,0,0]),1,1,THREE.RGBAFormat);
  skyMat.uniforms.cloudMap.value.needsUpdate=true;
});
// Textura opaca de reserva durante carga lenta: evita sampler null en VR.
{
  const blank = new THREE.DataTexture(new Uint8Array([0,0,0,0]),1,1,THREE.RGBAFormat);
  blank.needsUpdate=true;skyMat.uniforms.cloudMap.value=blank;
}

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

/* ---------- Terraza fotográfica 360°: TODA la arquitectura está en una sola imagen ---------- */
let panoMesh = null, panoYaw = 0, currentMood = 'noche', panoVideo = null;
function installPano(tex) {
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  tex.mapping = THREE.UVMapping; // La fotografía se proyecta por UV sobre una esfera invertida.
  // Three.js 0.160 no tiene Scene.backgroundRotation (se añadió después).
  // Dibujar la imagen DENTRO de una esfera garantiza panorama y giro correctos en Quest.
  scene.background = new THREE.Color(0x050b1e);
  const geo = new THREE.SphereGeometry(500,64,40); geo.scale(-1,1,1);
  if(panoMesh){scene.remove(panoMesh);panoMesh.geometry.dispose();panoMesh.material.dispose();}
  panoMesh = new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide,fog:false,depthWrite:false,depthTest:false,toneMapped:false}));
  panoMesh.position.y=1.22;
  panoMesh.renderOrder=-1000;
  panoMesh.visible=true;
  scene.add(panoMesh);
  sky.visible=false;
  stars.visible=false;
  $('moodNoche').textContent='Terraza · Noche 360°';
  const mark=$('panoEstado');
  if(mark){mark.textContent='✓ Panorama listo · '+(tex.image?.width||'—')+' × '+(tex.image?.height||'—')+' · alternativa A';mark.classList.add('ready');}
  setMood(currentMood,true);
  setEstado('Paisaje 4096 × 2048 listo. Puedes comparar A (capas) y B (3D).');
}
function failPano(e){
  console.error('No se pudo decodificar el panorama integrado',e);
  if(worldMode==='hybrid')setEstado('Error de imagen 360°: prueba la galería y comparte este mensaje.',true);
  const mark=$('panoEstado');if(mark)mark.textContent='Error al cargar la panorámica';
}
// El paisaje no condiciona la entrada individual en VR.
// Si el archivo principal no llega, usar la imagen de respaldo y mostrar el problema.
function loadPanorama(url, fallback=false){
  new THREE.TextureLoader().load(url, installPano, undefined, e=>{
    if(!fallback && url!==PANORAMA_LIGERA)loadPanorama(PANORAMA_LIGERA,true);
    else failPano(e);
  });
}
// El panorama se carga solo al seleccionar A; B no lo necesita en memoria.
// Iluminación ambiental de los materiales metálicos desde un reflejo ligero de la ciudad.
let fallbackEnvironment=null;
const cityProbe=createCityProbe(THREE);
new THREE.TextureLoader().load(new URL('../recursos/estudio/imagenes/entorno-reflejos.jpg',import.meta.url).href,tex=>{
  try {
    // Keep the source image, not a render-target texture tied to one GPU context.
    // Three r160 builds its own PMREM for the main renderer and the recorder.
    tex.mapping=THREE.EquirectangularReflectionMapping;
    tex.colorSpace=THREE.SRGBColorSpace;
    fallbackEnvironment=tex;
    if(!cityProbe.texture||worldMode!=='city3d')scene.environment=tex;
  } catch(e){ console.warn('Iluminación ambiental sin reflejos:',e); }
});
function setPanoYaw(deg,fromRemote=false){
  panoYaw=deg;if(panoMesh)panoMesh.rotation.y=THREE.MathUtils.degToRad(deg);if(typeof panTraffic!=='undefined')panTraffic.rotation.y=THREE.MathUtils.degToRad(deg);
  if(!fromRemote)send({t:'pano',y:deg});
}

/* ---------- Luces ---------- */
const hemi = new THREE.HemisphereLight(0xc3d9ff, 0x201a24, 0.58);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xb9d4fd, 0.36);
sun.position.set(-90, 120, -55);
scene.add(sun);

/* ---------- Estudio premium: butacas tapizadas, nogal y microfonía de broadcast ---------- */
// La arquitectura y la ciudad siguen siendo los ambientes A/B originales.
// Solo se sustituyen el mobiliario y los accesorios del podcast.
const terrace = new THREE.Group();
scene.add(terrace);
const texLoader = new THREE.TextureLoader();
const wood = texLoader.load(new URL('../recursos/estudio/imagenes/mesa-nogal.jpg',import.meta.url).href); wood.colorSpace=THREE.SRGBColorSpace;
const linen = texLoader.load(new URL('../recursos/estudio/imagenes/sillon-lino.jpg',import.meta.url).href); linen.colorSpace=THREE.SRGBColorSpace;
wood.anisotropy=linen.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
const woodMat=new THREE.MeshPhysicalMaterial({color:0xbda18b,map:wood,bumpMap:wood,bumpScale:.0012,roughness:.56,metalness:0,clearcoat:.13,clearcoatRoughness:.47});
const fabricMat=new THREE.MeshPhysicalMaterial({color:0xc4beb8,map:linen,bumpMap:linen,bumpScale:.004,roughness:.97,sheen:.28,sheenColor:0xddd2c4});
const cushionMat=new THREE.MeshPhysicalMaterial({color:0xe7ddd0,map:linen,bumpMap:linen,bumpScale:.003,roughness:.98,sheen:.20,sheenColor:0xf6e7d6});
const pipingMat=new THREE.MeshStandardMaterial({color:0xa2978c,roughness:.97});
const bronze=new THREE.MeshStandardMaterial({color:0x28292b,metalness:.78,roughness:.36});
const black=new THREE.MeshStandardMaterial({color:0x171a1f,metalness:.4,roughness:.56});
const mesh=(geo,mat,parent=terrace)=>{const m=new THREE.Mesh(geo,mat);parent.add(m);return m;};
// Rounded upholstered volumes without extra libraries or downloaded 3D assets.
function roundedBlockGeometry(w,h,d,r=.055){
  const bevel=Math.min(r,w*.17,h*.17,d*.17);
  const x=-w/2,y=-h/2;
  const sh=new THREE.Shape();
  sh.moveTo(x+bevel,y);
  sh.lineTo(x+w-bevel,y);
  sh.quadraticCurveTo(x+w,y,x+w,y+bevel);
  sh.lineTo(x+w,y+h-bevel);
  sh.quadraticCurveTo(x+w,y+h,x+w-bevel,y+h);
  sh.lineTo(x+bevel,y+h);
  sh.quadraticCurveTo(x,y+h,x,y+h-bevel);
  sh.lineTo(x,y+bevel);
  sh.quadraticCurveTo(x,y,x+bevel,y);
  const g=new THREE.ExtrudeGeometry(sh,{depth:d-2*bevel,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel*.55,bevelSegments:3,curveSegments:4,steps:1});
  g.translate(0,0,-(d-2*bevel)/2);
  g.computeVertexNormals();return g;
}
function upholstered(w,h,d,x,y,z,mat,parent=terrace,r=.05){
  const m=mesh(roundedBlockGeometry(w,h,d,r),mat,parent);m.position.set(x,y,z);return m;
}
// Studio table, dark walnut with a physically rounded lip and discreet metal pedestal.
const table=mesh(new THREE.CylinderGeometry(.69,.69,.075,72),woodMat);
table.position.set(0,.727,0);
const tableEdge=mesh(new THREE.TorusGeometry(.685,.008,8,72),bronze);
tableEdge.position.y=.749;tableEdge.rotation.x=Math.PI/2;
const tableUnderRim=mesh(new THREE.CylinderGeometry(.645,.605,.026,64),black);
tableUnderRim.position.y=.673;
const stem=mesh(new THREE.CylinderGeometry(.058,.082,.64,20),black);stem.position.y=.34;
const foot=mesh(new THREE.CylinderGeometry(.28,.31,.032,48),bronze);foot.position.y=.018;
// Soft radial contact shadows make the furniture touch the virtual terrace floor.
const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=128;
const ctx=shadowCanvas.getContext('2d');const grad=ctx.createRadialGradient(64,64,6,64,64,64);
grad.addColorStop(0,'rgba(5,5,7,.38)');grad.addColorStop(.53,'rgba(5,5,7,.19)');grad.addColorStop(1,'rgba(5,5,7,0)');
ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);
const shadowMat=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
function softShadow(x,z,w,d){const m=mesh(new THREE.PlaneGeometry(w,d),shadowMat);m.rotation.x=-Math.PI/2;m.position.set(x,.009,z);m.renderOrder=2;}
softShadow(0,0,1.48,1.45);
// A photo-inspired pair of deep upholstered lounge chairs; seat origins remain unchanged.
function seat(sign){
  const chair=new THREE.Group();chair.position.z=sign*1.10;
  chair.rotation.y=sign===1?0:Math.PI;
  terrace.add(chair);
  // Feet terminate at y=0: the chair isn't suspended over the floor.
  const feet=new THREE.CylinderGeometry(.027,.036,.19,12);
  for(const x of [-.31,.31])for(const z of [-.295,.295]){
    const leg=mesh(feet,black,chair);leg.position.set(x,.095,z);
    const ferrule=mesh(new THREE.CylinderGeometry(.037,.037,.012,12),bronze,chair);ferrule.position.set(x,.008,z);
  }
  // Full, tailored silhouette with separate seat and curved-looking side arms.
  upholstered(.86,.23,.82,0,.302,.005,fabricMat,chair,.07);
  upholstered(.76,.16,.69,0,.463,-.055,cushionMat,chair,.06);
  upholstered(.86,.65,.19,0,.707,.355,fabricMat,chair,.08).rotation.x=-.09;
  upholstered(.67,.43,.12,0,.715,.227,cushionMat,chair,.065).rotation.x=-.10;
  for(const x of [-.392,.392]){
    upholstered(.18,.37,.75,x,.575,.01,fabricMat,chair,.075);
    upholstered(.15,.065,.65,x,.767,-.028,cushionMat,chair,.03);
    // Fine textile piping along the inner arm seam.
    const seam=mesh(new THREE.CylinderGeometry(.003,.003,.57,6),pipingMat,chair);
    seam.rotation.x=Math.PI/2;seam.position.set(x>0?.297:-.297,.734,-.02);
  }
  // One soft decorative cushion, intentionally offset to leave the guest visible.
  const pillow=upholstered(.29,.33,.105,-.17,.705,.175,cushionMat,chair,.055);
  pillow.rotation.set(-.08,.18,-.10);
}
for (const s of [-1,1]) seat(s);
// Professional matte-black boom microphones, off-axis to preserve face-to-face visibility.
const micMat=new THREE.MeshStandardMaterial({color:0x1c2025,metalness:.56,roughness:.52});
const grilleMat=new THREE.MeshStandardMaterial({color:0x41464a,metalness:.3,roughness:.79});
const cableMat=new THREE.MeshStandardMaterial({color:0x101215,roughness:.95});
function rod(a,b,r,mat=micMat){
  const d=new THREE.Vector3().subVectors(b,a);
  const m=mesh(new THREE.CylinderGeometry(r,r,d.length(),12),mat);
  m.position.copy(a).addScaledVector(d,.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return m;
}
for(const sign of [-1,1]){
  const a=new THREE.Vector3(.575*sign,.79,.08*sign);
  const b=new THREE.Vector3(.68*sign,1.22,.27*sign);
  const c=new THREE.Vector3(.52*sign,1.33,.44*sign);
  const d=new THREE.Vector3(.44*sign,1.26,.54*sign);
  const clamp=mesh(new THREE.BoxGeometry(.065,.066,.07),black);clamp.position.copy(a);
  rod(a,b,.012);rod(b,c,.010);rod(c,d,.008,bronze);
  for(const p of [a,b,c]){const joint=mesh(new THREE.SphereGeometry(.023,12,10),bronze);joint.position.copy(p);}
  const body=mesh(new THREE.CylinderGeometry(.042,.042,.205,20),micMat);
  body.rotation.x=Math.PI/2;body.position.copy(d);
  const foam=mesh(new THREE.CapsuleGeometry(.051,.092,8,16),grilleMat);
  foam.rotation.x=Math.PI/2;
  foam.position.copy(d).add(new THREE.Vector3(0,0,sign*.075));
  for(const zOff of [-.06,-.025,.01]){
    const ring=mesh(new THREE.TorusGeometry(.045,.0025,6,20),bronze);
    ring.position.copy(d);ring.position.z+=zOff*sign;
  }
  const cablePath=new THREE.CatmullRomCurve3([
    d.clone().add(new THREE.Vector3(0,.0,-sign*.12)),c.clone(),
    b.clone().add(new THREE.Vector3(0,-.03,.025)),a.clone().add(new THREE.Vector3(.025,0,0))
  ]);
  mesh(new THREE.TubeGeometry(cablePath,15,.0032,5,false),cableMat);
}
// A subdued ribbed amber lamp and a small planter, as in the approved concept.
// Both stay away from the red REC button at the center of the table.
const lampBase=mesh(new THREE.CylinderGeometry(.067,.073,.012,24),bronze);lampBase.position.set(.32,.776,.21);
const lampGlass=new THREE.MeshPhysicalMaterial({color:0xffd3a0,emissive:0xd57b30,emissiveIntensity:.55,roughness:.32,transparent:true,opacity:.88});
const lamp=mesh(new THREE.CylinderGeometry(.058,.06,.14,24),lampGlass);lamp.position.set(.32,.846,.21);
for(let i=0;i<14;i++){
  const a=i*Math.PI*2/14;
  const rib=mesh(new THREE.CylinderGeometry(.0025,.0025,.128,5),bronze);
  rib.position.set(.32+.058*Math.cos(a),.849,.21+.058*Math.sin(a));
}
const lampCap=mesh(new THREE.CylinderGeometry(.062,.062,.012,24),bronze);lampCap.position.set(.32,.920,.21);
const littleLampLight=new THREE.PointLight(0xffc186,.42,1.45,2);littleLampLight.position.set(.32,.89,.21);terrace.add(littleLampLight);
const planter=mesh(new THREE.CylinderGeometry(.072,.057,.095,18),new THREE.MeshStandardMaterial({color:0x7e756b,roughness:.85}));planter.position.set(-.30,.81,.20);
const leafMat=new THREE.MeshStandardMaterial({color:0x345441,roughness:.95,side:THREE.DoubleSide});
for(let i=0;i<10;i++){
  const ang=i*2.399963;
  const leaf=mesh(new THREE.SphereGeometry(1,7,5),leafMat);
  leaf.position.set(-.30+.034*Math.cos(ang),.876+(i%3)*.017,.20+.034*Math.sin(ang));
  leaf.scale.set(.014,.052,.008);leaf.rotation.z=Math.sin(ang)*.48;
}
const warm1=new THREE.PointLight(0xffbd83,1.7,4,2);warm1.position.set(0,2.0,0);scene.add(warm1);
const pavilionFill=new THREE.PointLight(0xffcb96,3.2,6,2);pavilionFill.position.set(-.9,2.8,3.9);scene.add(pavilionFill);
// Atmosphere baked in photo: no 3D floor, glass, buildings, traffic cars, lamps, plants or railing.
// Subtle moving headlights are rendered as a TRANSPARENT image layer on a second sphere.
const trafficCanvas=document.createElement('canvas');trafficCanvas.width=1024;trafficCanvas.height=512;
const tg=trafficCanvas.getContext('2d');
const trafficTex=new THREE.CanvasTexture(trafficCanvas);trafficTex.colorSpace=THREE.SRGBColorSpace;
const fxGeo=new THREE.SphereGeometry(498,64,40);fxGeo.scale(-1,1,1);
const fxMat=new THREE.MeshBasicMaterial({map:trafficTex,transparent:true,opacity:.9,
    blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false,fog:false,toneMapped:false});
const fxMesh=new THREE.Mesh(fxGeo,fxMat);fxMesh.renderOrder=-1;
const panTraffic=new THREE.Group();panTraffic.position.y=1.22;panTraffic.add(fxMesh);scene.add(panTraffic);
panTraffic.visible=false;
const paths=[
  {top:[.255,.505],bottom:[.230,.626]},
  {top:[.740,.494],bottom:[.781,.620]},
];
const cars2d=Array.from({length:40},(_,i)=>({
  path:i%2,phase:((i*0.6180339887499)%1),speed:.045+(i%7)*.009,red:i%5===0,
}));
const cityWindows=Array.from({length:32},(_,i)=>({
  x:(.23+(i*.61803398875)%1*.58)*1024,y:(.422+((i*.327)%1)*.135)*512,
  phase:i*.73, radius:.45+(i%3)*.25
}));
let lastFxFrame=-1;
function movePanoramaLights(t){
 if(!panTraffic.visible||Math.floor(t/120)===lastFxFrame)return;
 lastFxFrame=Math.floor(t/120);
 tg.clearRect(0,0,1024,512);
 for(const c of cars2d){
   const road=paths[c.path],phase=(c.phase+t*.001*c.speed)%1;
   const x=(road.top[0]+(road.bottom[0]-road.top[0])*phase)*1024;
   const y=(road.top[1]+(road.bottom[1]-road.top[1])*phase)*512;
   const radius=.6+phase*1.15;
   tg.fillStyle=c.red?'rgba(236,67,52,.30)':'rgba(255,221,158,.36)';
   tg.beginPath();tg.ellipse(x,y,radius*.72,radius*1.7,.2,0,Math.PI*2);tg.fill();
 }
 for(const w of cityWindows){
   const alpha=.04+.035*(1+Math.sin(t*.0013+w.phase));
   tg.fillStyle=`rgba(253,210,156,${alpha})`;
   tg.fillRect(w.x,w.y,w.radius,w.radius);
 }
 trafficTex.needsUpdate=true;
}
// Variante C: carga BAJO DEMANDA. Si falla, el híbrido y la entrada individual siguen activos.
let cityWorld = null, cityLoading = null;
let layeredWorld = null, layeredLoading = null;
let worldMode = $('worldModeSelect')?.value === 'hybrid' ? 'hybrid' : 'city3d'; // B predeterminada; respeta selección de A antes de preparar.
let worldModeReady = false;
let menuReady = false;
const emptyStats = {buildings:'—',vehicles:'—',pedestrians:'—'};
function applyWorldMode(){
  const threeD = worldMode==='city3d' && !!cityWorld;
  if(cityWorld)cityWorld.group.visible = threeD;
  if(layeredWorld)layeredWorld.group.visible = !threeD;
  if(panoMesh)panoMesh.visible = !threeD;
  panTraffic.visible = !threeD && !!panoMesh && !layeredWorld;
  // En ausencia de foto o durante la carga 3D, mostrar cielo en lugar de negro.
  sky.visible = threeD || !panoMesh; // Cielo visible mientras se carga la imagen
  stars.visible = !threeD && !panoMesh; // Pocas estrellas en un cielo contaminado por luz urbana
  scene.fog = threeD ? new THREE.FogExp2(0x111b2a,.00182) : null;
  scene.environment=threeD&&cityProbe.texture?cityProbe.texture:fallbackEnvironment;
  hemi.intensity = threeD ? .58 : .72;
  hemi.color.set(threeD ? 0xc7d9f2 : 0xffd3ad);
  sun.intensity = threeD ? .36 : 0;
  warm1.intensity = threeD ? 2.35 : 1.7;
  pavilionFill.visible=threeD;
  const mode=$('worldModeSelect');if(mode)mode.value=worldMode;
  const pic=$('panoEstado');if(pic){
    pic.textContent=threeD?'✓ Ciudad 3D activa':worldMode==='city3d'?'Preparando Ciudad 3D; escenario de respaldo visible':panoMesh?'✓ Foto 360° activa · '+panoMesh.material.map.image.width+' × '+panoMesh.material.map.image.height:'Cargando foto panorámica…';
    pic.classList.toggle('ready',threeD||!!panoMesh);
  }
  const st=cityWorld?.stats || emptyStats;
  const pill=$('worldState');if(pill)pill.textContent=threeD?'B · Ciudad 3D · '+st.buildings+' edificios · puente iluminado · '+st.vehicles+' coches · '+st.pedestrians+' peatones':worldMode==='city3d'?'B · Brooklyn Bridge Park en 3D · cargando':'A · Ciudad 4K nativa + barandilla recta + 3 bandas de profundidad';
  if(menuReady)refreshMenu();
}
async function loadLayeredWorld(){
  if(layeredWorld)return layeredWorld;
  if(layeredLoading)return layeredLoading;
  layeredLoading=import('../ambientes/panoramico/escena.js?v=530').then(mod=>{
    layeredWorld=mod.createLayeredWorld(THREE);scene.add(layeredWorld.group);applyWorldMode();
    return layeredWorld;
  }).catch(e=>{console.error('A: no se pudo cargar profundidad por capas:',e);setEstado('A: falló el relieve; sigue disponible la imagen y el podcast.',true);return null;})
    .finally(()=>{layeredLoading=null;});
  return layeredLoading;
}
async function loadCityWorld(){
  if(cityWorld)return cityWorld;
  if(cityLoading)return cityLoading;
  cityLoading = import('../ambientes/brooklyn/ciudad.js?v=530').then(mod=>{
    const built=mod.createCityWorld(THREE);
    scene.add(built.group);
    cityWorld=built;built.stats.assetsLoading=true;
    import('../ambientes/brooklyn/agua-reflejo.js?v=530').then(m=>m.enableRiverReflection(THREE,built.river,built.waterUniforms,built.waterY,built.stats)).catch(e=>console.warn('Reflejo planar no disponible:',e));
    // High-quality optional models are independent of base city readiness.
    import('../ambientes/brooklyn/modelos.js?v=530').then(m=>m.createUrbanAssets(THREE,built.group,{onBuilding:(type,source)=>built.installBuildings(type,source)})).then(assets=>{built.setUrbanAssets(assets);built.stats.modelStatus=assets.status;
      assets.ready.finally(()=>{built.stats.assetsLoading=false;built.stats.probeAfter=performance.now()+1000;const failures=Object.entries(assets.status).filter(([k,v])=>!v.startsWith('disponible')).map(([k,v])=>k+': '+v);if(worldMode==='city3d')setEstado(failures.length?'Modelos con incidencias: '+failures.join(' | '):'Ciudad B: siete GLB cargados. Entra en VR para comprobar el aspecto.',!!failures.length);});
      for(const [id,kind] of [['importCar','car'],['importPerson','person']]){const input=$(id);if(!input)continue;input.disabled=false;input.onchange=async()=>{const file=input.files?.[0];if(!file)return;const label=$('importModelState');if(label)label.textContent='Validando '+file.name+'…';try{if(await assets.importFile(kind,file,{remember:!!$('rememberModels')?.checked,front:$(kind==='car'?'carFront':'personFront')?.value||'+Z'})){if(label)label.textContent='Modelo importado: '+file.name+'. '+assets.storageStatus[kind]+'. Se mostrará en actores cercanos y visibles.';}}catch(e){if(label)label.textContent='No se pudo importar: '+(e.message||e)+'. Se conserva el respaldo.';}finally{input.value='';}};}
      for(const [id,kind] of [['forgetCar','car'],['forgetPerson','person']]){const button=$(id);if(!button)continue;button.disabled=false;button.onclick=async()=>{const label=$('importModelState');try{await assets.forgetSaved(kind);if(label)label.textContent='Copia guardada eliminada. El modelo actual seguirá hasta recargar.';}catch(e){if(label)label.textContent='No se pudo borrar: '+(e.message||e);}};}
      if($('importModelState'))$('importModelState').textContent='Listo para importar un GLB.';}).catch(e=>{built.stats.assetsLoading=false;built.stats.probeAfter=performance.now()+1000;setEstado('No se pudo cargar el módulo GLB: '+e.message+'. Revisa diagnóstico.',true);});
    applyWorldMode();
    setEstado('Ciudad B base preparada. Cargando modelos texturizados incluidos; consulta Diagnóstico antes de entrar.');
    return built;
  }).catch(e=>{
    console.error('No se pudo cargar Ciudad 3D:',e);
    worldMode='hybrid';
    loadPanorama(PANORAMA_INTEGRADO);
    loadLayeredWorld();
    applyWorldMode();
    setEstado('No se pudo abrir Ciudad 3D ('+(e.message||e)+'). Híbrido disponible; puedes entrar solo en VR.',true);
    return null;
  }).finally(()=>{cityLoading=null;});
  return cityLoading;
}
function setWorldMode(next,fromRemote=false){
  if(next!=='hybrid'&&next!=='city3d')return;
  worldMode=next;
  if(next==='hybrid'){if(!panoMesh)loadPanorama(PANORAMA_INTEGRADO);loadLayeredWorld();}
  applyWorldMode();
  if(next==='city3d'&&!cityWorld){
    setEstado('Preparando Ciudad 3D. La entrada individual permanece disponible.');
    loadCityWorld();
  }else if(worldModeReady)setEstado(next==='city3d'?'B: Brooklyn Bridge Park, East River y Manhattan en 3D.':'A: fondo 4K y ciudad por capas activados.');
  if(!fromRemote)send({t:'world',mode:worldMode});
}
$('worldModeSelect').addEventListener('change', e=>setWorldMode(e.target.value));
worldModeReady=true;
applyWorldMode();
// El motor principal ya está listo; ambas ambientaciones se cargan aparte.
// B es preferida y A queda disponible como respaldo sin bloquear Entrar solo.
if(worldMode==='city3d')loadCityWorld();
else {loadLayeredWorld();loadPanorama(PANORAMA_INTEGRADO);}
// Visibilidad conservadora por ojo: usa la pose XR del fotograma actual, no la
// orientación del fotograma anterior. La grabación tiene su propio campo visual.
const visibilityPV=new THREE.Matrix4(),visibilityInv=new THREE.Matrix4();
let currentCaptureHead=null;
function buildCityVisibility(frame){
  const views=[];currentCaptureHead=null;
  function addView(projection,worldMatrix){
    const padded=new THREE.Matrix4().copy(projection),e=padded.elements;
    // ~10% de margen en pantalla: evita que se vea aparecer al girar rápido.
    for(const i of [0,4,8,12,1,5,9,13])e[i]*=.86;
    visibilityInv.copy(worldMatrix).invert();visibilityPV.multiplyMatrices(padded,visibilityInv);
    views.push({f:new THREE.Frustum().setFromProjectionMatrix(visibilityPV),position:new THREE.Vector3().setFromMatrixPosition(worldMatrix)});
  }
  const camView=(cam,aspect=null)=>{
    cam.updateWorldMatrix(true,false);
    if(aspect===null){addView(cam.projectionMatrix,cam.matrixWorld);return;}
    const copy=cam.clone();copy.aspect=aspect;copy.updateProjectionMatrix();addView(copy.projectionMatrix,cam.matrixWorld);
  };
  let headMatrix=null;
  if(renderer.xr.isPresenting){
    const ref=renderer.xr.getReferenceSpace(),pose=ref&&frame?.getViewerPose?.(ref);
    if(!pose?.views?.length)return null; // seguimiento perdido: mostrar todo, nunca una ciudad vacía.
    rig.updateWorldMatrix(true,false);
    for(const eye of pose.views){const local=new THREE.Matrix4().fromArray(eye.transform.matrix);
      const matrix=new THREE.Matrix4().multiplyMatrices(rig.matrixWorld,local);
      addView(new THREE.Matrix4().fromArray(eye.projectionMatrix),matrix);}
    headMatrix=new THREE.Matrix4().multiplyMatrices(rig.matrixWorld,new THREE.Matrix4().fromArray(pose.transform.matrix));currentCaptureHead=headMatrix;
  }else camView(director?studioCam:camera);
  if(captureRenderer){
    if($('cameraSelect').value==='3'&&!director){
      if(headMatrix)addView(subjectCam.projectionMatrix,headMatrix);else camView(camera,16/9);
    }else camView(studioCam,16/9);
  }
  const sphere=new THREE.Sphere();
  return {distance(x,y,z){return Math.min(...views.map(v=>Math.hypot(v.position.x-x,v.position.y-y,v.position.z-z)));},level(x,y,z,radius,near,far,boxes=null,previous=-1){
    sphere.center.set(x,y,z);sphere.radius=radius+1.5;
    // All active eyes and capture cameras must agree before hiding an actor.
    // The occlusion test uses a padded cube, enclosing its geometric radius.
    return chooseDetail(views,sphere.center,radius+.35,near,far,boxes,view=>view.f.intersectsSphere(sphere),previous);
  }};
}
function moveTraffic(t,frame){currentCaptureHead=null;if(layeredWorld?.group.visible)try{layeredWorld.update(t);}catch(e){console.warn('Tráfico A:',e);}
if(cityWorld?.group.visible){try{cityWorld.update(t,renderer.xr.isPresenting,buildCityVisibility(frame));}catch(e){console.error('Animación 3D desactivada:',e);worldMode='hybrid';applyWorldMode();setEstado('La ciudad 3D tuvo un error. Volví al híbrido para mantener la sesión.',true);}}}

/* ---------- Modo único: terraza nocturna de la imagen 360° ---------- */
const MOODS={noche:{top:0x080d19,horizon:0x18213a,bottom:0x0a0e18,sunCol:0x000000,sunAmt:0}};
function setMood(name,fromRemote=false){
 currentMood='noche';
 skyMat.uniforms.top.value.set(0x030810);
 skyMat.uniforms.horizon.value.set(0x1c2e4c);
 skyMat.uniforms.bottom.value.set(0x091526);
 skyMat.uniforms.sunCol.value.set(0x000000);
 skyMat.uniforms.sunAmt.value=0;
 applyWorldMode();
 $('panoIzq').hidden=$('panoDer').hidden=worldMode==='city3d'||!!layeredWorld||!panoMesh;
 if(!fromRemote)send({t:'mood',m:'noche'});
}
function skylineFallback(){ /* No buildings are generated in 3D. */ }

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
const spectators = new Set();
const audienceCalls = new Map();
let observerConn, observerCall;
const subjectCam=new THREE.PerspectiveCamera(70,16/9,.05,1200);
const studioCam = new THREE.PerspectiveCamera(48,16/9,.05,1200);
const views = [[3.1,1.70,2.75,0,1.19,-.36],[1.8,1.49,.10,0,1.24,1.10],[1.8,1.49,1.31,0,1.24,-1.10]];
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
const recBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 40),
  new THREE.MeshStandardMaterial({ color: 0xd92d44, emissive: 0x42000a, roughness: 0.3, metalness:.08 }));
recBtn.position.set(0, 0.805, 0.0);
terrace.add(recBtn);
const recHalo = new THREE.Mesh(new THREE.TorusGeometry(0.19,0.016,10,40), new THREE.MeshBasicMaterial({color:0xffcf88,transparent:true,opacity:.85}));
recHalo.rotation.x = Math.PI/2; recHalo.position.copy(recBtn.position); recHalo.position.y += .006; terrace.add(recHalo);
const recHit = new THREE.Mesh(new THREE.CylinderGeometry(0.36,0.36,0.24,24), new THREE.MeshBasicMaterial({transparent:true,opacity:0}));
recHit.position.copy(recBtn.position); recHit.position.y += .03; terrace.add(recHit);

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
drawBoard('REC · gatillo o A del mando', false);

/* ---------- Red: PeerJS (datos + voz) ---------- */
let peer = null, conn = null, call = null;
let localStream = null, remoteStream = null, audioCtx = null;
const remoteAudioEl = new Audio(); remoteAudioEl.autoplay = true;

function setEstado(txt, warn = false) { const e = $('estado'); e.textContent = txt; e.classList.toggle('warn', warn); }
function send(obj) {
 if (conn && conn.open) conn.send(obj);
 if(director && obj.t==='world' && observerConn?.open)observerConn.send(obj);
 if(['pose','mood','pano','world'].includes(obj.t)) {
  for(const c of observers) if(c.open)c.send({...obj,role:'host'});
  for(const c of spectators) if(c.open)c.send({...obj,role:'host'});
 }
}

async function getMic() {
  if (localStream) { if(audioCtx?.state==='suspended')await audioCtx.resume(); return localStream; }
  // Solicitar el permiso en la misma interacción del usuario.
  const streamPromise=navigator.mediaDevices.getUserMedia({
    audio:{ echoCancellation:true, noiseSuppression:true, autoGainControl:true,channelCount:1 },video:false
  });
  if(!audioCtx)audioCtx=new (window.AudioContext||window.webkitAudioContext)();
  localStream=await streamPromise;
  await audioCtx.resume();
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
  if(worldMode==='city3d'&&(!cityWorld||cityWorld.stats.assetsLoading))return setEstado('Cargando los GLB incluidos. Cuando termine, pulsa de nuevo Entrar en VR. El modo A sigue disponible.',true);
  if (!window.isSecureContext || !navigator.xr) return setEstado('VR no disponible. Abre la URL HTTPS en Meta Quest Browser.', true);
  xrBusy = true;
  try {
    if (solo) {
      placeRig('host'); setMood('noche', true); remote.visible = false;
      drawBoard(localStream?'Modo individual · REC disponible':'Activa el micrófono fuera de VR', false);
    }
    // Solicitud directa desde el gesto del usuario, sin esperar comprobaciones previas.
    const session = await navigator.xr.requestSession('immersive-vr', ...(wantHands ? [{optionalFeatures:['hand-tracking']}] : [])).catch(e => { throw new Error('Paso 1 (requestSession): ' + e.name + ' — ' + e.message); });
    try {
      await renderer.xr.setSession(session);
      // Conservar el espacio local devuelto por WebXR. No aplicar desplazamientos
      // arbitrarios: algunos navegadores los rechazan o los calculan de otro modo.
    } catch (e) { await session.end().catch(() => {}); throw new Error('Paso 2 (Three.js / espacio local): ' + e.name + ' — ' + e.message); }
    setEstado(solo ? (localStream?'Modo individual. REC disponible con tu micrófono.':'Modo individual. Para grabar sal de VR y activa el micrófono.') : 'VR activo.');
  } catch (e) { setEstado('Error al entrar en VR (' + (e.name||'Error') + '): ' + e.message + '. Prueba Entrada segura si el problema continúa.', true); }
  finally { xrBusy = false; }
}
const vrButton = document.createElement('button');
vrButton.textContent = 'Entrar en VR (sala)';
vrButton.onclick = () => enterVR(false);
$('vrslot').appendChild(vrButton);
$('handsVR').onclick=()=>{wantHands=true;enterVR(false).finally(()=>wantHands=false);};
$('btnActivarMicro').onclick = async () => {
  try { await getMic(); maybeStartSession(); $('btnActivarMicro').textContent='✓ Micrófono activado'; $('btnActivarMicro').disabled=true; }
  catch(e) { setEstado('No se pudo activar el micrófono: ' + (e.message||e),true); }
};
$('btnPrueba').onclick = () => {
  if(spectator)return enterVR(false);
  if (conn?.open) return setEstado('Hay un invitado conectado. Usa Entrar en VR (sala) para no cortar la entrevista.', true);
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
  document.querySelector('.soloStart').hidden=true;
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
    if (myRole === 'host') { send({t:'mood', m:currentMood}); send({t:'pano', y:panoYaw}); send({t:'world',mode:worldMode}); }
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

// Público VR: solo recibe poses, paisaje y audio. No activa micrófono ni manda poses.
async function connectSpectator(){
  const code=salaParam || $('inpCodigo').value.trim().toUpperCase();
  if(code.length!==8)return setEstado('El enlace de espectador debe contener un código de sala de 8 caracteres.',true);
  try{await loadPeer();}catch(e){return setEstado('Error de conexión al directo: '+e.message,true);}
  if(peer)return;
  placeRig('spectator');
  peer=new Peer();
  peer.on('open',()=>{
    const c=peer.connect(ID_PREFIX+code,{reliable:true,metadata:{spectator:true}});
    observerConn=c;
    c.on('open',()=>{setEstado('Conectado como público. Entra en VR y mira alrededor: sonido y avatares en directo.');$('btnPrueba').disabled=false;});
    c.on('data',d=>{
      if(d?.t==='pose') {const av=d.role==='host'?localAvatar:remote;av.visible=true;applyRemotePose(d,av,d.role);}
      else if(d?.t==='full')setEstado(d.message||'La sala está llena.',true);
      else if(d?.t==='world')setWorldMode(d.mode,true);
      else if(d?.t==='pano')setPanoYaw(d.y,true);
    });
    c.on('close',()=>setEstado('La retransmisión ha terminado o se desconectó el anfitrión.',true));
  });
  peer.on('call',c=>{
    if(c.peer!==ID_PREFIX+code){c.close();return;}
    c.answer();
    c.on('stream',st=>{remoteStream=st;remoteAudioEl.srcObject=st;remoteAudioEl.play().catch(()=>setEstado('Audio recibido. Pulsa conectar nuevamente si el navegador bloquea la reproducción.',true));});
  });
  peer.on('error',e=>setEstado('No se pudo conectar al directo: '+(e.message||e.type),true));
}
if(spectator){
  placeRig('spectator');
  $('lobby').hidden=true;$('vrslot').hidden=true;$('handsVR').hidden=true;
  $('btnCrear').hidden=true;$('btnUnir').hidden=true;
  $('btnActivarMicro').hidden=true;
  $('btnInicio').hidden=true;$('btnFin').hidden=true;
  $('videoOptions').hidden=true;$('participantAudio').hidden=true;
  $('btnPrueba').textContent='Entrar como espectador VR';
  $('viewerConnect').hidden=false;
  $('viewerConnect').onclick=connectSpectator;
  $('btnPrueba').onclick=()=>enterVR(false);
}

// Quien abre el enlace sin «?sala=» es el anfitrión: su navegador es quien abre la sala
// y genera el enlace de invitación. Quien abre el enlace de invitación entra directo.
if (salaParam && !spectator) {
  document.querySelector('.soloStart').hidden=true;
  $('btnCrear').hidden = true;
  $('inpCodigo').value = salaParam; $('inpCodigo').hidden = true;
  $('btnUnir').textContent = 'Unirme a la sesión';
  $('btnUnir').classList.add('primary');
  $('intro').textContent = 'Te han invitado a una sesión de podcast en la terraza. Pulsa para entrar (te pedirá el micrófono).';
}

$('btnCrear').onclick = async () => {
  if(spectator)return;
  try { await getMic(); } catch { return setEstado('Necesito permiso de micrófono para continuar.', true); }
  try { await loadPeer(); } catch(e) { return setEstado(e.message, true); }
  if (peer) peer.destroy();
  const code = newCode();
  document.querySelector('.soloStart').hidden=true;
  placeRig('host');
  peer = new Peer(ID_PREFIX + code);
  peer.on('open', () => {
    const link = location.origin + location.pathname + '?sala=' + code;
    $('codigo').hidden = false; $('codigo').textContent = code;
    $('enlace').value = link; $('directorLink').href=link+'&modo=realizacion'; $('directorLink').hidden=false; $('invitar').hidden = false;
    const audienceLink=$('viewerLink');if(audienceLink){audienceLink.value=link+'&modo=espectador';$('viewerInvite').hidden=false;}
    setEstado('Sala abierta. Manda el enlace a la otra persona y espera…');
    $('lobby').hidden = true;
  });
  peer.on('connection', c=>{
    if(c.metadata?.spectator){
      // Limitamos a cuatro espectadores P2P en esta prueba: no hay servidor de retransmisión.
      if(spectators.size>=4){c.on('open',()=>c.send({t:'full',message:'Aforo P2P lleno (máximo cuatro).'}));c.on('open',()=>c.close());return;}
      spectators.add(c);
      c.on('open',()=>{c.send({t:'world',mode:worldMode});c.send({t:'pano',y:panoYaw});c.send({t:'mood',m:currentMood});});
      c.on('close',()=>{spectators.delete(c);const st=audienceCalls.get(c);if(st){st.call?.close();st.nodes.forEach(n=>n.disconnect());audienceCalls.delete(c);}});
    }else if(c.metadata?.director){
      if(observers.size){c.close();return;} observers.add(c);
      c.on('data',d=>{if(d?.t==='world'){setWorldMode(d.mode);}});
      c.on('close',()=>observers.delete(c));
      c.on('open',()=>{c.send({t:'mood',m:currentMood});c.send({t:'pano',y:panoYaw});c.send({t:'world',mode:worldMode});});
    }else wireConn(c);
  });
  peer.on('call', (c) => { if (call || (conn && conn.peer !== c.peer)) { c.close(); return; } c.answer(localStream); wireCall(c); });
  peer.on('disconnected', () => { try { peer.reconnect(); } catch {} });
  peer.on('error', (e) => {
    if (e.type === 'unavailable-id') setEstado('Ese código ya existe, pulsa «Crear sala» otra vez.', true);
    else setEstado('Error: ' + e.type, true);
    $('lobby').hidden = false;
  });
};

$('btnUnir').onclick = async () => {
  if(spectator)return;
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

// En WebXR la cámara THREE de referencia puede conservar coordenadas estáticas.
// Usamos la cámara XR real para transmitir la cabeza, todo en el marco LOCAL del asiento.
const _poseWorld=new THREE.Vector3(),_poseLocal=new THREE.Vector3(),_poseQuat=new THREE.Quaternion(),_seatInverse=new THREE.Quaternion();
const UP_AXIS=new THREE.Vector3(0,1,0);
function worldToSeatCoords(world,target=new THREE.Vector3()){
  const seat=SEATS[myRole];
  target.copy(world).sub(seat.pos);
  target.applyAxisAngle(UP_AXIS,-seat.rotY);
  return target;
}
function localPose(object){
  object.updateWorldMatrix(true,false);
  object.getWorldPosition(_poseWorld);
  worldToSeatCoords(_poseWorld,_poseLocal);
  object.getWorldQuaternion(_poseQuat);
  _seatInverse.setFromAxisAngle(UP_AXIS,-SEATS[myRole].rotY);
  _poseQuat.premultiply(_seatInverse);
  return [_poseLocal.x,_poseLocal.y,_poseLocal.z,_poseQuat.x,_poseQuat.y,_poseQuat.z,_poseQuat.w];
}
function packPose() {
  const activeCamera=renderer.xr.isPresenting?renderer.xr.getCamera(camera):camera;
  return {t:'pose',level:voiceLevel(),h:localPose(activeCamera),a:localPose(ctrls[0]),b:localPose(ctrls[1]),
    fingers:hands.map(h=>h.visible?jointNames.map(n=>{const j=h.joints[n];
      if(!j?.visible)return null;const v=j.getWorldPosition(new THREE.Vector3());worldToSeatCoords(v,v);
      return [v.x,v.y,v.z,j.jointRadius||.008];}):null),xr:renderer.xr.isPresenting};
}
function onData(d) {
  if(!d||typeof d!=='object'||typeof d.t!=='string')return;
  if (d.t === 'rec-start') startRec();
  else if (d.t === 'rec-stop') endSession();
  else if (d.t === 'pose') {applyRemotePose(d); if(myRole==='host'){for(const c of observers)if(c.open)c.send({...d,role:'guest'});for(const c of spectators)if(c.open)c.send({...d,role:'guest'});}}
  else if (d.t === 'mood') setMood(d.m, true);
  else if (d.t === 'pano') setPanoYaw(d.y, true);
  else if (d.t === 'world') {setWorldMode(d.mode,true); if(myRole==='host'){for(const o of observers)if(o.open)o.send(d);}}
}
function applyRemotePose(d, avatar=remote, role=myRole === 'host' ? 'guest' : 'host') {
  if(!d||!Array.isArray(d.h)||d.h.length<7||!Array.isArray(d.a)||!Array.isArray(d.b))return;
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
// Inicio manual con REC; grabación local o mezclada con invitado, según disponibilidad.
// Al detener, ofrecer descarga persistente hasta que se cierre esta pestaña.
const rec = { on: false, t0: 0, mr: null, nodes: [], chunks: [] };
const downloads = [];

function pickMime() {
  for (const m of ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/webm']) {
    if (window.MediaRecorder && MediaRecorder.isTypeSupported(m)) return m;
  }
  return '';
}
function maybeStartSession() {
  if (rec.on || !localStream) return;
  $('btnInicio').disabled = false;
  drawBoard(remoteStream ? 'Listos · pulsa REC' : 'REC de prueba local', false);
  setEstado(remoteStream ? 'Voz conectada. Podéis iniciar la grabación.' : 'Micrófono listo. Puedes grabar una prueba local.');
}
function startRec() {
  if (rec.on || rec.saving || !localStream?.getAudioTracks().some(t=>t.readyState==='live')) {if(!rec.on)setEstado('El micrófono no está activo: actívalo antes de grabar.',true);return;}
  if (!window.MediaRecorder) return setEstado('Grabación no soportada.', true);
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => setEstado('No se pudo activar el audio.', true));
  const dest = audioCtx.createMediaStreamDestination();
  const srcL = audioCtx.createMediaStreamSource(localStream); srcL.connect(dest);
  const nodes = [srcL];
  if (remoteStream) { const srcR = audioCtx.createMediaStreamSource(remoteStream); srcR.connect(dest); nodes.push(srcR); }
  rec.nodes = nodes; rec.chunks = [];
  const mime = pickMime();
  try { rec.mr = new MediaRecorder(dest.stream, mime ? { mimeType: mime } : undefined); } catch(e) { rec.nodes.forEach(n=>n.disconnect()); return setEstado('Error de grabación: '+e.message,true); }
  rec.mr.ondataavailable = (e) => {if(e.data?.size)rec.chunks.push(e.data);};
  rec.mr.onerror = (e) => {setEstado('Error del grabador de audio: '+(e.error?.message||'comprueba permisos y espacio'),true);};
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  rec.mr.onstop = () => {
    const type = rec.mr.mimeType || 'audio/webm';
    const ext = type.includes('ogg') ? 'ogg' : 'webm';
    const blob=new Blob(rec.chunks,{type});
    rec.saving=false; $('btnInicio').disabled = !localStream;
    if(!blob.size){setEstado('El grabador no devolvió datos. Comprueba el micrófono y vuelve a intentarlo.',true);return;}
    const d = { name: `podcast-${stamp}.${ext}`, url: URL.createObjectURL(blob), size:blob.size };
    downloads.push(d); renderDownloads(); setEstado('Audio guardado: abre Descargas para conservarlo.');
    if (!renderer.xr.isPresenting) { const a=document.createElement('a');a.href=d.url;a.download=d.name;a.click(); }
  };
  try { rec.mr.start(1000); } catch(e) { rec.nodes.forEach(n=>n.disconnect()); return setEstado('No se pudo grabar: '+e.message,true); }
  rec.on = true; rec.t0 = performance.now(); rec.linkedVideo=$('autoVideo').checked&&!videoRec;if(rec.linkedVideo)startVideo();
  $('btnFin').disabled = false; $('btnInicio').disabled = true;
  recBtn.material.emissive.set(0xff1133);
  drawBoard(remoteStream ? 'Grabando podcast…' : 'Grabando prueba local…', true);
  setEstado(remoteStream ? 'Grabando audio de la sala.' : 'Grabando prueba local.');
}
function endSession() {
  if (!rec.on) return;
  rec.on = false; rec.saving = true; if(rec.linkedVideo)stopVideo();rec.linkedVideo=false;
  try {if(rec.mr?.state==='recording')rec.mr.requestData();if(rec.mr?.state!=='inactive')rec.mr.stop();} catch(e) {rec.saving=false;setEstado('No se pudo finalizar el audio: '+e.message,true);}
  rec.nodes.forEach((n) => { try { n.disconnect(); } catch {} });
  $('btnFin').disabled = true;
  recBtn.material.emissive.set(0x330005);
  drawBoard('Toma guardada · descarga al salir de VR', false);
}
function renderDownloads() {
  const box = $('descargas');
  box.innerHTML = '<h2>Descargas (guarda los archivos antes de cerrar la pestaña)</h2>';
  for (const d of downloads) {
    const a = document.createElement('a');
    a.href = d.url; a.download = d.name; a.textContent = '⬇ ' + d.name+(d.size?' ('+(d.size/1024/1024).toFixed(1)+' MB)':'');
    box.appendChild(a);
  }
}
let micRequestInProgress=false;
function toggleRec() {
  if(spectator){setEstado('El público no puede grabar ni controlar los micrófonos del podcast.',true);return;}
  if(rec.on){endSession(); if(remoteStream)send({t:'rec-stop'});refreshMenu();return;}
  if(rec.saving){drawBoard('Guardando toma…',false);return;}
  // Si el usuario pulsa REC por primera vez, intentamos pedir el micro directamente.
  // Si el navegador VR no puede presentar el permiso, el mensaje da la alternativa.
  if(!localStream){
    if(micRequestInProgress)return;
    micRequestInProgress=true;
    drawBoard('Activando micrófono…',false);
    menuNotice='Solicitando micrófono…';refreshMenu();
    getMic().then(()=>{
      micRequestInProgress=false;
      maybeStartSession();startRec();
      if(rec.on&&remoteStream)send({t:'rec-start'});
      menuNotice='';refreshMenu();
    }).catch(e=>{
      micRequestInProgress=false;
      drawBoard('Activa el micro antes de entrar en VR',false);
      menuNotice='Sal de VR y pulsa Activar micrófono';refreshMenu();
      setEstado('No se activó el micro: '+(e?.message||e),true);
    });
    return;
  }
  startRec();if(rec.on&&remoteStream)send({t:'rec-start'});
  refreshMenu();
}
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
let touchedRec=[false,false];
function trackHands(pose){ownFingers.forEach((m,i)=>{drawFingers(m,pose.fingers[i]);const h=hands[i],a=h.joints['thumb-tip'],b=h.joints['index-finger-tip'];if(!pose.fingers[i]||!a?.visible||!b?.visible){pinched[i]=false;return;}const pinch=a.position.distanceTo(b.position)<.025;if(pinch&&!pinched[i]){const pos=b.getWorldPosition(new THREE.Vector3());if(pos.distanceTo(recHit.getWorldPosition(new THREE.Vector3()))<.28&&performance.now()-lastAction>350){lastAction=performance.now();toggleRec();}}pinched[i]=pinch;});}
const ray = new THREE.Raycaster();
// Panel anclado al asiento, no a la cabeza; se excluye de la cámara de producción.
menuAnchor=new THREE.Group();scene.add(menuAnchor);menuAnchor.position.copy(SEATS[myRole].pos);menuAnchor.rotation.y=SEATS[myRole].rotY;
const menu=new THREE.Group();menuAnchor.add(menu);menu.position.set(.68,1.24,-.36);menu.rotation.y=-0.72;menu.visible=false;
const menuCanvas=document.createElement('canvas');menuCanvas.width=768;menuCanvas.height=768;
const menuTex=new THREE.CanvasTexture(menuCanvas);menuTex.colorSpace=THREE.SRGBColorSpace;
const menuFace=new THREE.Mesh(new THREE.PlaneGeometry(.66,.66),new THREE.MeshBasicMaterial({map:menuTex,transparent:true,depthTest:false}));menuFace.renderOrder=20;menu.add(menuFace);
// El estado de vídeo debe existir ANTES de dibujar el menú inicial.
let videoRec=null, captureRenderer=null, videoNodes=[], videoTracks=[], videoChunks=[], lastVideo=0, observerMix=null;
let menuNotice='',menuStamp='';
const menuRows=[['record',158],['video',240],['world',322],['recenter',404],['close',486],['exit',568]];
function refreshMenu(){
 const g=menuCanvas.getContext('2d');g.clearRect(0,0,768,768);
 g.fillStyle='#171e27';g.beginPath();g.roundRect(8,8,752,752,36);g.fill();
 g.strokeStyle='#a98b5b';g.lineWidth=2;g.stroke();
 g.fillStyle='#e9c28b';g.font='bold 22px sans-serif';g.fillText('PODCAST VR  /  ESTUDIO',44,49);
 g.fillStyle='#f6f3ed';g.font='bold 42px sans-serif';g.fillText('Terraza NY',44,101);
 g.font='24px sans-serif';g.fillStyle=rec.on?'#ff9da7':'#b6bec8';
 g.fillText(rec.on?'● Grabando audio':videoRec?'● Grabando vídeo':'Listo para grabar',44,141);
 const labels=[rec.on?'Detener audio':'Grabar audio',videoRec?'Detener vídeo':'Grabar vídeo',
   worldMode==='hybrid'?'B · Ciudad 3D completa':'A · Capas 3D y fondo 4K',
   'Recentrar asiento','Volver a la terraza','Salir de VR'];
 menuRows.forEach(([key,y],i)=>{
   g.fillStyle=i===0?(rec.on?'#802e3a':'#493b2c'):'#29313b';
   g.beginPath();g.roundRect(36,y,696,69,14);g.fill();
   g.fillStyle='#f7f1e8';g.font='bold 30px sans-serif';g.fillText(labels[i],64,y+44);
 });
 g.fillStyle='#dfbf92';g.font='23px sans-serif';
 g.fillText(menuNotice||'A: REC  ·  X: MENÚ  ·  gatillo: elegir',37,690,690);
 g.fillStyle='#b6bec8';g.font='21px sans-serif';
 g.fillText('Ambiente: '+(worldMode==='hybrid'?'HÍBRIDO':'CIUDAD 3D'),37,728);
 menuTex.needsUpdate=true;
}
const menuButtonCanvas=document.createElement('canvas');menuButtonCanvas.width=512;menuButtonCanvas.height=128;{const g=menuButtonCanvas.getContext('2d');g.fillStyle='#14263b';g.beginPath();g.roundRect(3,3,506,122,28);g.fill();g.fillStyle='#ffe1b5';g.font='bold 48px sans-serif';g.textAlign='center';g.fillText('☰  MENÚ',256,82);}
const menuButtonTex=new THREE.CanvasTexture(menuButtonCanvas);menuButtonTex.colorSpace=THREE.SRGBColorSpace;
const menuButton=new THREE.Mesh(new THREE.PlaneGeometry(.33,.088),new THREE.MeshBasicMaterial({map:menuButtonTex,transparent:true}));menuAnchor.add(menuButton);menuButton.position.set(.66,1.02,-.34);menuButton.rotation.y=-0.86;menuButton.visible=false;
menuReady=true;refreshMenu();
function toggleMenu(){menu.visible=!menu.visible;menuNotice='';refreshMenu();}
function menuAction(key){menuNotice='';if(key==='record')toggleRec();if(key==='video'&&!spectator){if(videoRec)stopVideo();else{startVideo();if(!videoRec)menuNotice='Vídeo: comprueba el micrófono';}}if(key==='world')setWorldMode(worldMode==='hybrid'?'city3d':'hybrid');if(key==='recenter')requestSeatRecenter();if(key==='close')menu.visible=false;if(key==='exit'){menu.visible=false;renderer.xr.getSession()?.end().catch(()=>{});}refreshMenu();}
let lastAction=0;
const inputTriggerDown=[false,false],inputADown=[false,false];
let controllersSeen=0,lastControllerName='ninguno';
let inputXDown=false;
const cursorRay=new THREE.Raycaster();
const recCenter=new THREE.Vector3(), temporaryToRec=new THREE.Vector3();
function pointController(c){
  c.updateWorldMatrix(true,false);
  cursorRay.ray.origin.setFromMatrixPosition(c.matrixWorld);
  cursorRay.ray.direction.set(0,0,-1).transformDirection(c.matrixWorld);
}
function pointsAtRec(c){
  pointController(c);
  if(cursorRay.intersectObject(recHit,false).length)return true;
  recHit.getWorldPosition(recCenter);
  temporaryToRec.copy(recCenter).sub(cursorRay.ray.origin);
  const t=temporaryToRec.dot(cursorRay.ray.direction);
  if(t<=0||t>3)return false;
  const perpendicular=temporaryToRec.addScaledVector(cursorRay.ray.direction,-t).length();
  return perpendicular<Math.min(.33,.13+t*.13);
}
function activateFromController(c,reason='gatillo'){
  if(performance.now()-lastAction<550)return;
  scene.updateMatrixWorld(true);
  pointController(c);
  const targets=menu.visible?[menuFace,menuButton]:[menuButton,recHit];
  const hit=cursorRay.intersectObjects(targets.filter(o=>o.visible),false)[0];
  if(hit?.object===menuButton){lastAction=performance.now();toggleMenu();return;}
  if(menu.visible){
    if(hit?.object===menuFace){
      const y=(1-hit.uv.y)*768;
      const action=menuRows.find(r=>y>=r[1]&&y<=r[1]+69);
      if(action){lastAction=performance.now();menuAction(action[0]);}
    }
    return;
  }
  if(hit?.object===recHit||pointsAtRec(c)){
    lastAction=performance.now();toggleRec();return;
  }
  // El usuario puede ver inmediatamente si el mando está enviando el gatillo.
  drawBoard('Gatillo detectado · apunta al REC',false);
}
for(const c of ctrls){
  c.addEventListener('connected',e=>{c.userData.inputSource=e.data;controllersSeen++;lastControllerName=e.data?.handedness||'mando';});
  c.addEventListener('disconnected',()=>{c.userData.inputSource=null;controllersSeen=Math.max(0,controllersSeen-1);});
  c.addEventListener('selectstart',()=>activateFromController(c));
}
// Pruebas desde el ordenador: clic sobre el REC y arrastre para girar la vista.
// Sólo el canvas recibe estas acciones; los botones HTML conservan sus eventos.
const desktopPointer={down:false,x:0,y:0,moved:false};
renderer.domElement.addEventListener('pointerdown',e=>{
 if(renderer.xr.isPresenting||director||e.button!==0)return;
 desktopPointer.down=true;desktopPointer.x=e.clientX;desktopPointer.y=e.clientY;desktopPointer.moved=false;
});
renderer.domElement.addEventListener('pointermove',e=>{
 if(!desktopPointer.down||renderer.xr.isPresenting||director)return;
 const dx=e.clientX-desktopPointer.x,dy=e.clientY-desktopPointer.y;
 if(Math.abs(dx)+Math.abs(dy)>3)desktopPointer.moved=true;
 if(desktopPointer.moved){rig.rotation.y-=dx*.003;camera.rotation.x=THREE.MathUtils.clamp(camera.rotation.x-dy*.0025,-.5,.5);}
 desktopPointer.x=e.clientX;desktopPointer.y=e.clientY;
});
renderer.domElement.addEventListener('pointerup',e=>{
 if(renderer.xr.isPresenting||director)return;
 const clicked=desktopPointer.down&&!desktopPointer.moved;desktopPointer.down=false;
 if(!clicked)return;
 const r=renderer.domElement.getBoundingClientRect();
 const mouse=new THREE.Vector2(((e.clientX-r.left)/r.width)*2-1, -((e.clientY-r.top)/r.height)*2+1);
 scene.updateMatrixWorld(true);camera.updateProjectionMatrix();ray.setFromCamera(mouse,camera);
 if(ray.intersectObject(recHit,false).length)toggleRec();
});
renderer.domElement.addEventListener('pointercancel',()=>{desktopPointer.down=false;});
renderer.xr.addEventListener('sessionstart',()=>{seatCalibrationPending=true;menuButton.visible=true;menu.visible=false;});renderer.xr.addEventListener('sessionend',()=>{seatCalibrationPending=false;seatCalibrationDescription='pendiente';menuButton.visible=false;menu.visible=false;rig.position.copy(SEATS[myRole].pos);rig.rotation.y=SEATS[myRole].rotY;});
let shortcutDown=false;
function updateMenu(){
  const session=renderer.xr.getSession();if(!session)return;
  scene.updateMatrixWorld(true);
  const inputs=[...session.inputSources];
  let hoveringRec=false;
  for(let i=0;i<ctrls.length;i++){
    const c=ctrls[i];
    const input=c.userData.inputSource||inputs[i];
    if(!input||!input.gamepad){inputTriggerDown[i]=false;inputADown[i]=false;continue;}
    if(!menu.visible&&pointsAtRec(c))hoveringRec=true;
    // Gatillo: cambio de suelto a pulsado; no depende de eventos select que algunos visores omiten.
    const trigger=!!input.gamepad.buttons[0]?.pressed;
    if(trigger&&!inputTriggerDown[i])activateFromController(c);
    inputTriggerDown[i]=trigger;
    // A del mando derecho: acceso directo a REC, incluso si el rayo no alcanza la mesa.
    const aButton=(input.handedness==='right')&&!!input.gamepad.buttons[4]?.pressed;
    if(aButton&&!inputADown[i]&&performance.now()-lastAction>550){
      lastAction=performance.now();toggleRec();
    }
    inputADown[i]=aButton;
  }
  // X del mando izquierdo: abrir/cerrar el menú situado a la derecha.
  const left=inputs.find(input=>input.handedness==='left'&&input.gamepad);
  const down=!!left?.gamepad?.buttons[4]?.pressed;
  if(down&&!shortcutDown&&performance.now()-lastAction>550){lastAction=performance.now();toggleMenu();}
  shortcutDown=down;
  recHalo.material.opacity=hoveringRec?1:.76;
  recHalo.scale.setScalar(hoveringRec?1.2:1);
  const stamp=String(rec.on)+String(!!videoRec)+String(!!localStream);
  if(menu.visible&&stamp!==menuStamp){menuStamp=stamp;refreshMenu();}
}
$('moodAtardecer').onclick = () => setMood('atardecer');
$('moodNoche').onclick = () => setMood('noche');
$('panoIzq').onclick = () => setPanoYaw(panoYaw - 15);
$('panoDer').onclick = () => setPanoYaw(panoYaw + 15);
addEventListener('beforeunload', (e) => { if (rec.on || rec.saving || videoRec) { e.preventDefault(); e.returnValue = ''; } });

/* ---------- Realización y vídeo experimental ---------- */
let lastUiStatus=0;

function mixedAudio(streams){const dest=audioCtx.createMediaStreamDestination();const nodes=streams.filter(Boolean).map(s=>{const n=audioCtx.createMediaStreamSource(s);const gain=audioCtx.createGain();gain.gain.value=.7;n.connect(gain).connect(dest);return n;});return {dest,nodes};}
async function connectDirector(){if(peer)return;await loadPeer();audioCtx=new AudioContext();await audioCtx.resume();peer=new Peer();peer.on('open',()=>{observerConn=peer.connect(ID_PREFIX+salaParam,{reliable:true,metadata:{director:true}});observerConn.on('open',()=>setEstado('Realización conectada; esperando voces.'));observerConn.on('data',d=>{if(d.t==='pose'){const av=d.role==='host'?localAvatar:remote;av.visible=true;applyRemotePose(d,av,d.role);}else onData(d);});observerConn.on('close',()=>{stopVideo();setEstado('Sala cerrada.',true);});});peer.on('call',c=>{if(c.peer!==ID_PREFIX+salaParam){c.close();return;}c.answer();c.on('stream',s=>{remoteStream=s;remoteAudioEl.srcObject=s;remoteAudioEl.play().catch(()=>{});setEstado('Realización: audio recibido.');});});peer.on('error',e=>setEstado(e.message,true));}
function startVideo(){if(spectator)return setEstado('El modo público no puede grabar.',true);if(videoRec)return;try{if(!audioCtx||(!remoteStream&&!localStream))throw Error('Activa el micrófono o conecta el audio de la sala.');audioCtx.resume();captureRenderer=new THREE.WebGLRenderer({antialias:true});const hd=$('videoQuality').value==='1080';captureRenderer.outputColorSpace=renderer.outputColorSpace;captureRenderer.toneMapping=renderer.toneMapping;captureRenderer.toneMappingExposure=renderer.toneMappingExposure;captureRenderer.setSize(hd?1920:1280,hd?1080:720);const mix=mixedAudio(director?[remoteStream]:[localStream,remoteStream]);videoNodes=mix.nodes;const stream=captureRenderer.domElement.captureStream(30);videoTracks=[...stream.getTracks(),...mix.dest.stream.getTracks()];const combined=new MediaStream(videoTracks);const mime=['video/webm;codecs=vp8,opus','video/webm'].find(m=>MediaRecorder.isTypeSupported(m));videoRec=new MediaRecorder(combined,mime?{mimeType:mime,videoBitsPerSecond:4000000}:undefined);videoChunks=[];videoRec.ondataavailable=e=>{if(e.data.size)videoChunks.push(e.data);};videoRec.onstop=()=>{const blob=new Blob(videoChunks,{type:videoRec.mimeType||'video/webm'});if(blob.size)downloads.push({name:'podcast-video-'+Date.now()+'.webm',url:URL.createObjectURL(blob),size:blob.size});else setEstado('La grabación de vídeo terminó sin datos.',true);renderDownloads();videoTracks.forEach(t=>t.stop());videoNodes.forEach(n=>n.disconnect());captureRenderer.dispose();captureRenderer=null;videoRec=null;$('videoStart').disabled=false;$('videoStop').disabled=true;};videoRec.onerror=e=>setEstado('Error grabando vídeo: '+(e.error?.message||'revisa espacio'),true);videoRec.start(1000);$('videoStart').disabled=true;$('videoStop').disabled=false;setEstado('Grabando vídeo. Si Quest pierde fluidez, usa 720p o realiza desde el PC.');}catch(e){videoTracks.forEach(t=>t.stop());videoNodes.forEach(n=>n.disconnect());captureRenderer?.dispose();captureRenderer=null;videoRec=null;setEstado(e.message,true);}}
function stopVideo(){if(videoRec?.state==='recording'){try{videoRec.requestData();}catch{}videoRec.stop();$('videoStop').disabled=true;}}
$('videoStart').onclick=startVideo;$('videoStop').onclick=stopVideo;
if(director){$('cameraSelect').querySelector('[value="3"]').disabled=true;$('lobby').hidden=true;$('btnPrueba').hidden=true;$('vrslot').hidden=true;$('handsVR').hidden=true;$('directorConnect').hidden=false;$('directorConnect').onclick=()=>connectDirector().catch(e=>setEstado(e.message,true));}
/* ---------- Bucle ---------- */
let lastBoard = 0, diagLast=0, fpsCount=0, fpsStart=performance.now(), fpsEstimate=0;
const fpsByMode={hybrid:null,city3d:null};
setMood('noche');
let renderFaults=0,cityFrameId=0;
let pendingPNG=false;
const pngButton=$('capturePNG'),pngStatus=$('captureStatus');
if(pngButton){pngButton.disabled=false;pngButton.onclick=()=>{
  if(renderer.xr.isPresenting){pngStatus.textContent='Sal de VR para guardar una captura de escritorio. En el visor puedes usar la captura nativa.';return;}
  if(worldMode==='city3d'&&!cityWorld){pngStatus.textContent='La ciudad aún se está preparando.';return;}
  if(worldMode==='hybrid'&&!panoMesh){pngStatus.textContent='El panorama aún se está preparando.';return;}
  pendingPNG=true;pngButton.disabled=true;pngStatus.textContent='Capturando el siguiente fotograma real…';
};}
function finishPNG(){
  if(!pendingPNG)return;pendingPNG=false;
  if(renderer.xr.isPresenting){pngButton.disabled=false;pngStatus.textContent='Captura cancelada al entrar en VR.';return;}
  const name='Terraza-NY-'+VERSION+'-'+(worldMode==='city3d'?'Brooklyn':'panorama')+'-'+new Date().toISOString().replace(/[:.]/g,'-')+'.png';
  captureRenderedPNG(renderer.domElement,{filename:name,download(blob,filename){
    const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=filename;
    document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),15000);
  }}).then(({width,height})=>{pngStatus.textContent='Captura real guardada · '+width+' × '+height+' píxeles.';})
  .catch(e=>{pngStatus.textContent='No se pudo guardar la captura: '+(e.message||e);})
  .finally(()=>{pngButton.disabled=false;});
}
renderer.setAnimationLoop((time, frame) => {
  try {
  calibrateSeatedView(frame);
  const now = performance.now();
  fpsCount++;if(now-fpsStart>1200){fpsEstimate=Math.round(fpsCount*1000/(now-fpsStart));if(renderer.xr.isPresenting||!director)fpsByMode[worldMode]=fpsEstimate;fpsCount=0;fpsStart=now;}
  if(now-diagLast>1200){diagLast=now;const modelInfo=$('modelInfo');if(modelInfo&&cityWorld){const st=cityWorld.stats;modelInfo.textContent=(st.assetsLoading?'Cargando recursos incluidos… ':'Carga de recursos finalizada. ')+'Modelos texturizados visibles: '+(st.glbCars||0)+' coches, '+(st.glbPedestrians||0)+' peatones, '+(st.glbBuildings||0)+' edificios GLB. Coche: '+(st.modelStatus?.car||'pendiente')+' · Persona: '+(st.modelStatus?.person||'pendiente')+' · Maya: '+(st.modelStatus?.personMaya||'pendiente')+' · LOD: '+(st.modelStatus?.personLow||'pendiente')+' / '+(st.modelStatus?.personMayaLow||'pendiente')+' · Edificios: '+(st.modelStatus?.historic||'pendiente')+' / '+(st.modelStatus?.office||'pendiente')+' · Reflejos reales: '+(st.reflectionPasses||0)+(st.reflectionError?' (atlas de respaldo)':'')+' · Sonda de materiales: '+(st.materialProbe||'pendiente')+' · Variantes nocturnas: '+(st.buildingNightVariants||0);}const d=$('diagInfo');if(d){const src=renderer.xr.getSession()?.inputSources||[];const gp=[...src].filter(x=>x.gamepad);d.textContent='Motor '+VERSION+' · Ambiente '+(worldMode==='hybrid'?'Híbrido':'Ciudad 3D')+' · Imagen '+(panoMesh?'OK':'CARGANDO')+' · Asiento '+seatCalibrationDescription+' · Micrófono '+(localStream?'OK':'PENDIENTE')+' · Mandos '+gp.length+' · '+fpsEstimate+' FPS · Híbrido '+(fpsByMode.hybrid??'—')+' / 3D '+(fpsByMode.city3d??'—')+' (vista actual)'+(worldMode==='city3d'&&cityWorld?' · Visibles: '+(cityWorld.stats.visibleCars??'—')+'/'+cityWorld.stats.vehicles+' coches, '+(cityWorld.stats.visiblePedestrians??'—')+'/'+cityWorld.stats.pedestrians+' peatones · Ocultos por edificios: '+(cityWorld.stats.occludedCars??0)+' coches, '+(cityWorld.stats.occludedPedestrians??0)+' peatones':'');}}
  if(cityWorld){cityWorld.stats.frameId=++cityFrameId;cityWorld.stats.fps=fpsEstimate;}
  autoCamera(now);moveTraffic(time,frame);movePanoramaLights(time);updateMenu();if(now-lastUiStatus>500){lastUiStatus=now;const sec=rec.on?Math.floor((performance.now()-rec.t0)/1000):0;const label=rec.on?'● Audio '+String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0'):rec.saving?'Guardando audio…':'Sin grabación de audio';$('recordStatus').textContent=label+(videoRec?' · Vídeo activo':'');}
  if(!director&&!spectator){const pose=packPose();trackHands(pose);if(now-lastSend>50){lastSend=now;send(pose);applyRemotePose(pose,localAvatar,myRole);}}
  if(myRole==='host'&&peer&&localStream&&remoteStream&&spectators.size){
    for(const c of spectators){
      if(!c.open||audienceCalls.has(c))continue;
      try{const mix=mixedAudio([localStream,remoteStream]);const call=peer.call(c.peer,mix.dest.stream);
        audienceCalls.set(c,{call,nodes:mix.nodes});
        call?.on('close',()=>{const item=audienceCalls.get(c);item?.nodes.forEach(n=>n.disconnect());audienceCalls.delete(c);});
      }catch(e){console.warn('Audio de público:',e);}
    }
  }
  if(!director && myRole==='host' && observers.size && remoteStream && localStream && !observerCall){const c=[...observers].find(c=>c.open);if(c){observerMix=mixedAudio([localStream,remoteStream]);observerCall=peer.call(c.peer,observerMix.dest.stream);observerCall?.on('close',()=>{observerCall=null;observerMix.nodes.forEach(n=>n.disconnect());});}}
  if(captureRenderer && now-lastVideo>33){lastVideo=now;localAvatar.visible=director||$('cameraSelect').value!=='3';if(renderer.xr.isPresenting&&currentCaptureHead){currentCaptureHead.decompose(subjectCam.position,subjectCam.quaternion,subjectCam.scale);}else{camera.getWorldPosition(subjectCam.position);camera.getWorldQuaternion(subjectCam.quaternion);}const oldAspect=studioCam.aspect;studioCam.aspect=16/9;studioCam.updateProjectionMatrix();const mv=menu.visible,bv=menuButton.visible,cv=ctrls.map(c=>c.visible),fv=ownFingers.flat().map(m=>m.visible);menu.visible=false;menuButton.visible=false;ctrls.forEach(c=>c.visible=false);ownFingers.flat().forEach(m=>m.visible=false);const oldEnvironment=scene.environment;scene.environment=fallbackEnvironment;try{captureRenderer.render(scene,$('cameraSelect').value==='3'&&!director?subjectCam:studioCam);}finally{scene.environment=oldEnvironment;}menu.visible=mv;menuButton.visible=bv;ctrls.forEach((c,i)=>c.visible=cv[i]);ownFingers.flat().forEach((m,i)=>m.visible=fv[i]);studioCam.aspect=oldAspect;studioCam.updateProjectionMatrix();if(!director&&!spectator)localAvatar.visible=false;}
  if (rec.on && now - lastBoard > 500) {
    lastBoard = now;
    const s = Math.floor((now - rec.t0) / 1000);
    drawBoard(`● GRABANDO  ${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`, true);
  }
  recBtn.scale.y = rec.on ? 0.72 : 1; recHalo.scale.setScalar(rec.on ? 1.08 + Math.sin(now*.01)*.04 : recHalo.material.opacity>.9?1.2:1);
  if(cityWorld?.group.visible&&!renderer.xr.isPresenting&&!cityProbe.texture&&!cityProbe.error&&cityWorld.stats.probeAfter&&now>cityWorld.stats.probeAfter){
    const env=cityProbe.capture(renderer,scene,[cityWorld.river,terrace,menu,menuButton,localAvatar,remote,...ctrls]);
    if(env){scene.environment=env;cityWorld.stats.materialProbe='capturada · 128 por cara';}
    else if(cityProbe.error)cityWorld.stats.materialProbe='respaldo: '+cityProbe.error;
  }
  renderer.render(scene, director?studioCam:camera);
  finishPNG();
  renderFaults=0;
  } catch (e) {
    // El seguimiento, audio o animaciones NO deben impedir que la escena se dibuje.
    if(pendingPNG){pendingPNG=false;pngButton.disabled=false;pngStatus.textContent='Captura cancelada: fallo al actualizar o dibujar la escena.';}
    renderFaults++;
    if(renderFaults<=3)console.error('Error de actualización del estudio:',e);
    if(renderFaults===1) {
      setEstado('Aviso del estudio: '+(e?.message||e)+'. Intentando mantener la imagen y la sesión VR.',true);
    }
    try {
      renderer.render(scene, director?studioCam:camera);
    } catch(renderError) {
      if(renderFaults<=3)console.error('Error real de renderizado:',renderError);
      if(renderFaults===3){
        // Sin ocultar el canvas ni expulsar al usuario: el navegador puede recuperar WebGL.
        setEstado('Fallo de imagen: '+(renderError?.message||renderError)+'. Usa modo seguro para diagnosticar.',true);
      }
    }
  }
});

$('btnPrueba').disabled = $('btnCrear').disabled = $('btnUnir').disabled = $('btnActivarMicro').disabled = false;
setEstado(spectator?'Motor 5.3 listo. Pulsa «Conectar al directo».':'Motor 5.3 listo. Ciudad B: East River animado, ferry, puente de Brooklyn y fachadas nocturnas.');
window.__terrazaMainReady = true;
window.__terrazaBuild = VERSION;
window.dispatchEvent(new Event('terraza-main-ready'));
