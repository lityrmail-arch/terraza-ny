import {textureURL} from './vr-texturas.js?v=531';
import {createInfrastructure} from './vr-infraestructura.js?v=531';
import {buildShoreAtlas} from './vr-reflejos.js?v=531';
import {texturaBrooklyn} from './vr-recursos.js?v=531';
import {wrap, walkingRoute, plantedStep, solveLeg} from './vr-visibilidad.js?v=531';
/* Terraza NY 5.3 · 1 Hotel Brooklyn Bridge-inspired geography · ambiente principal 3D con materiales fotográficos
   Todo el paisaje, las calles, los vehículos y los peatones se generan como
   objetos tridimensionales: no utiliza el panorama fotográfico. Three.js r160. */
export function createCityWorld(THREE) {
  const world = new THREE.Group();
  world.name = 'NY · Ciudad 3D';
  world.visible = false;
  let seed = 62414;
  const random = () => { seed = (1664525 * seed + 1013904223) >>> 0; return seed / 4294967296; };
  const rand = (a,b) => a+(b-a)*random();
  const v3 = (x,y,z) => new THREE.Vector3(x,y,z);
  const steel = new THREE.MeshStandardMaterial({color:0x414852,roughness:.48,metalness:.52});
  const charcoal = new THREE.MeshStandardMaterial({color:0x151922,roughness:.78,metalness:.16});
  const stone = new THREE.MeshStandardMaterial({color:0x605b56,roughness:.94});
  const bronze = new THREE.MeshStandardMaterial({color:0x786049,roughness:.44,metalness:.5});
  const warm = new THREE.MeshBasicMaterial({color:0xffbd79,toneMapped:false});
  const dim = new THREE.MeshBasicMaterial({color:0x303543});
  const wall = new THREE.MeshStandardMaterial({color:0x313640,roughness:.87});
  const roadMat = new THREE.MeshStandardMaterial({color:0x171c25,roughness:.64,metalness:.12});
  const texLoader=new THREE.TextureLoader();
  let refreshShoreAtlas=null,shoreTimer=null;
  const pbrTextureCache=new Map();
  function textured(path,repeatX=1,repeatY=1){
    const cacheKey=path.endsWith("-53.webp")?path+":"+repeatX+":"+repeatY:null;
    if(cacheKey&&pbrTextureCache.has(cacheKey))return pbrTextureCache.get(cacheKey);
    const tex=texLoader.load(texturaBrooklyn(path),()=>{if(path.startsWith('fachada-')&&refreshShoreAtlas){clearTimeout(shoreTimer);shoreTimer=setTimeout(refreshShoreAtlas,250);}},undefined,()=>console.warn('No se pudo cargar textura '+path));
    tex.colorSpace=THREE.SRGBColorSpace;
    tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
    tex.repeat.set(repeatX,repeatY);
    tex.anisotropy=4;
    if(cacheKey)pbrTextureCache.set(cacheKey,tex);
    return tex;
  }
  // Materiales 5.3: datos PBR lineales, mapas de color sRGB y texturas compartidas.
  const pbr53=(name,rx=1,ry=1)=>{
    const map=textured(name+'-color-53.webp',rx,ry),normalMap=textured(name+'-normal-53.webp',rx,ry);
    normalMap.colorSpace=THREE.NoColorSpace;
    const orm=textured(name+'-orm-53.webp',rx,ry);orm.colorSpace=THREE.NoColorSpace;
    return {map,normalMap,roughnessMap:orm};
  };
  const concrete53=pbr53('hormigon'),steel53=pbr53('acero'),wood53=pbr53('madera');
  Object.assign(steel,steel53,{color:new THREE.Color(0x9fa4aa),normalScale:new THREE.Vector2(.16,.16),roughness:.82,metalness:.48});
  Object.assign(wall,concrete53,{color:new THREE.Color(0x79818c),normalScale:new THREE.Vector2(.32,.32),roughness:1});
  const asphaltTex=textured('asfalto-ciudad-51.webp',1,1);
  const stoneTex=textured('terraza-losas-fotograficas-36.webp',1,1);
  const stoneNormal=textured('terraza-losas-normal-36.webp',1,1);stoneNormal.colorSpace=THREE.NoColorSpace;
  const stoneRoughness=textured('terraza-losas-roughness-36.webp',1,1);stoneRoughness.colorSpace=THREE.NoColorSpace;
  // Asfalto PBR: mapa original, normal y rugosidad a la resolución nativa de 1024.
  const asphaltNormal=textured('asfalto-normal.webp',1,1); asphaltNormal.colorSpace=THREE.NoColorSpace;
  const asphaltRough=textured('asfalto-roughness.webp',1,1); asphaltRough.colorSpace=THREE.NoColorSpace;
  const roadMatPhoto=new THREE.MeshPhysicalMaterial({map:asphaltTex,normalMap:asphaltNormal,
    normalScale:new THREE.Vector2(.38,.38),roughnessMap:asphaltRough,
    color:0xc7c9ce,roughness:.94,metalness:0,clearcoat:.06,clearcoatRoughness:.68});
  // Material para avenidas longitudinales: las vetas no se estiran en la dirección errónea.
  const asphaltLong=textured('asfalto-ciudad-51.webp',1,1);
  const asphaltLongNormal=textured('asfalto-normal.webp',1,1);asphaltLongNormal.colorSpace=THREE.NoColorSpace;
  const roadMatLong=new THREE.MeshStandardMaterial({map:asphaltLong,normalMap:asphaltLongNormal,
    normalScale:new THREE.Vector2(.22,.22),color:0xabb2bb,roughness:.95,metalness:0,roughnessMap:asphaltRough});
  // Texture scale in metres, independent of street length and orientation.
  function asphaltBox(w,h,d){const g=new THREE.BoxGeometry(w,h,d),uv=g.attributes.uv;
    for(let i=0;i<uv.count;i++){const face=Math.floor(i/4);const a=face<2?d:w,b=face===2||face===3?d:h;uv.setXY(i,uv.getX(i)*a/6.4,uv.getY(i)*b/6.4);}uv.needsUpdate=true;return g;}
  const laneMat = new THREE.MeshBasicMaterial({color:0x85796a});
  const white = new THREE.MeshBasicMaterial({color:0xffe3b8,toneMapped:false});
  const red = new THREE.MeshBasicMaterial({color:0xf24b40,toneMapped:false});
  let defaultParent=world;
  const add = (geo,mat,x=0,y=0,z=0,p=defaultParent) => {const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);p.add(o);return o;};
  // Azotea física: solo existe al activar «Ciudad 3D». El set del podcast se
  // conserva en el grupo principal, en las mismas coordenadas en ambos modos.
  const roof = new THREE.Group();roof.name='Arquitectura de la terraza';world.add(roof);
  const floorCanvas=document.createElement('canvas');floorCanvas.width=floorCanvas.height=512;
  const fg=floorCanvas.getContext('2d');fg.fillStyle='#5c5550';fg.fillRect(0,0,512,512);
  for(let r=0;r<8;r++)for(let c=0;c<8;c++){
    const n=Math.floor(rand(-9,14)),col=88+n;
    fg.fillStyle=`rgb(${col+5},${col},${col-4})`;
    fg.fillRect(c*64+2,r*64+2,60,60);
    fg.strokeStyle='rgba(210,190,161,.10)';fg.lineWidth=1;
    for(let j=0;j<4;j++){fg.beginPath();fg.moveTo(c*64+rand(3,59),r*64+rand(3,59));fg.lineTo(c*64+rand(3,59),r*64+rand(3,59));fg.stroke();}
  }
  const floorTexture = new THREE.CanvasTexture(floorCanvas);floorTexture.colorSpace=THREE.SRGBColorSpace;
  const floorIrradiance=textured('irradiancia-52.png');floorIrradiance.colorSpace=THREE.NoColorSpace;floorIrradiance.channel=0;
  const pavilionWood=textured('madera-pergola-52.webp');
  // La cara SUPERIOR del pavimento está exactamente en y=0, igual que las patas de sillones y mesa.
  const floor=add(new THREE.BoxGeometry(9.1,.18,7.5),new THREE.MeshPhysicalMaterial({map:stoneTex,normalMap:stoneNormal,
    normalScale:new THREE.Vector2(.25,.25),roughnessMap:stoneRoughness,
    color:0xe6dacf,roughness:.81,metalness:.02,clearcoat:.16,clearcoatRoughness:.45,lightMap:floorIrradiance,lightMapIntensity:1.15}),0,-.09,0,roof);
  // Base de la torre bajo la terraza, fachada y cornisas.
  add(new THREE.BoxGeometry(9.0,27,7.4),wall,0,-13.59,0,roof);
  add(new THREE.BoxGeometry(9.3,.25,7.7),steel,0,-.28,0,roof);
  const glassMat=new THREE.MeshPhysicalMaterial({color:0xb8dbe7,transparent:true,opacity:.045,metalness:0,roughness:.08,depthWrite:false,side:THREE.DoubleSide});
  const rails=[['x',0,-3.62,9],['x',0,3.62,9],['z',-4.47,0,7.2],['z',4.47,0,7.2]];
  for(const [direction,x,z,len] of rails){
    const horizontal=direction==='x';
    const g=add(new THREE.BoxGeometry(horizontal?len:.014,1.06,horizontal?.014:len),glassMat,x,.57,z,roof);g.renderOrder=2;
    const upper=add(new THREE.BoxGeometry(horizontal?len:.036,.032,horizontal?.036:len),steel,x,1.10,z,roof);
    add(new THREE.BoxGeometry(horizontal?len:.023,.029,horizontal?.023:len),bronze,x,.08,z,roof);
    const amount=Math.ceil(len/2.3);
    for(let i=0;i<=amount;i++){
      const offset=(i/amount-.5)*len;
      add(new THREE.BoxGeometry(.028,1.10,.028),steel,x+(horizontal?offset:0),.57,z+(horizontal?0:offset),roof);
    }
  }
  // Luz indirecta del perímetro; no se crean numerosas luces dinámicas.
  for(const z of [-3.46,3.46])add(new THREE.BoxGeometry(8.8,.014,.026),warm,0,.025,z,roof);
  for(const x of [-4.30,4.30])add(new THREE.BoxGeometry(.026,.014,7.0),warm,x,.025,0,roof);
  // FONDO INMEDIATO DEL ESTUDIO. Arquitectura propia de azotea situada
  // DETRÁS del par de participantes; no interrumpe el río ni los planos de cámara.
  // El tamaño de la geometría es real en metros: carpintería, aleros y luz indirecta.
  const lounge=new THREE.Group();lounge.name='Pérgola y salón privado de azotea';roof.add(lounge);
  // El pabellón tiene una losa y una fachada estructural de 27 m; no flota
  // detrás de la barandilla ni parece un decorado pegado al cielo.
  add(new THREE.BoxGeometry(6.7,.18,2.85),new THREE.MeshStandardMaterial({map:stoneTex,
    normalMap:stoneNormal,roughnessMap:stoneRoughness,color:0xb7aaa0,roughness:.95}),
    -.9,-.09,4.71,roof);
  add(new THREE.BoxGeometry(6.7,27.0,2.7),wall,-.9,-13.59,4.77,roof);
  const darkWood=new THREE.MeshPhysicalMaterial({map:pavilionWood,normalMap:wood53.normalMap,roughnessMap:wood53.roughnessMap,normalScale:new THREE.Vector2(.19,.19),color:0x796656,metalness:0,roughness:.88,clearcoat:.08});
  const timber=new THREE.MeshPhysicalMaterial({map:pavilionWood,normalMap:wood53.normalMap,roughnessMap:wood53.roughnessMap,normalScale:new THREE.Vector2(.23,.23),color:0xc4a38a,metalness:0,roughness:.90,clearcoat:.08});
  const copper=new THREE.MeshStandardMaterial({color:0x947459,metalness:.58,roughness:.32});
  const illuminatedGlass=new THREE.MeshPhysicalMaterial({color:0x766959,metalness:.10,roughness:.16,
    transparent:true,opacity:.80,side:THREE.DoubleSide});
  const warmInterior=new THREE.MeshBasicMaterial({color:0x997553,toneMapped:false});
  const matteGlass=new THREE.MeshPhysicalMaterial({color:0x202c32,metalness:.10,roughness:.20,
    transparent:true,opacity:.64,depthWrite:false,side:THREE.DoubleSide});
  // Cerramiento al fondo de la terraza (lado opuesto a Manhattan). El estudio
  // sigue abierto por delante y por ambos lados, conservando las vistas 3D.
  add(new THREE.BoxGeometry(6.6,3.3,.32),darkWood,-.9,1.65,5.63,lounge);
  add(new THREE.BoxGeometry(5.9,2.54,.05),warmInterior,-.9,1.52,5.42,lounge);
  for(let i=0;i<5;i++){
    const xx=-3.60+i*1.35;
    add(new THREE.BoxGeometry(1.24,2.42,.045),illuminatedGlass,xx,1.52,5.39,lounge);
    add(new THREE.BoxGeometry(.075,2.54,.14),copper,xx+.65,1.52,5.33,lounge);
  }
  for(const z of [3.56,5.48])for(const x of [-3.94,2.14]){
    add(new THREE.BoxGeometry(.13,3.24,.13),steel,x,1.62,z,lounge);
    add(new THREE.BoxGeometry(.25,.09,.25),copper,x,3.26,z,lounge);
  }
  // Listones interrumpidos: permiten ver el cielo y la luna desde la terraza.
  for(let i=0;i<16;i++){
    const xx=-3.86+i*.40;
    add(new THREE.BoxGeometry(.085,.12,2.19),timber,xx,3.29,4.52,lounge);
  }
  add(new THREE.BoxGeometry(6.6,.23,.16),timber,-.9,3.28,3.51,lounge);
  add(new THREE.BoxGeometry(6.6,.22,.18),timber,-.9,3.28,5.55,lounge);
  // Iluminación cálida localizada: tiras y pequeños plafones, no numerosas PointLights.
  const concealed=new THREE.MeshBasicMaterial({color:0xe9ab75,toneMapped:false});
  add(new THREE.BoxGeometry(5.72,.025,.043),concealed,-.9,3.10,5.27,lounge);
  for(let i=0;i<7;i++){
    const xx=-3.55+i*.89;
    add(new THREE.CylinderGeometry(.075,.075,.035,12),concealed,xx,3.20,4.22,lounge);
    add(new THREE.BoxGeometry(.14,.02,.14),copper,xx,3.25,4.22,lounge);
  }
  // Plantas próximas: hojas 2D originales con alfa y volumen real en los tallos.
  // Cada maceta usa dos planos cruzados de vegetación para estereoscopía VR.
  const terraceLeafTex=texLoader.load(texturaBrooklyn('arbol-ribera-hojas-38.webp'));
  terraceLeafTex.colorSpace=THREE.SRGBColorSpace;
  const loungePlanterMat=new THREE.MeshStandardMaterial({color:0x55515a,roughness:.85});
  const loungeFoliage=[0x25473a,0x34563e,0x466e4d].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:.92}));
  const terraceLeafMat=new THREE.MeshStandardMaterial({map:terraceLeafTex,transparent:true,
    alphaTest:.21,side:THREE.DoubleSide,depthWrite:true,color:0x7caa82,roughness:1});
  for(const [x,z,scale] of [[-3.86,-2.79,.66],[3.83,-2.75,.70],[-3.83,2.80,.77],[3.84,2.73,.75]]){
    add(new THREE.CylinderGeometry(.28,.23,.69,14),loungePlanterMat,x,.35,z,lounge);
    add(new THREE.CylinderGeometry(.28,.28,.038,14),copper,x,.67,z,lounge);
    for(let k=0;k<4;k++){
      const theta=k*1.5708;
      const stem=add(new THREE.CylinderGeometry(.016,.025,1.10,6),loungeFoliage[k%loungeFoliage.length],
        x+.07*Math.cos(theta),1.06,z+.07*Math.sin(theta),lounge);
      stem.rotation.z=Math.cos(theta)*.18;
    }
    for(let k=0;k<2;k++){
      const leaf=add(new THREE.PlaneGeometry(1.47*scale,1.96*scale),terraceLeafMat,
        x,1.42*scale+.61,z,lounge);
      leaf.rotation.y=k*Math.PI/2+.36;
    }
  }
  // Sombras de contacto del set sobre el pavimento a y=0; todos los muebles
  // comparten ese plano. Son transparencias baratas, no shadowmaps por fotograma.
  const contactCanvas=document.createElement('canvas');contactCanvas.width=contactCanvas.height=128;
  const cc=contactCanvas.getContext('2d');const cg=cc.createRadialGradient(64,64,2,64,64,64);
  cg.addColorStop(0,'rgba(5,9,17,.48)');cg.addColorStop(.45,'rgba(8,12,18,.28)');cg.addColorStop(1,'rgba(5,8,14,0)');
  cc.fillStyle=cg;cc.fillRect(0,0,128,128);
  const contactTex=new THREE.CanvasTexture(contactCanvas);contactTex.colorSpace=THREE.SRGBColorSpace;
  const contactMat=new THREE.MeshBasicMaterial({map:contactTex,transparent:true,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  // Contact shadows of the podcast furniture are already in app/main.js.
  // Las cuatro jardineras tridimensionales con planos alfa del pabellón
  // sustituyen las antiguas macetas de hojas esféricas de aspecto artificial.

  // REAL-WORLD REFERENCE (not a photogrammetric reconstruction):
  // Se mira desde un estudio ficticio de Pier 1 / Brooklyn Bridge Park hacia Lower Manhattan.
  // -Z: East River, margen opuesta y skyline de Manhattan.
  // +X: Brooklyn Bridge, a un lado de la vista; NUNCA corta el centro de la terraza.
  // La escala relativa es métrica para garantizar paralaje binocular y barandillas rectas.
  const groundY=-27.1;
  const waterfrontY=groundY+.10;
  // Edificio del hotel y Brooklyn Bridge Park, antes del río.
  const brickPark=new THREE.MeshStandardMaterial({color:0x665d53,roughness:.93});
  const grassColor=textured('cesped-color-53.webp',1,1),grassNormal=textured('cesped-normal-53.webp',1,1);grassNormal.colorSpace=THREE.NoColorSpace;
  const grassMat=new THREE.MeshStandardMaterial({map:grassColor,normalMap:grassNormal,normalScale:new THREE.Vector2(.29,.29),color:0xadc0a1,roughness:1});
  const parkSoil=new THREE.MeshStandardMaterial({color:0x292f2c,roughness:1});
  const sidewalkMat=new THREE.MeshStandardMaterial({...concrete53,color:0xb8b7af,normalScale:new THREE.Vector2(.23,.23),roughness:1});
  // Materiales 2K nativos, generados píxel a píxel para la piedra y hormigón de la ribera.
  // No proceden de Google Maps, no son una fotografía ampliada ni un sustituto de fotogrametría.
  const pierStoneMap=textured('paseo-brooklyn-piedra-39.webp',44,1.3);
  const pierStoneNormal=textured('paseo-brooklyn-piedra-39-normal.webp',44,1.3);
  const pierStoneRough=textured('paseo-brooklyn-piedra-39-rugosidad.webp',44,1.3);
  pierStoneNormal.colorSpace=pierStoneRough.colorSpace=THREE.NoColorSpace;
  const pierStone=new THREE.MeshStandardMaterial({map:pierStoneMap,normalMap:pierStoneNormal,
    normalScale:new THREE.Vector2(.26,.26),roughnessMap:pierStoneRough,
    color:0xc4c5c2,roughness:.93,metalness:0});
  const quayConcreteMap=textured('muelle-brooklyn-hormigon-39.webp',52,1);
  const quayConcreteNormal=textured('muelle-brooklyn-hormigon-39-normal.webp',52,1);
  const quayConcreteRough=textured('muelle-brooklyn-hormigon-39-rugosidad.webp',52,1);
  quayConcreteNormal.colorSpace=quayConcreteRough.colorSpace=THREE.NoColorSpace;
  const quayConcrete=new THREE.MeshStandardMaterial({map:quayConcreteMap,normalMap:quayConcreteNormal,
    normalScale:new THREE.Vector2(.24,.24),roughnessMap:quayConcreteRough,
    color:0xc6c5c2,roughness:.92,metalness:0});

  const curbMat=new THREE.MeshStandardMaterial({...concrete53,color:0xd2c7b9,normalScale:new THREE.Vector2(.27,.27),roughness:1});
  add(new THREE.BoxGeometry(440,.28,74),brickPark,0,groundY-.14,-26);
  // El paseo público, los parterres y una ribera RECTILÍNEA; peatones solo en senderos visibles.
  add(new THREE.BoxGeometry(292,.065,7.0),pierStone,0,waterfrontY+.025,-57);
  add(new THREE.BoxGeometry(290,.085,4.5),pierStone,0,waterfrontY+.025,-34);
  add(new THREE.BoxGeometry(440,.32,1.75),quayConcrete,0,waterfrontY-.14,-65.1);
  for(const [x,z,w,d] of [[-140,-44,45,13],[-65,-46,44,12],[36,-45,34,13],[118,-46,40,13],[-9,-23,24,9]]){
    add(asphaltBox(w,.09,d),grassMat,x,waterfrontY+.03,z);
  }
  // Pequeños embarcaderos de Pier 1 y tablones de ribera. Geometría 3D
  // bajo el mirador, con sombras y pilotes; no interrumpen el canal navegable.
  const dockWood=new THREE.MeshStandardMaterial({color:0x62564d,roughness:.89,metalness:.01});
  const dockEdge=new THREE.MeshStandardMaterial({color:0x3b4345,roughness:.64,metalness:.32});
  for(const [dx,depth,width] of [[-142,12.5,6.8],[94,16.5,8.2]]){
    const z=-65.4-depth*.5;
    add(new THREE.BoxGeometry(width,.21,depth),dockWood,dx,groundY+.30,z);
    for(const edgeX of [-width*.48,width*.48])
      add(new THREE.BoxGeometry(.12,.32,depth),dockEdge,dx+edgeX,groundY+.34,z);
    for(const zz of [-65.7,-65.7-depth*.85])for(const side of [-1,1])
      add(new THREE.CylinderGeometry(.19,.23,2.8,8),dockEdge,
        dx+side*(width*.44),groundY-.87,zz);
    for(let i=0;i<Math.floor(depth/.7);i++){
      const plank=add(new THREE.BoxGeometry(width-.2,.022,.034),dockEdge,
        dx,groundY+.418,-65.6-i*.70);
      plank.material=dockEdge;
    }
  }
  // Zócalo de contención con juntas reales, norays de escorrentía y defensas.
  // El agua sigue libre de obstrucciones: todas las piezas están en la línea -65.
  const wallJoint=new THREE.MeshStandardMaterial({color:0x26292a,roughness:.95});
  const fenderMaterial=new THREE.MeshStandardMaterial({color:0x171c1f,roughness:.88,metalness:.05});
  const mooring=new THREE.InstancedMesh(new THREE.CylinderGeometry(.14,.17,1.12,10),
    fenderMaterial,44);
  const seamMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(.06,1.7,.035),wallJoint,54);
  const quayD=new THREE.Object3D();
  for(let i=0;i<54;i++){
    quayD.position.set(-210+i*7.9,groundY-.4,-66.26);
    quayD.rotation.set(0,0,0);quayD.scale.set(1,1,1);quayD.updateMatrix();
    seamMesh.setMatrixAt(i,quayD.matrix);
  }
  for(let i=0;i<44;i++){
    quayD.position.set(-207+i*9.5,groundY-.24,-66.75);
    quayD.rotation.set(0,0,(i%4===0?.09:0));quayD.scale.set(1,1,1);
    quayD.updateMatrix();mooring.setMatrixAt(i,quayD.matrix);
  }
  for(const inst of [mooring,seamMesh]){
    inst.instanceMatrix.needsUpdate=true;inst.frustumCulled=false;world.add(inst);
  }
  // Farolas cálidas a nivel de peatón; dos o tres son visibles desde arriba.
  const lampGlassMat=new THREE.MeshBasicMaterial({color:0xffd6a2,toneMapped:false});
  for(const x of [-115,-70,-24,23,68,113]){
    add(new THREE.CylinderGeometry(.055,.072,3.4,8),steel,x,groundY+1.72,-54);
    add(new THREE.SphereGeometry(.165,9,7),lampGlassMat,x,groundY+3.43,-54);
    const lampPool=add(new THREE.PlaneGeometry(4.8,4.8),
      new THREE.MeshBasicMaterial({color:0xf7b26e,transparent:true,opacity:.05,depthWrite:false}),
      x,waterfrontY+.12,-54);
    lampPool.rotation.x=-Math.PI/2;
  }
  // Árboles del parque: siluetas de hojas originales con transparencia alfa,
  // troncos 3D a escala y dos planos cruzados por copa. Evita los árboles de
  // icono/esfera. Instancias compartidas para no multiplicar draw calls en Quest.
  const treeCount=38;
  const leafTex=texLoader.load(texturaBrooklyn('arbol-ribera-hojas-38.webp'),undefined,undefined,
    ()=>console.warn('No se pudieron cargar las copas del parque'));
  leafTex.colorSpace=THREE.SRGBColorSpace;
  const leafMat=new THREE.MeshStandardMaterial({map:leafTex,transparent:false,
    alphaTest:.26,side:THREE.DoubleSide,depthWrite:true,roughness:1,
    color:0xc2c9b9});
  const barkColor=textured('corteza-color-53.webp',2,2),barkNormal=textured('corteza-normal-53.webp',2,2);barkNormal.colorSpace=THREE.NoColorSpace;
  const treeBark=new THREE.MeshStandardMaterial({map:barkColor,normalMap:barkNormal,normalScale:new THREE.Vector2(.55,.55),color:0xc4b8a9,roughness:1});
  const treeTrunks=new THREE.InstancedMesh(new THREE.CylinderGeometry(.115,.19,4.6,8),treeBark,treeCount);
  const treeCrowns=new THREE.InstancedMesh(new THREE.PlaneGeometry(7.8,7.9),leafMat,treeCount*3);
  const treeBranchGeo=new THREE.CylinderGeometry(.055,.085,2.1,6);
  const treeBranches=new THREE.InstancedMesh(treeBranchGeo,treeBark,treeCount*3);
  const treeObj=new THREE.Object3D();
  const parkTrees=[];
  for(let i=0;i<treeCount;i++){
    const x=-187+i*10.25+rand(-2.3,2.3);
    const z=-45+(i%4-1.5)*2.6+rand(-1.1,1.1);
    // Dejar libres los paseos peatonales y el pasillo entre estudio y vista.
    const sz=rand(.72,1.3),h=4.5*sz;
    treeObj.position.set(x,groundY+h*.5+.05,z);treeObj.rotation.set(0,0,0);
    treeObj.scale.set(sz,sz,sz);treeObj.updateMatrix();treeTrunks.setMatrixAt(i,treeObj.matrix);
    const crownAngle=random()*Math.PI;
    for(let side=0;side<3;side++){
      treeObj.position.set(x,groundY+5.45*sz,z);
      treeObj.rotation.set(side===2?.22:0,crownAngle+side*Math.PI/3,0);
      treeObj.scale.set(sz,sz,sz);treeObj.updateMatrix();treeCrowns.setMatrixAt(i*3+side,treeObj.matrix);
    }
    for(let branch=0;branch<3;branch++){
      const a=branch*2.094+random()*.35;
      treeObj.position.set(x+Math.sin(a)*.44*sz,groundY+4.13*sz,z+Math.cos(a)*.44*sz);
      treeObj.rotation.set(Math.sin(a)*.75,0,-Math.cos(a)*.72);
      treeObj.scale.set(sz,sz,sz);treeObj.updateMatrix();treeBranches.setMatrixAt(i*3+branch,treeObj.matrix);
    }
    parkTrees.push([x,z,sz]);
  }
  for(const inst of [treeTrunks,treeCrowns,treeBranches]){
    inst.instanceMatrix.needsUpdate=true;inst.frustumCulled=false;world.add(inst);
  }
  // Bancos y papeleras junto al paseo; no obstruyen las calles ni el agua.
  const benchWood=new THREE.MeshStandardMaterial({...wood53,color:0xb0a092,normalScale:new THREE.Vector2(.23,.23),roughness:1});
  for(const x of [-145,-95,-45,20,71,119]){
    add(new THREE.BoxGeometry(2.1,.12,.56),benchWood,x,groundY+.53,-38.3);
    add(new THREE.BoxGeometry(2.1,.60,.11),benchWood,x,groundY+.97,-38.62);
    for(const dx of [-.88,.88])add(new THREE.BoxGeometry(.065,.52,.48),steel,x+dx,groundY+.29,-38.3);
    add(new THREE.CylinderGeometry(.17,.17,.79,9),charcoal,x+3.0,groundY+.42,-38.5);
  }
  // Furman Street está detrás de la terraza y no se cruza con el río.
  const brooklynStreet=add(asphaltBox(370,.05,8),roadMatLong,0,groundY+.045,41);
  for(const zz of [35.4,46.4])add(new THREE.BoxGeometry(370,.09,2.25),sidewalkMat,0,groundY+.07,zz);
  const roadPaintTex=textured('pintura-vial-51.webp');
  const roadPaintOpts={map:roadPaintTex,roughness:.92,metalness:0,alphaTest:.5};
  const laneMark=new THREE.MeshStandardMaterial({...roadPaintOpts,color:0xbfa058});
  const edgePaint=new THREE.MeshStandardMaterial({...roadPaintOpts,color:0xd1d3ce});
  const curbRoad=new THREE.MeshStandardMaterial({...concrete53,color:0xc9c6bf,normalScale:new THREE.Vector2(.28,.28),roughness:1});
  const drainMat=new THREE.MeshStandardMaterial({color:0x313339,metalness:.55,roughness:.8});
  function roadDetail(x,z,width,length,alongX,hasIntersections=false){
    const side=width/2;
    for(const sign of [-1,1]){
      add(new THREE.BoxGeometry(alongX?length:.09,.012,alongX?.09:length),edgePaint,x+(alongX?0:sign*(side-.33)),groundY+.081,z+(alongX?sign*(side-.33):0));
      if(!hasIntersections){add(new THREE.BoxGeometry(alongX?length:.24,.18,alongX?.24:length),curbRoad,x+(alongX?0:sign*(side+.12)),groundY+.11,z+(alongX?sign*(side+.12):0));}
    }
  }
  roadDetail(0,41,8,370,true);
  for(let x=-165;x<=165;x+=18)for(const z of [37.18,44.82]){
    add(new THREE.BoxGeometry(.62,.014,.32),drainMat,x,groundY+.079,z);
    for(let k=0;k<4;k++)add(new THREE.BoxGeometry(.035,.008,.26),steel,x-.23+k*.15,groundY+.09,z);
  }
  for(let x=-165;x<=165;x+=14)add(new THREE.BoxGeometry(5,.012,.085),laneMark,x,groundY+.082,41);
  // Señalización y pasos peatonales sobre la calle realmente visible desde la terraza.
  const crossingPaint=new THREE.MeshStandardMaterial({...roadPaintOpts,color:0xc7c8bd});
  for(const cx of [-73,38,119])for(let stripe=0;stripe<7;stripe++)
    add(new THREE.BoxGeometry(.60,.011,5.7),crossingPaint,cx+stripe*.88,groundY+.09,41);
  // EAST RIVER. El agua permanece libre: no hay más vehículos circulando sobre ella.
  // East River animado: oleaje de baja amplitud, normales microscópicas originales de 2048,
  // Fresnel de ángulo de visión y reflejos urbanos estilizados sobre una superficie 3D plana.
  // No es una captura de pantalla ni una imagen fija ampliada.
  const waterNormal=textured('agua-normal-2k-nativo.webp',1,1);
  waterNormal.colorSpace=THREE.NoColorSpace;
  const shoreCanvas=document.createElement('canvas');shoreCanvas.width=2048;shoreCanvas.height=512;
  const shoreAtlas=new THREE.CanvasTexture(shoreCanvas);shoreAtlas.colorSpace=THREE.SRGBColorSpace;
  const waterUniforms={uTime:{value:0},uNormal:{value:waterNormal},uShore:{value:shoreAtlas},
    uFerryA:{value:-170},uFerryB:{value:140},uWaterY:{value:groundY+.075},
    uMirror:{value:shoreAtlas},uMirrorMatrix:{value:new THREE.Matrix4()},uMirrorReady:{value:0},
    uBridgeHeight:{value:groundY+15.04},uBridgeFrom:{value:new THREE.Vector2(58,-61)},uBridgeTo:{value:new THREE.Vector2(183,-216)}};
  const waterMat=new THREE.ShaderMaterial({uniforms:waterUniforms,fog:false,depthWrite:true,
    vertexShader:`
      varying vec2 vUvWater; varying vec3 vWaterWorld;
      uniform float uTime;
      void main(){
        vUvWater=uv;
        vec3 p=position;
        // Relieve amplio y discreto; el microoleaje lo aporta el normal map.
        p.z += .040*sin(p.x*.21+uTime*.72)*cos(p.y*.37+uTime*.43)
              +.025*sin(p.x*.57-p.y*.19+uTime*.34);
        vec4 w=modelMatrix*vec4(p,1.0);vWaterWorld=w.xyz;
        gl_Position=projectionMatrix*viewMatrix*w;
      }`,
    fragmentShader:`
      precision highp float;
      varying vec2 vUvWater; varying vec3 vWaterWorld;
      uniform float uTime; uniform sampler2D uNormal; uniform sampler2D uShore;
      uniform sampler2D uMirror; uniform mat4 uMirrorMatrix; uniform float uMirrorReady;
      uniform float uFerryA;uniform float uFerryB;
      uniform float uWaterY,uBridgeHeight; uniform vec2 uBridgeFrom,uBridgeTo;
      float gaussian(float a,float width){return exp(-a*a/max(width*width,0.001));}
      // Burbujas de reflejo fragmentadas por las pequeñas olas.
      float reflectedLight(float sourceX,float sourceZ,float spread,float jitter){
        // The reflection streak follows the light-to-eye azimuth, not a fixed world X stripe.
        vec2 light=vec2(sourceX,sourceZ);
        vec2 delta=cameraPosition.xz-light;
        vec2 axis=delta/max(length(delta),.001);
        vec2 displacement=vWaterWorld.xz-light;
        float axial=dot(displacement,axis);
        float lateral=dot(displacement,vec2(-axis.y,axis.x));
        float transverse=exp(-abs(lateral+jitter)/(spread+max(axial,0.0)*.035));
        float along=exp(-abs(axial)*.008)*smoothstep(-8.0,1.0,axial);
        float breaks=pow(.52+.48*sin(vWaterWorld.z*5.8+uTime*.51+jitter*.6),4.1);
        float breakup=.65+.35*sin(vWaterWorld.x*2.7-vWaterWorld.z*1.7+uTime*.41);
        return transverse*along*(.11+.89*breaks)*breakup;
      }
      // Wake is a world-space, tapered V behind the stern, not a plane attached
      // to the boat. Direction +/-1 corresponds to its actual X movement.
      float boatWake(float bx,float bz,float direction){
        float aft=(bx-vWaterWorld.x)*direction-12.1;
        float transverse=abs(vWaterWorld.z-bz);
        float tail=smoothstep(0.0,2.0,aft)*(1.0-smoothstep(30.0,49.0,aft));
        float width=2.15+max(aft,0.0)*.32;
        float arms=gaussian(transverse-width,.45+.025*max(aft,0.0));
        float core=(gaussian(transverse-2.14,.72+.055*max(aft,0.0))+.25*gaussian(transverse,1.2+.04*max(aft,0.0)))*exp(-max(aft,0.0)*.075);
        float noise=sin(aft*1.23+transverse*3.61-uTime*.83)*sin(aft*2.73-transverse*1.77+uTime*.62);
        float ripples=.24+.76*pow(abs(sin(aft*2.7+transverse*1.9-uTime*1.3+noise*1.8)),2.0);
        return tail*(arms*.64+core*.34)*ripples;
      }
      // Reflected ray meets the actual bridge deck height. Distance to the
      // two rail edges and repeated lamp positions gives a broken light band.
      vec3 bridgeReflection(vec3 ray,float fresnel){
        if(ray.y<=.025)return vec3(0.0);
        float t=(uBridgeHeight-vWaterWorld.y)/ray.y;
        if(t<=0.0||t>650.0)return vec3(0.0);
        vec2 p=vWaterWorld.xz+ray.xz*t;
        vec2 axis=uBridgeTo-uBridgeFrom;
        float len=length(axis);vec2 tangent=axis/len;
        vec2 q=p-uBridgeFrom;
        float along=dot(q,tangent),across=dot(q,vec2(-tangent.y,tangent.x));
        float edges=gaussian(abs(across)-6.15,.85+min(t*.004,1.5));
        float lamps=.30+.70*pow(.5+.5*cos(along*6.283185*37.0/len),5.0);
        float ends=smoothstep(0.0,3.0,along)*(1.0-smoothstep(len-3.0,len,along));
        return vec3(.95,.54,.23)*edges*lamps*ends*fresnel*.46*exp(-t*.0025);
      }
      void main(){
        vec2 t=vUvWater*vec2(16.0,7.0);
        vec3 n1=texture2D(uNormal,t+vec2(uTime*.012,uTime*.009)).xyz*2.0-1.0;
        vec3 n2=texture2D(uNormal,t*1.87+vec2(-uTime*.016,uTime*.014)).xyz*2.0-1.0;
        // Tercer plano de onda a escala grande: rompe el patrón periódico de
        // normales, de noche es más importante la discontinuidad del reflejo.
        vec3 n3=texture2D(uNormal,t*.33+vec2(-uTime*.005,uTime*.006)).xyz*2.0-1.0;
        vec2 normalXY=(n1.xy*.49+n2.xy*.35+n3.xy*.16)*.48;
        vec3 N=normalize(vec3(normalXY.x,1.0,-normalXY.y));
        vec3 V=normalize(cameraPosition-vWaterWorld);
        // Schlick for air/water interface: F0 approximately 0.0204.
        float fres=.0204+.9796*pow(1.0-clamp(dot(N,V),0.0,1.0),5.0);
        // Oscurecimiento del ángulo vertical y reflejo cromático del cielo nocturno.
        // Sin capturar pantalla, usando normal PBR y agua de geometría auténtica.
        float skyFactor=clamp(.07+.72*fres,0.0,1.0);
        vec3 deep=vec3(.005,.016,.025),sky=vec3(.021,.038,.055);
        vec3 color=mix(deep,sky,skyFactor);
        // Approximate the far bank with a preprojected atlas of the actual city
        // geometry and its illuminated windows. Every eye samples independently.
        // Small normal variations break the mirror image without fixed light strips.
        vec3 reflected=reflect(-V,normalize(vec3(normalXY.x*.28,1.0,-normalXY.y*.28)));
        float shoreT=(-200.0-vWaterWorld.z)/min(reflected.z,-.001);
        vec3 shoreHit=vWaterWorld+reflected*shoreT;
        vec2 shoreUV=vec2(.5+shoreHit.x/760.0,(shoreHit.y-uWaterY)/180.0);
        float shoreValid=step(.02,-reflected.z)*step(0.0,shoreT)*step(0.0,shoreUV.x)*step(shoreUV.x,1.0)*step(0.0,shoreUV.y)*step(shoreUV.y,1.0);
        vec4 bank=texture2D(uShore,clamp(shoreUV,0.0,1.0));
        float edge=smoothstep(0.0,.025,shoreUV.x)*smoothstep(0.0,.025,1.0-shoreUV.x);
        float bankWeight=shoreValid*edge*bank.a*(.20+.52*fres);
        color=mix(color,bank.rgb*.75,bankWeight);
        vec4 mirrorClip=uMirrorMatrix*vec4(vWaterWorld,1.0);
        vec2 mirrorUV=mirrorClip.xy/max(mirrorClip.w,.001)*.5+.5;
        mirrorUV+=normalXY*vec2(.013,.025)*(.45+.55*fres);
        float mirrorValid=step(0.0,mirrorUV.x)*step(mirrorUV.x,1.0)*step(0.0,mirrorUV.y)*step(mirrorUV.y,1.0)*step(.001,mirrorClip.w);
        vec3 mirrorRGB=texture2D(uMirror,clamp(mirrorUV,0.0,1.0)).rgb;
        float mirrorEdge=smoothstep(0.0,.045,mirrorUV.x)*smoothstep(0.0,.045,1.0-mirrorUV.x)*smoothstep(0.0,.045,mirrorUV.y)*smoothstep(0.0,.045,1.0-mirrorUV.y);
        float mirrorMix=uMirrorReady*mirrorValid*mirrorEdge;
        color=mix(color,mix(deep,mirrorRGB,.05+.90*fres),mirrorMix*.88);
        // Reflejos de fuentes concretas de ribera; sin franjas de neón periódicas.
        float jitter=normalXY.x*19.0+1.1*sin(vWaterWorld.z*1.32+uTime*.36)
                    +.65*sin(vWaterWorld.x*.79-vWaterWorld.z*1.19+uTime*.55);
        vec3 glows=vec3(0.0);
        glows+=vec3(.72,.36,.14)*reflectedLight(-179.,-199.,3.8,jitter)*.27;
        glows+=vec3(.94,.54,.25)*reflectedLight(-116.,-199.,4.1,jitter)*.32;
        glows+=vec3(.24,.43,.67)*reflectedLight(-36.,-199.,3.2,jitter)*.23;
        glows+=vec3(.83,.45,.23)*reflectedLight(52.,-199.,4.2,jitter)*.29;
        glows+=vec3(.36,.61,.75)*reflectedLight(137.,-199.,3.6,jitter)*.27;
        glows+=vec3(.86,.57,.30)*reflectedLight(202.,-199.,4.7,jitter)*.29;
        // Estelas especulares ligadas a los ferris animados: posición común
        // con sus luces y el movimiento real, nunca halos flotantes fijos.
        float ferryAReach=exp(-abs(vWaterWorld.z+116.0)*.074);
        float ferryBReach=exp(-abs(vWaterWorld.z+150.0)*.074);
        glows+=vec3(.85,.71,.47)*reflectedLight(uFerryA,-116.,1.25,jitter*.4)*.16*ferryAReach;
        glows+=vec3(.52,.69,.77)*reflectedLight(uFerryB,-150.,1.15,jitter*.4)*.14*ferryBReach;
        float nearBank=exp(-abs(vWaterWorld.z+66.0)*.021);
        glows+=vec3(.44,.26,.13)*nearBank*.12*pow(.55+.45*sin(vWaterWorld.x*.17+uTime*.37),5.0);
        // Foam/turbulence remains behind each moving hull. No leading wake.
        float wake=boatWake(uFerryA,-116.0,-1.0)+boatWake(uFerryB,-150.0,1.0);
        color+=glows*(.25+.75*fres)*(1.0-.65*mirrorMix);
        color+=bridgeReflection(reflected,fres)*(1.0-.7*mirrorMix);
        color=mix(color,vec3(.12,.15,.16),clamp(wake*(.28+.24*fres),0.0,.65));
        // Grazing-angle horizon glint: discontinuous, tied to the wave normals.
        float axial=pow(max(dot(reflect(-V,N),normalize(vec3(.20,.30,-.91))),0.0),92.0);
        color+=vec3(.15,.20,.27)*axial*(.015+.10*fres);
        // Brillo disperso de luna a baja intensidad.
        float moon=pow(max(dot(reflect(-V,N),normalize(vec3(.35,.50,-.79))),0.0),100.0);
        color+=vec3(.23,.32,.44)*moon*(.045+.16*fres);
        // Pequeñas crestas de espuma y destellos dispersos, no franjas planas
        // repetidas. La amplitud se atenúa para conservar un East River oscuro.
        float chop=sin(vWaterWorld.x*2.13+uTime*.77)*sin(vWaterWorld.z*3.09-uTime*.64)
                  +.4*sin(vWaterWorld.z*7.1+vWaterWorld.x*1.9+uTime*.91);
        color+=vec3(.040,.064,.078)*pow(max(chop-.79,0.0),3.0)*(.21+.35*fres);
        gl_FragColor=vec4(max(color,vec3(0.0)),1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
  const river=add(new THREE.PlaneGeometry(830,132,52,18),waterMat,0,groundY+.075,-132);
  river.rotation.x=-Math.PI/2; // Brooklyn -66, Manhattan -198. Geometría verdadera.
  river.name='East River · agua dinámica con reflejos';
  const quayMat=quayConcrete;
  for(const zz of [-66.15,-197.85]){
    add(new THREE.BoxGeometry(760,.5,2.1),quayMat,0,groundY+.25,zz);
    const lamps=new THREE.InstancedMesh(new THREE.BoxGeometry(.26,.25,.33),warm,70);
    const dummy=new THREE.Object3D();
    for(let i=0;i<70;i++){
      dummy.position.set(-300+i*8.7,groundY+.62,zz);dummy.rotation.set(0,0,0);
      dummy.scale.set(1,1,1);dummy.updateMatrix();lamps.setMatrixAt(i,dummy.matrix);
    }
    lamps.instanceMatrix.needsUpdate=true;lamps.frustumCulled=false;world.add(lamps);
  }
  // Retiradas las tiras luminosas aleatorias sobre el río. Consumir las mismas
  // muestras mantiene idéntica la semilla de los edificios de esta edición.
  for(let tint=0;tint<2;tint++)for(let i=0;i<42;i++){
    rand(-340,340);rand(-184,-84);rand(.5,1.6);rand(1.5,4.2);
  }
  // Manhattan waterfront: carretera y aceras al otro lado, no una cuadrícula bajo el río.
  add(new THREE.BoxGeometry(760,.25,10),pierStone,0,groundY+.03,-205);
  const roadSegments=[-216,-252,-288,-324,-360,-396,-432];
  const dashPositions=[];
  for(const rz of roadSegments){
    add(asphaltBox(710,.055,6.8),roadMatLong,0,groundY+.045,rz);
    for(let x=-345;x<345;x+=11){if(Array.from({length:19},(_,j)=>-325+j*36).some(cx=>Math.abs(cx-x)<6))continue;dashPositions.push([x,rz]);}
    // Curbs and pavements between intersections, never across a junction.
    for(let j=0;j<18;j++)for(const side of [-1,1]){
      const cx=-325+j*36+18;
      add(new THREE.BoxGeometry(27.6,.13,1.5),sidewalkMat,cx,groundY+.07,rz+side*4.23);
      add(new THREE.BoxGeometry(27.6,.19,.22),curbRoad,cx,groundY+.10,rz+side*3.5);
      add(new THREE.BoxGeometry(27.4,.012,.07),edgePaint,cx,groundY+.082,rz+side*3.03);
    }
  }
  const dashes=new THREE.InstancedMesh(new THREE.BoxGeometry(3.4,.009,.085),laneMark,dashPositions.length);
  const dashD=new THREE.Object3D();
  dashPositions.forEach(([x,z],i)=>{dashD.position.set(x,groundY+.082,z);dashD.rotation.set(0,0,0);dashD.scale.set(1,1,1);dashD.updateMatrix();dashes.setMatrixAt(i,dashD.matrix);});
  dashes.instanceMatrix.needsUpdate=true;dashes.frustumCulled=false;world.add(dashes);
  for(let x=-325;x<=325;x+=36){
    // Split at junctions: no overlapping asphalt planes or distant z-fighting.
    const cuts=[-464.5,...roadSegments.slice().reverse(),-199.5];
    for(let k=0;k<cuts.length-1;k++){
      const a=cuts[k]+(k===0?0:3.4),b=cuts[k+1]-(k===cuts.length-2?0:3.4);
      if(b>a)add(asphaltBox(7.2,.055,b-a),roadMatPhoto,x,groundY+.045,(a+b)/2);
    }
    for(let z=-455;z<-205;z+=11){if(roadSegments.some(r=>Math.abs(r-z)<6))continue;add(new THREE.BoxGeometry(.085,.009,3.4),laneMark,x,groundY+.083,z);}
    for(let j=0;j<roadSegments.length-1;j++)for(const side of [-1,1]){
      const z=(roadSegments[j]+roadSegments[j+1])/2;
      add(new THREE.BoxGeometry(1.48,.13,27.6),sidewalkMat,x+side*4.45,groundY+.07,z);
      add(new THREE.BoxGeometry(.22,.19,27.6),curbRoad,x+side*3.71,groundY+.10,z);
      add(new THREE.BoxGeometry(.07,.012,27.3),edgePaint,x+side*3.25,groundY+.084,z);
    }
  }
  // Markings at selected visible junctions: aligned to both axes, stop lines outside zebra crossings.
  for(const cx of [-181,-37,143])for(const rz of [-216,-252,-288,-324]){
    for(const sign of [-1,1]){
      for(let k=0;k<6;k++){
        add(new THREE.BoxGeometry(.48,.008,1.65),crossingPaint,cx-2.7+k*1.08,groundY+.092,rz+sign*4.35);
        add(new THREE.BoxGeometry(1.65,.008,.48),crossingPaint,cx+sign*4.5,groundY+.092,rz-2.7+k*1.08);
      }
      add(new THREE.BoxGeometry(2.9,.009,.14),edgePaint,cx+sign*1.5,groundY+.091,rz+sign*5.43);
      add(new THREE.BoxGeometry(.14,.009,2.8),edgePaint,cx+sign*5.65,groundY+.091,rz-sign*1.45);
    }
  }
  // Semáforos urbanos junto a los cruces visibles: postes y tres ópticas,
  // la fase lumínica se modela con materiales emisivos económicos.
  const trafficHousing=new THREE.MeshStandardMaterial({color:0x343934,roughness:.73});
  const signalOff=new THREE.MeshBasicMaterial({color:0x332e22});
  const signalGreen=new THREE.MeshBasicMaterial({color:0x4ea780,toneMapped:false});
  for(const sx of [-181,-37,143]){
    const sy=groundY+4.1,sz=-252;
    add(new THREE.CylinderGeometry(.068,.078,4.6,8),lampDarkPlaceholder(),sx,groundY+2.32,sz+4.1);
    add(new THREE.BoxGeometry(.12,.12,1.95),trafficHousing,sx,sy,sz+3.18);
    const lightBox=add(new THREE.BoxGeometry(.40,1.04,.32),trafficHousing,sx,sy-.40,sz+2.22);
    for(let k=0;k<3;k++){
      const lens=add(new THREE.SphereGeometry(.105,10,8),k===2?signalGreen:signalOff,
          sx,sy-.07-k*.31,sz+2.04);
      lens.scale.z=.36;
    }
  }
  function lampDarkPlaceholder(){return steel;}
  // Reflejos en asfalto húmedo: manchas suaves sin luces dinámicas adicionales.
  // Posición restringida a calzadas visibles y amortiguada para no parecer neón.
  const puddleCanvas=document.createElement('canvas');puddleCanvas.width=puddleCanvas.height=128;
  const pc=puddleCanvas.getContext('2d');
  const pd=pc.createRadialGradient(64,64,0,64,64,64);
  pd.addColorStop(0,'rgba(245,193,118,.29)');
  pd.addColorStop(.33,'rgba(172,150,130,.15)');
  pd.addColorStop(1,'rgba(30,42,61,0)');
  pc.fillStyle=pd;pc.fillRect(0,0,128,128);
  const puddleTex=new THREE.CanvasTexture(puddleCanvas);puddleTex.colorSpace=THREE.SRGBColorSpace;
  const puddles=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),
    new THREE.MeshBasicMaterial({map:puddleTex,transparent:true,depthWrite:false,
      blending:THREE.AdditiveBlending,side:THREE.DoubleSide}),72);
  const pp=new THREE.Object3D();
  for(let i=0;i<72;i++){
    const z=roadSegments[Math.floor(random()*roadSegments.length)];
    pp.position.set(rand(-290,290),groundY+.096,z);
    pp.rotation.set(-Math.PI/2,0,0);
    pp.scale.set(rand(2.1,5.2),rand(3.5,11.5),1);
    pp.updateMatrix();puddles.setMatrixAt(i,pp.matrix);
  }
  puddles.instanceMatrix.needsUpdate=true;puddles.frustumCulled=false;world.add(puddles);

  // Alumbrado público en ACERAS: columnas, brazos y cabezales instanciados.
  // Los pequeños halos se representan con una textura original suave; sin
  // docenas de luces dinámicas que saturen el procesador de Quest.
  const streetPositions=[];
  for(const z of [-54.8,46.4,-204.1,-222.1]){
    for(let x=-264;x<=264;x+=24){
      if(z===46.4&&Math.abs(x)>162)continue;
      streetPositions.push({x:x+(z===-204.1?7:0),z});
    }
  }
  const lampDark=new THREE.MeshStandardMaterial({color:0x31383e,metalness:.55,roughness:.57});
  const lampGold=new THREE.MeshBasicMaterial({color:0xffd19b,toneMapped:false});
  const lampElements=[
    new THREE.InstancedMesh(new THREE.CylinderGeometry(.065,.092,4.8,7),lampDark,streetPositions.length),
    new THREE.InstancedMesh(new THREE.BoxGeometry(.86,.075,.10),lampDark,streetPositions.length),
    new THREE.InstancedMesh(new THREE.BoxGeometry(.44,.09,.32),lampGold,streetPositions.length)
  ];
  const lg=new THREE.Object3D();
  streetPositions.forEach((p,i)=>{
    const positions=[[p.x,groundY+2.40,p.z],[p.x+.34,groundY+4.76,p.z],[p.x+.72,groundY+4.69,p.z]];
    positions.forEach(([x,y,z],j)=>{
      lg.position.set(x,y,z);lg.rotation.set(0,0,0);lg.scale.set(1,1,1);
      lg.updateMatrix();lampElements[j].setMatrixAt(i,lg.matrix);
    });
  });
  for(const mesh of lampElements){mesh.instanceMatrix.needsUpdate=true;
    mesh.frustumCulled=false;world.add(mesh);}
  // Superficies cálidas pequeñas sobre las aceras, alineadas con las farolas.
  const lampPoolTexture=new THREE.CanvasTexture((()=>{
    const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
    const c=canvas.getContext('2d'),g=c.createRadialGradient(64,64,1,64,64,64);
    g.addColorStop(0,'rgba(252,207,155,.31)');g.addColorStop(.32,'rgba(248,200,145,.23)');g.addColorStop(.67,'rgba(229,173,112,.095)');
    g.addColorStop(1,'rgba(155,112,69,0)');c.fillStyle=g;c.fillRect(0,0,128,128);
    return canvas;
  })());
  lampPoolTexture.colorSpace=THREE.SRGBColorSpace;
  const lampPools=new THREE.InstancedMesh(new THREE.PlaneGeometry(9.2,9.2),
    new THREE.MeshBasicMaterial({map:lampPoolTexture,transparent:true,depthWrite:false,
      blending:THREE.AdditiveBlending,side:THREE.DoubleSide}),streetPositions.length);
  streetPositions.forEach((p,i)=>{
    lg.position.set(p.x+.72,groundY+.092,p.z);lg.rotation.set(-Math.PI/2,0,0);
    lg.scale.set(1,1,1);lg.updateMatrix();lampPools.setMatrixAt(i,lg.matrix);
  });
  lampPools.instanceMatrix.needsUpdate=true;lampPools.frustumCulled=false;world.add(lampPools);
  // Destello atmosférico alrededor del foco (una llamada de dibujo).
  // PointsMaterial calcula el tamaño de cada punto con distancia real.
  const haloCanvas=document.createElement('canvas');haloCanvas.width=haloCanvas.height=128;
  const hc=haloCanvas.getContext('2d'),hg=hc.createRadialGradient(64,64,1,64,64,64);
  hg.addColorStop(0,'rgba(255,226,168,.85)');hg.addColorStop(.14,'rgba(255,193,109,.46)');
  hg.addColorStop(.55,'rgba(253,168,91,.12)');hg.addColorStop(1,'rgba(253,164,82,0)');
  hc.fillStyle=hg;hc.fillRect(0,0,128,128);
  const haloTexture=new THREE.CanvasTexture(haloCanvas);haloTexture.colorSpace=THREE.SRGBColorSpace;
  const glowPositions=new Float32Array(streetPositions.length*3);
  streetPositions.forEach((p,i)=>{glowPositions.set([p.x+.72,groundY+4.69,p.z],i*3);});
  const glowGeometry=new THREE.BufferGeometry();
  glowGeometry.setAttribute('position',new THREE.Float32BufferAttribute(glowPositions,3));
  const glowPoints=new THREE.Points(glowGeometry,new THREE.PointsMaterial({
    color:0xffdfb3,size:1.65,sizeAttenuation:true,map:haloTexture,
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:true}));
  glowPoints.frustumCulled=false;world.add(glowPoints);
  // Bolardos de ribera y bordillo junto al parque: profundidad desde el estudio.
  const bollardGeo=new THREE.CylinderGeometry(.15,.19,.76,8);
  const bollards=new THREE.InstancedMesh(bollardGeo,steel,44);
  for(let i=0;i<44;i++){
    lg.position.set(-230+i*10.7,groundY+.41,-58.8);
    lg.rotation.set(0,0,0);lg.scale.set(1,1,1);lg.updateMatrix();
    bollards.setMatrixAt(i,lg.matrix);
  }
  bollards.instanceMatrix.needsUpdate=true;bollards.frustumCulled=false;world.add(bollards);

  const infrastructure=createInfrastructure(THREE,world,{add,textured,asphaltBox,roadMat:roadMatLong,groundY,warm,steel});
  const {bridge,deckY,boats}=infrastructure;
  // Halo vertical detrás de las torres, sutil. Skyline de Manhattan queda hacia -Z.
  const skylineCanvas=document.createElement('canvas');skylineCanvas.width=512;skylineCanvas.height=256;
  const gg=skylineCanvas.getContext('2d'),ggrad=gg.createLinearGradient(0,0,0,256);
  ggrad.addColorStop(0,'rgba(21,39,70,0)');ggrad.addColorStop(.65,'rgba(59,77,92,.045)');
  ggrad.addColorStop(1,'rgba(229,143,80,.11)');gg.fillStyle=ggrad;gg.fillRect(0,0,512,256);
  const skylineGlow=new THREE.Mesh(new THREE.PlaneGeometry(600,210),
    new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(skylineCanvas),transparent:true,depthWrite:false,fog:false,side:THREE.DoubleSide}));
  skylineGlow.position.set(0,31,-460);world.add(skylineGlow);
  const airplane=new THREE.Group();world.add(airplane);
  for(const [i,c] of [0xfff2de,0xef4852].entries()){
    const lamp=new THREE.Mesh(new THREE.SphereGeometry(.15,8,6),new THREE.MeshBasicMaterial({color:c,toneMapped:false}));
    lamp.position.x=i?.46:-.46;airplane.add(lamp);
  }

  // Tejido de fachadas, con UV que repiten ventanas según metros reales.
  // Cuatro fotografías de fachadas originales (NO ampliadas): ladrillo,
  // caliza, vidrio y piedra. Permanecen PEGADAS a volúmenes físicos 3D.
  // Texturas fotográficas originales: 8 estilos existentes + 6 acabados
  // independientes de color y emisión a la resolución NATIVA (621 px).
  const photoFiles=['fachada-ladrillo-ny.webp','fachada-caliza-ny.webp',
    'fachada-vidrio-ny.webp','fachada-piedra-ny.webp',
    'fachada-ladrillo-alternativa.webp','fachada-caliza-alternativa.webp',
    'fachada-vidrio-alternativa.webp','fachada-piedra-alternativa.webp'];
  const extraFacadeKinds=['brick','stone','glass','brick','stone','glass'];
  const extraFacadeNames=['loft-ladrillo','residencial-piedra','oficina-vidrio',
    'almacen-ladrillo','artdeco-caliza','torre-corporativa'];
  const fronts=photoFiles.map((file,i)=>{
    const kind=i%4;
    const tile=textured(file);
    const master=['ladrillo','caliza','vidrio','piedra'][kind];
    const emission=textured('fachada-'+master+'-ny-ventanas.webp');
    const bump=textured('fachada-'+master+'-ny-relieve.webp');
    bump.colorSpace=THREE.NoColorSpace;
    return new THREE.MeshStandardMaterial({
      map:tile,color:kind===2?0xcfd9e2:i>=4?0xbfbfc1:0xe3ded7,
      emissiveMap:emission,emissive:0xffffff,emissiveIntensity:kind===2?.56:.48,
      bumpMap:bump,bumpScale:kind===2?.006:.019,
      roughness:kind===2?.38:kind===0?.88:.92,metalness:kind===2?.19:.018,
    });
  });
  extraFacadeNames.forEach((name,i)=>{
    const kind=extraFacadeKinds[i],glass=kind==='glass';
    const prefix='fachada-'+name;
    const map=textured(prefix+'-34.webp');
    const emissiveMap=textured(prefix+'-emision-34.webp');
    const roughnessMap=textured(prefix+'-rough-34.webp');roughnessMap.colorSpace=THREE.NoColorSpace;
    fronts.push(new THREE.MeshStandardMaterial({map,emissiveMap,roughnessMap,
      color:0xe8e4de,emissive:0xffffff,emissiveIntensity:glass?.43:.52,
      roughness:glass?.64:1,metalness:glass?.15:.02}));
  });
  // Doce nuevos acabados fotográficos originales, generados del material
  // base a la resolución NATIVA 621x621 (sin aumentar píxeles). Cambian la
  // temperatura, el contraste y qué plantas tienen luz, no deforman ventanas.
  for(const base of extraFacadeNames){
    for(const variant of ['a','b']){
      const stem='fachada-'+base+'-38-'+variant;
      const map=textured(stem+'.webp');
      const emissiveMap=textured(stem+'-emision.webp');
      const roughnessMap=textured('fachada-'+base+'-rough-34.webp');
      roughnessMap.colorSpace=THREE.NoColorSpace;
      const glass=base.includes('vidrio')||base.includes('corporativa');
      fronts.push(new THREE.MeshStandardMaterial({map,emissiveMap,roughnessMap,
        color:0xe8e5e0,emissive:0xffffff,
        emissiveIntensity:variant==='b'?.51:.35,
        roughness:glass?.58:.93,metalness:glass?.17:.017}));
    }
  }
  const buildingRoof=new THREE.MeshStandardMaterial({color:0x272a2e,roughness:.91});
  function facadeBox(w,h,d){
    const geo=new THREE.BoxGeometry(w,h,d);
    const uv=geo.attributes.uv;
    for(let face=0;face<6;face++){
      // Facade photo represents approx 20m horizontally and 22m vertically.
      // Each material is sampled repeatedly on the appropriate actual dimensions.
      const uvX=face<2?d/20:face<4?w/20:w/20;
      const uvY=face===2||face===3?d/20:h/22;
      for(let i=0;i<4;i++){
        const idx=face*4+i;uv.setXY(idx,uv.getX(idx)*uvX,uv.getY(idx)*uvY);
      }
    }
    uv.needsUpdate=true;
    // Ordenar caras del BoxGeometry: 4 paredes primero, tejado y base después.
    // En Three cada material-group dispara su propio dibujo. Aquí 2 en vez de 6,
    // preservando UV, normales y materiales (ahorro ~4 por edificio).
    const triangles=Array.from(geo.getIndex().array);
    geo.setIndex([...triangles.slice(0,12),...triangles.slice(24,36),...triangles.slice(12,24)]);
    geo.clearGroups();geo.addGroup(0,24,0);geo.addGroup(24,12,1);
    return geo;
  }
  // Oclusión de contacto de gran escala en las fachadas: una sombra sutil contra
  // la acera, compartida en un solo material para edificios de primera línea.
  const shadowCanvas=document.createElement('canvas');shadowCanvas.width=64;shadowCanvas.height=64;
  const shx=shadowCanvas.getContext('2d'),shg=shx.createRadialGradient(32,32,1,32,32,31);
  shg.addColorStop(0,'rgba(0,0,0,.43)');shg.addColorStop(.6,'rgba(0,0,0,.18)');
  shg.addColorStop(1,'rgba(0,0,0,0)');shx.fillStyle=shg;shx.fillRect(0,0,64,64);
  const buildingShadowMat=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(shadowCanvas),
    transparent:true,opacity:.58,depthWrite:false,polygonOffset:true,
    polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  let buildingCount=0;
  const occluders=[];
  const buildingSlots=[];
  const reflectionBoxes=[],reflectionFacades=new Map();
  // Only the opaque, axis-aligned main building volumes; exclude decorative
  // geometry, glass railings and trees. Shrink bounds to guard against edges.
  function registerReflection(x,z,w,h,d,facade,bottom=groundY){
    const b=[x-w/2,bottom,z-d/2,x+w/2,bottom+h,z+d/2];reflectionBoxes.push(b);reflectionFacades.set(b,facade);
  }
  function registerBlocker(x,z,w,h,d,facade){const m=.35;
    if(w>2*m&&d>2*m&&h>2*m)occluders.push([x-w/2+m,groundY+m,z-d/2+m,x+w/2-m,groundY+h-m,z+d/2-m]);
    if(facade)registerReflection(x,z,w,h,d,facade);
  }
  const authenticWindows=[]; // Emisivos pegados a fachadas, nunca flotando en el aire.
  // LOWER MANHATTAN across East River: approx. 120 full 3D buildings with original
  // façade textures. La distribución es una interpretación, NO parcelario GIS exacto.
  const lots=[];
  for(let x=-310;x<=310;x+=34)for(let z=-231;z>=-436;z-=34){
    if(x>99&&z>-295)continue; // aproximación de acceso del Brooklyn Bridge
    if(random()>.88)continue;
    lots.push({x,z});
  }
  // Al pie de los edificios de primera línea, comercios y portales con
  // vidrio nocturno, marquesinas y letreros originales sin marcas reales.
  const shopGlass=new THREE.MeshPhysicalMaterial({color:0x223a42,metalness:.27,
    roughness:.16,clearcoat:.65,clearcoatRoughness:.12});
  const shopLight=new THREE.MeshBasicMaterial({color:0xe4b675,toneMapped:false});
  const shopFrame=new THREE.MeshStandardMaterial({color:0x292f35,metalness:.37,roughness:.46});
  let shopCount=0;
  for(const {x,z} of lots){
    const lotGroup=new THREE.Group();lotGroup.name="Edificio de respaldo";world.add(lotGroup);defaultParent=lotGroup;
    const w=rand(18,27),d=rand(19,27),dist=Math.hypot(x,z);
    let h=rand(34,77)*(z<-335?1.50:1.05);
    if(random()>.88)h+=rand(44,95);
    const facade=fronts[Math.floor(random()*fronts.length)];
    const b=add(facadeBox(w,h,d),[facade,buildingRoof],
      x+rand(-1.5,1.5),groundY+h/2,z+rand(-1.3,1.3));
    buildingCount++;registerBlocker(b.position.x,b.position.z,w,h,d,facade);
    buildingSlots.push({group:lotGroup,x:b.position.x,z:b.position.z,w,h,d,type:buildingCount%3===0||h>90?"office":"historic"});
    if(z>-305){
      const shade=add(new THREE.PlaneGeometry(w+7,d+7),buildingShadowMat,
        b.position.x,groundY+.123,b.position.z);
      shade.rotation.x=-Math.PI/2;
    }
    if(z>-271 && buildingCount%3===1){
      const bz=b.position.z+d*.5+.14;
      const frontage=Math.min(w*.66,11.2);
      // Se leen desde la ribera: vidrio oscuro, luz interior, puerta y voladizo.
      add(new THREE.BoxGeometry(frontage,3.48,.14),shopFrame,b.position.x,groundY+2.04,bz);
      for(let c=0;c<4;c++){
        const xx=b.position.x+frontage*(c-1.5)/4;
        add(new THREE.BoxGeometry(frontage*.205,2.52,.05),shopGlass,xx,groundY+2.13,bz+.092);
        if((buildingCount+c)%4!==0){
          add(new THREE.PlaneGeometry(frontage*.12,1.5),shopLight,
            xx,groundY+2.05,bz+.135);
        }
      }
      add(new THREE.BoxGeometry(frontage+.35,.16,1.15),bronze,b.position.x,groundY+3.87,bz+.38);
      add(new THREE.BoxGeometry(frontage,.40,.035),shopFrame,b.position.x,groundY+4.18,bz+.16);
      shopCount++;
    }
    // Luces individuales coherentes con las plantas y las ventanas de este inmueble.
    // Texturas de fachada continúan siendo la base: estos puntos se reservan para
    // una pequeña fracción de las ventanas cercanas, visibles desde el estudio.
    if(z>-353){
      const frontage=Math.min(w-2.6,26);
      for(let floorY=5.7;floorY<h-2.0;floorY+=4.8){
        for(let wx=-frontage/2+1.1;wx<frontage/2;wx+=3.25){
          if(random()>.21)continue;
          authenticWindows.push({x:b.position.x+wx,y:groundY+floorY,
            z:b.position.z+d*.5+.072,group:lotGroup,kind:random()>.79?1:0});
        }
      }
    }
    if(buildingCount%3===0){
      add(new THREE.BoxGeometry(w+.22,.3,d+.22),stone,b.position.x,groundY+h+.16,b.position.z);
      for(let k=0;k<2;k++){
        const ww=rand(1.3,3.4),hh=rand(.8,1.7),dd=rand(1.3,3.1);
        add(new THREE.BoxGeometry(ww,hh,dd),steel,b.position.x+rand(-w*.27,w*.27),
          groundY+h+hh/2,b.position.z+rand(-d*.25,d*.25));
      }
    }
    // Perfiles arquitectónicos diferenciados; solo edificios que pueden
    // distinguirse desde la terraza, para no penalizar las Quest.
    if(z > -310 && buildingCount%5===0){
      const corniceMat=buildingCount%2?bronze:stone;
      for(const rise of [h*.26,h*.53,h*.80])
        add(new THREE.BoxGeometry(w+.32,.12,d+.32),corniceMat,b.position.x,groundY+rise,b.position.z);
    }
    if(z > -315 && buildingCount%9===2){
      // Torrecillas de escalera, depósitos y estructuras de azotea.
      const tank=add(new THREE.CylinderGeometry(2.2,2.2,3.6,10),charcoal,
        b.position.x+w*.18,groundY+h+3.2,b.position.z+d*.13);
      add(new THREE.CylinderGeometry(2.5,2.5,.18,12),bronze,tank.position.x,tank.position.y+1.92,tank.position.z);
      for(const sx of [-1,1])for(const sz of [-1,1])
        add(new THREE.CylinderGeometry(.10,.10,2.8,6),steel,
          tank.position.x+sx*1.35,groundY+h+1.4,tank.position.z+sz*1.35);
    }
    // Remates reconocibles desde una azotea: parapetos, módulos de climatización,
    // depósitos, cornisas y azoteas de edificios históricos. Solo en cercanos.
    if(z>-320){
      const yRoof=groundY+h+.1;
      if(buildingCount%7===0){
        add(new THREE.BoxGeometry(w+.6,.44,d+.6),stone,b.position.x,yRoof,b.position.z);
        for(const side of [-1,1])
          add(new THREE.BoxGeometry(w+.15,.65,.22),stone,b.position.x,yRoof+.55,b.position.z+side*(d*.5),lotGroup);
      }
      if(buildingCount%9===0){
        const tank=new THREE.Group();tank.position.set(b.position.x-w*.18,yRoof,b.position.z);lotGroup.add(tank);
        for(const xx of [-1.05,1.05])for(const zz of [-1.05,1.05])
          add(new THREE.CylinderGeometry(.06,.07,2.5,8),steel,xx,1.3,zz,tank);
        add(new THREE.CylinderGeometry(1.24,1.3,1.7,12),new THREE.MeshStandardMaterial({color:0x51463f,roughness:.96}),0,3.06,0,tank);
        add(new THREE.ConeGeometry(1.28,.65,12),charcoal,0,4.22,0,tank);
      }
      if(buildingCount%11===0){
        const sx=b.position.x-w*.18,sz=b.position.z+d*.17;
        add(new THREE.BoxGeometry(2.2,1.15,3.1),charcoal,sx,yRoof+.67,sz);
        for(let k=0;k<5;k++)add(new THREE.BoxGeometry(.035,.65,.035),steel,sx-1.1+k*.5,yRoof+.85,sz+1.57);
      }
    }
    // Escaleras de incendios solo sobre fachadas cercanas identificables.
    if(z>-300&&buildingCount%11===2){
      const bz=b.position.z-d/2-.28;
      for(let lev=0;lev<Math.min(6,Math.floor(h/4.4));lev++){
        const yy=groundY+3.5+lev*4.4;
        add(new THREE.BoxGeometry(2.5,.09,.77),steel,b.position.x+w*.25,yy,bz);
        for(const dd of [-1.06,1.06])add(new THREE.BoxGeometry(.035,.7,.05),steel,
          b.position.x+w*.25+dd,yy+.35,bz-.34);
      }
    }
  }
  defaultParent=world;
  // Una franja de edificios de Brooklyn a los laterales y DETRÁS; no tapan el río.
  for(const x of [-190,-160,-131,142,171,201])for(const z of [17,55]){
    const w=rand(17,25),d=rand(17,23),h=rand(24,52);
    const facade=fronts[Math.floor(random()*fronts.length)];
    const lotGroup=new THREE.Group();lotGroup.name="Edificio lateral de respaldo";world.add(lotGroup);
    add(facadeBox(w,h,d),[facade,buildingRoof],x,groundY+h/2,z,lotGroup);
    buildingCount++;registerBlocker(x,z,w,h,d,facade);
    buildingSlots.push({group:lotGroup,x,z,w,h,d,type:buildingCount%3===0?"office":"historic"});
  }
  // One World Trade Center y rascacielos de Lower Manhattan al oeste (izquierda).
  function tradeCenter(x,z){
    const glass=fronts[2],gh=220;
    const g=new THREE.Group();g.position.set(x,groundY,z);world.add(g);
    for(const [w,h,bottom] of [[25,gh*.59,0],[21,gh*.23,gh*.59],[13,gh*.18,gh*.82]]){
      add(facadeBox(w,h,w),[glass,buildingRoof],0,bottom+h/2,0,g);
      registerReflection(x,z,w,h,w,glass,groundY+bottom);
    }
    const crown=new THREE.MeshStandardMaterial({color:0x8ba8bd,metalness:.75,roughness:.27});
    add(new THREE.CylinderGeometry(1.0,1.5,11,12),crown,0,gh+5.5,0,g);
    add(new THREE.CylinderGeometry(.22,.45,33,9),crown,0,gh+27,0,g);
    add(new THREE.SphereGeometry(.6,10,8),warm,0,gh+45,0,g);
  }
  tradeCenter(-125,-380);
  // Un contrapunto de torre de caliza en Lower Manhattan.
  const woolworth=new THREE.Group();woolworth.position.set(-35,groundY,-300);world.add(woolworth);
  for(const [w,h,bottom] of [[18,75,0],[13,39,75],[8,26,114]]){
    add(facadeBox(w,h,w),[fronts[1],buildingRoof],0,bottom+h/2,0,woolworth);
    registerReflection(-35,-300,w,h,w,fronts[1],groundY+bottom);
  }
  add(new THREE.ConeGeometry(5.3,13,8),stone,0,156,0,woolworth);

  // Luz de ventanas ALINEADA a las fachadas, con orientación hacia el río.
  const windowAmber=new THREE.MeshBasicMaterial({color:0xe1a96c,transparent:true,
    opacity:.46,depthWrite:false,side:THREE.DoubleSide,toneMapped:false});
  const windowCool=new THREE.MeshBasicMaterial({color:0xa7cee0,transparent:true,
    opacity:.37,depthWrite:false,side:THREE.DoubleSide,toneMapped:false});
  const litWindows=[];
  const windowsByLot=new Map();
  for(const w of authenticWindows){if(!windowsByLot.has(w.group))windowsByLot.set(w.group,[]);windowsByLot.get(w.group).push(w);}
  const wi=new THREE.Object3D();
  const recessMat=new THREE.MeshStandardMaterial({color:0x161a20,roughness:.38,metalness:.15});
  const sillMat=new THREE.MeshStandardMaterial({color:0x8b877b,roughness:.75});
  for(const [group,items] of windowsByLot){
    const wr=new THREE.InstancedMesh(new THREE.BoxGeometry(1.36,1.64,.038),recessMat,items.length);
    const ws=new THREE.InstancedMesh(new THREE.BoxGeometry(1.50,.065,.17),sillMat,items.length);
    items.forEach((w,i)=>{wi.position.set(w.x,w.y,w.z-.034);wi.updateMatrix();wr.setMatrixAt(i,wi.matrix);wi.position.set(w.x,w.y-.78,w.z+.032);wi.updateMatrix();ws.setMatrixAt(i,wi.matrix);});
    for(const m of [wr,ws]){m.instanceMatrix.needsUpdate=true;m.frustumCulled=true;m.computeBoundingSphere();group.add(m);}
    for(let kind=0;kind<2;kind++){
      const v=items.filter(w=>w.kind===kind);if(!v.length)continue;
      const lights=new THREE.InstancedMesh(new THREE.PlaneGeometry(1.12,1.38),kind?windowCool:windowAmber,v.length);
      v.forEach((w,i)=>{wi.position.set(w.x,w.y,w.z);wi.updateMatrix();lights.setMatrixAt(i,wi.matrix);});
      lights.instanceMatrix.needsUpdate=true;lights.frustumCulled=true;lights.computeBoundingSphere();group.add(lights);litWindows.push(lights);
    }
  }
  const shoreReflection={};
  refreshShoreAtlas=()=>{
    Object.assign(shoreReflection,buildShoreAtlas(shoreCanvas,reflectionBoxes,authenticWindows,streetPositions,groundY+.075,reflectionFacades));
    shoreAtlas.needsUpdate=true;
  };
  refreshShoreAtlas();
  // Cielo de ciudad: la propia ShaderMaterial del escenario sirve como fondo.

  // 3D REAL: automóviles con carrocería y faros instanciados.
  // Tráfico concentrado en los corredores que se ven desde los asientos.
  const vehicleCount=28; // solo rutas visibles: puente, ribera, calles lejanas y Furman.
  // Carrocería original: superficie continua de sección variable, no extrusión de una caja.
  function roundedCarBody(){
    // z, semiancho, altura de línea de cintura, altura de capó; coordenadas en metros.
    const stations=[[-2.13,.64,.12,.16],[-2.04,.79,.20,.23],[-1.79,.86,.27,.30],[-1.65,.87,.29,.32],[-1.48,.88,.30,.34],[-1.32,.88,.30,.34],[-1.16,.88,.30,.34],[-.99,.88,.31,.34],[-.85,.88,.31,.34],[-.10,.87,.31,.35],[.72,.86,.30,.34],[.99,.87,.30,.34],[1.16,.87,.30,.34],[1.32,.87,.29,.34],[1.48,.86,.28,.33],[1.65,.85,.27,.32],[1.83,.83,.25,.30],[2.06,.74,.19,.23],[2.13,.61,.12,.16]];
    const pos=[],idx=[],uv=[];const N=12;
    for(let k=0;k<stations.length;k++){
      const [z,w,b,t]=stations[k];
      const wheelDistance=Math.abs(Math.abs(z)-1.32);
      const arch=wheelDistance<.36?Math.sqrt(.36*.36-wheelDistance*wheelDistance):0;
      const sill=Math.max(-.26,-.22+arch);
      const sideBottom=Math.max(-.08,sill+.02);
      const ring=[[-w*.65,-.33],[-w*.91,sill],[-w,sideBottom],[-w*.98,b*.70],[-w*.82,b],[-w*.45,t],[0,t+.018],[w*.45,t],[w*.82,b],[w*.98,b*.70],[w,sideBottom],[w*.91,sill],[w*.65,-.33]];
      for(let j=0;j<=N;j++){pos.push(ring[j][0],ring[j][1],z);uv.push(j/N,k/(stations.length-1));}
    }
    for(let k=0;k<stations.length-1;k++)for(let j=0;j<N;j++){const a=k*(N+1)+j,b=a+N+1;idx.push(a,b,a+1,b,b+1,a+1);}
    // Cerrar extremo y bajos; superficies normales continuas en los laterales.
    for(let k=0;k<stations.length-1;k++){const a=k*(N+1),b=a+N+1;idx.push(a,a+N,b,b,a+N,b+N);}
    const cap=(k,front)=>{const a=k*(N+1);for(let j=1;j<N;j++){if(front)idx.push(a,a+j,a+j+1);else idx.push(a,a+j+1,a+j);}};
    cap(0,true);cap(stations.length-1,false);
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
  }
  // Smooth cabin profile with integrated glazing and a separate painted roof.
  // Profiles run from windscreen base through roof to rear window base.
  function carCabin(roofOnly=false){
    const stations=[[-1.21,.72,-.23,-.19],[-1.06,.71,-.22,-.02],[-.91,.69,-.20,.20],[-.73,.65,-.18,.34],[-.49,.63,-.17,.39],[-.12,.63,-.17,.40],[.23,.63,-.17,.39],[.52,.65,-.18,.34],[.73,.68,-.20,.23],[.94,.70,-.22,.02],[1.08,.71,-.23,-.19]];
    const pos=[],uv=[],idx=[],N=8;
    for(let k=0;k<stations.length;k++){
      const [z,w,base,top]=stations[k],h=top-base;
      for(let j=0;j<=N;j++){
        const x=(j/N*2-1),f=Math.abs(x);
        const y=base+h*Math.pow(Math.max(0,1-Math.pow(f,5)),.60);
        pos.push(w*x,y+(roofOnly?.012:0),z);uv.push(j/N,k/(stations.length-1));
      }
    }
    for(let k=0;k<stations.length-1;k++)for(let j=0;j<N;j++){
      if(roofOnly&&(k<3||k>6||j<1||j>6))continue;
      const a=k*(N+1)+j,b=a+N+1;idx.push(a,b,a+1,b,b+1,a+1);
    }
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();return geo;
  }
  const body=new THREE.InstancedMesh(roundedCarBody(),new THREE.MeshPhysicalMaterial({
    color:0xffffff,roughness:.27,metalness:.32,clearcoat:.64,clearcoatRoughness:.13}),vehicleCount);
  const cabin=new THREE.InstancedMesh(carCabin(),new THREE.MeshPhysicalMaterial({color:0x182637,roughness:.16,metalness:.20,clearcoat:.7,clearcoatRoughness:.1,side:THREE.DoubleSide}),vehicleCount);
  const paintRoof=new THREE.InstancedMesh(carCabin(true),body.material,vehicleCount);
  paintRoof.frustumCulled=false;paintRoof.instanceMatrix.setUsage(THREE.DynamicDrawUsage);world.add(paintRoof);
  const headlights=new THREE.InstancedMesh(new THREE.BoxGeometry(.18,.18,.13),white,vehicleCount*2);
  const taillights=new THREE.InstancedMesh(new THREE.BoxGeometry(.18,.15,.13),red,vehicleCount*2);
  // Letreros luminosos de taxis y espejos laterales pequeños pero tridimensionales.
  const taxiSigns=new THREE.InstancedMesh(new THREE.BoxGeometry(.63,.21,.22),warm,vehicleCount);
  const mirrors=new THREE.InstancedMesh(new THREE.BoxGeometry(.18,.11,.22),
    new THREE.MeshStandardMaterial({color:0x1c2531,metalness:.2,roughness:.42}),vehicleCount*2);
  for(const m of [body,cabin,headlights,taillights,taxiSigns,mirrors]){
    m.frustumCulled=false;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);world.add(m);
  }
  const vehicleColors=[0x343b44,0xd7a527,0xa89a81,0x667887,0x22252e,0xe3af2f,0xb7b7b5];
  // El y de las rutas es la altura de la superficie, no la altura del chasis.
  const vehicleRoutes=[
    {from:[-175,-216],to:[165,-216],y:groundY+.1}, // ribera de Manhattan
    {from:[-165,-252],to:[165,-252],y:groundY+.1},
    {from:[-130,-288],to:[130,-288],y:groundY+.1},
    {from:[58,-61],to:[183,-216],y:deckY+.76},       // puente diagonal
    {from:[-140,41],to:[140,41],y:groundY+.1},        // Furman Street
  ];
  const vehicles=Array.from({length:vehicleCount},(_,i)=>{
    const paint=new THREE.Color(i%7===0||i%7===5?0xe0ad28:vehicleColors[i%vehicleColors.length]);body.setColorAt(i,paint);paintRoof.setColorAt(i,paint);
    const route=vehicleRoutes[i%vehicleRoutes.length];
    const reverse=i%3===0;
    return {a:route.from,b:route.to,y:route.y,offset:(reverse?-1:1)*(i%vehicleRoutes.length===3?3.65:1.50),
      phase:random(),speed:rand(5.6,10.2),reverse,routeIndex:i%vehicleRoutes.length};
  });
  // Equal speeds and evenly separated phases in each same-direction lane.
  // This prevents overtaking through another vehicle on a straight segment.
  const trafficLanes=new Map();
  for(const v of vehicles){const key=v.routeIndex+':'+v.reverse;
    if(!trafficLanes.has(key))trafficLanes.set(key,[]);trafficLanes.get(key).push(v);}
  for(const lane of trafficLanes.values()){const phase=lane[0].phase,speed=lane[0].speed;
    lane.forEach((v,i)=>{v.phase=wrap(phase+i/lane.length,1);v.speed=speed;});}
  body.instanceColor.needsUpdate=true;paintRoof.instanceColor.needsUpdate=true;

  // Ruedas verdaderas 3D, instanciadas: cuatro por coche con solo una llamada extra.
  const wheelGeo=new THREE.CylinderGeometry(.30,.30,.17,14);wheelGeo.rotateZ(Math.PI/2);
  const tires=new THREE.InstancedMesh(wheelGeo,new THREE.MeshStandardMaterial({color:0x101318,roughness:.93}),vehicleCount*4);
  tires.frustumCulled=false;tires.instanceMatrix.setUsage(THREE.DynamicDrawUsage);world.add(tires);
  // Parabrisas inclinados, marcos de puertas, parachoques y llantas.
  const automotiveGlass=new THREE.MeshPhysicalMaterial({color:0x243b52,metalness:.23,roughness:.14,
    clearcoat:.85,clearcoatRoughness:.09,transparent:true,opacity:.88,side:THREE.DoubleSide});
  const windshields=new THREE.InstancedMesh(new THREE.PlaneGeometry(1.26,.48),automotiveGlass,vehicleCount*2);
  const bumperMat=new THREE.MeshStandardMaterial({color:0x7b7f84,metalness:.72,roughness:.26});
  const bumpers=new THREE.InstancedMesh(new THREE.BoxGeometry(1.48,.10,.13),bumperMat,vehicleCount*2);
  const wheelRimGeo=new THREE.CylinderGeometry(.15,.15,.18,12);wheelRimGeo.rotateZ(Math.PI/2);
  const wheelRims=new THREE.InstancedMesh(wheelRimGeo,bumperMat,vehicleCount*4);
  for(const inst of [windshields,bumpers,wheelRims]){
    inst.frustumCulled=false;inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);world.add(inst);
  }
  // Detalles físicos de vehículos: parrilla frontal, matrículas y tiradores.
  const grille=new THREE.InstancedMesh(new THREE.BoxGeometry(.94,.19,.032),
    new THREE.MeshStandardMaterial({color:0x111920,roughness:.42,metalness:.26}),vehicleCount);
  const plates=new THREE.InstancedMesh(new THREE.BoxGeometry(.39,.11,.034),
    new THREE.MeshStandardMaterial({color:0xe6e4d4,roughness:.66}),vehicleCount*2);
  const doorHandles=new THREE.InstancedMesh(new THREE.BoxGeometry(.14,.034,.095),
    new THREE.MeshStandardMaterial({color:0x656c72,metalness:.65,roughness:.29}),vehicleCount*4);
  for(const m of [grille,plates,doorHandles]){m.frustumCulled=false;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);world.add(m);}
  // Perfil lateral: cristales independientes en las cuatro puertas, luneta
  // trasera y pilares B, evitando que el coche sea solo una caja sin superficies.
  const sideWindows=new THREE.InstancedMesh(new THREE.PlaneGeometry(.78,.43),automotiveGlass,vehicleCount*4);
  const roofPillars=new THREE.InstancedMesh(new THREE.BoxGeometry(.05,.49,.055),
    new THREE.MeshStandardMaterial({color:0x333b42,metalness:.31,roughness:.32}),vehicleCount*4);
  const sideMarkers=new THREE.InstancedMesh(new THREE.BoxGeometry(.075,.095,.03),
    new THREE.MeshBasicMaterial({color:0xffa660,toneMapped:false}),vehicleCount*2);
  const roofRails=new THREE.InstancedMesh(new THREE.BoxGeometry(.035,.085,1.63),bumperMat,vehicleCount*2);
  for(const inst of [sideWindows,roofPillars,sideMarkers,roofRails]){
    inst.frustumCulled=false;inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);world.add(inst);
  }
  const glowCanvas=document.createElement('canvas');glowCanvas.width=glowCanvas.height=128;
  const gc=glowCanvas.getContext('2d'),rad=gc.createRadialGradient(64,64,3,64,64,63);
  rad.addColorStop(0,'rgba(255,191,104,.36)');rad.addColorStop(.4,'rgba(255,163,94,.15)');rad.addColorStop(1,'rgba(255,150,90,0)');
  gc.fillStyle=rad;gc.fillRect(0,0,128,128);
  const glowTex=new THREE.CanvasTexture(glowCanvas);glowTex.colorSpace=THREE.SRGBColorSpace;
  const glowGeo=new THREE.PlaneGeometry(2.6,5.3);glowGeo.rotateX(-Math.PI/2);
  const roadGlow=new THREE.InstancedMesh(glowGeo,new THREE.MeshBasicMaterial({map:glowTex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}),vehicleCount);
  roadGlow.material.opacity=.25;
  roadGlow.frustumCulled=false;roadGlow.instanceMatrix.setUsage(THREE.DynamicDrawUsage);world.add(roadGlow);
  const frontBeam=new THREE.InstancedMesh(new THREE.PlaneGeometry(1.8,4.7),
    new THREE.MeshBasicMaterial({map:glowTex,color:0xc4d8f2,transparent:true,
      opacity:.44,depthWrite:false,blending:THREE.AdditiveBlending}),vehicleCount);
  frontBeam.geometry.rotateX(-Math.PI/2);
  const brakeBeam=new THREE.InstancedMesh(new THREE.PlaneGeometry(1.4,1.65),
    new THREE.MeshBasicMaterial({map:glowTex,color:0xf05839,transparent:true,
      opacity:.26,depthWrite:false,blending:THREE.AdditiveBlending}),vehicleCount);
  brakeBeam.geometry.rotateX(-Math.PI/2);
  for(const m of [frontBeam,brakeBeam]){
    m.frustumCulled=false;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);world.add(m);
  }
  const place=new THREE.Object3D();
  function placeInstance(inst,i,x,y,z,ang,sx=1,sy=1,sz=1,spin=0){
    place.position.set(x,y,z);
    place.rotation.set(spin,ang,0,'YXZ');
    place.scale.set(sx,sy,sz);place.updateMatrix();setDynamicMatrix(inst,i,place.matrix);
  }
  // Siluetas humanas caminando en aceras lejanas. Tamaño real, sin sprites.
  const pedestrianCount=32; // peatones a escala en paseos de Brooklyn y Manhattan, reparto sin aglomeraciones.
  // Torso entallado: hombros, pecho, cintura y faldón de abrigo; mantiene
  // geometría instanciada (un único draw call para todos los transeúntes).
  const coatOutline=[
    [0,-.48],[.14,-.47],[.22,-.37],[.20,-.16],[.215,.05],
    [.245,.26],[.17,.43],[.11,.47],[0,.48]
  ].map(v=>new THREE.Vector2(v[0],v[1]));
  const cloth=textured('ropa-tejido-41.webp',1,1);
  const coatGeo=new THREE.LatheGeometry(coatOutline,24);coatGeo.scale(1,1,.73);
  const coats=new THREE.InstancedMesh(coatGeo,
    new THREE.MeshStandardMaterial({map:cloth,color:0xa5aab6,roughness:.92,metalness:.01}),pedestrianCount);
  const heads=new THREE.InstancedMesh(new THREE.SphereGeometry(.135,20,14).scale(.84,1.19,.90),new THREE.MeshStandardMaterial({color:0xc59979,roughness:.88}),pedestrianCount);
  coats.frustumCulled=heads.frustumCulled=false;
  coats.instanceMatrix.setUsage(THREE.DynamicDrawUsage);heads.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  world.add(coats,heads);
  const legs=new THREE.InstancedMesh(new THREE.CylinderGeometry(.078,.105,.40,12),new THREE.MeshStandardMaterial({color:0xffffff,roughness:.98}),pedestrianCount*2);
  legs.frustumCulled=false;legs.instanceMatrix.setUsage(THREE.DynamicDrawUsage);world.add(legs);
  const arms=new THREE.InstancedMesh(new THREE.CylinderGeometry(.070,.081,.32,12),new THREE.MeshStandardMaterial({color:0xffffff,roughness:.94}),pedestrianCount*2);
  arms.frustumCulled=false;arms.instanceMatrix.setUsage(THREE.DynamicDrawUsage);world.add(arms);
  const calves=new THREE.InstancedMesh(new THREE.CylinderGeometry(.057,.078,.39,12),legs.material,pedestrianCount*2);
  const forearms=new THREE.InstancedMesh(new THREE.CylinderGeometry(.055,.068,.30,12),arms.material,pedestrianCount*2);
  for(const m of [calves,forearms]){m.frustumCulled=false;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);world.add(m);}
  const hair=new THREE.InstancedMesh(new THREE.SphereGeometry(.14,16,12).scale(.90,.80,.94),
    new THREE.MeshStandardMaterial({color:0x29232a,roughness:1}),pedestrianCount);
  const shoes=new THREE.InstancedMesh(new THREE.BoxGeometry(.19,.16,.32),
    new THREE.MeshStandardMaterial({color:0x171920,roughness:.95}),pedestrianCount*2);
  for(const m of [hair,shoes]){m.frustumCulled=false;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);world.add(m);}
  const backpacks=new THREE.InstancedMesh(new THREE.BoxGeometry(.32,.48,.15),
    new THREE.MeshStandardMaterial({color:0x343b43,roughness:.92}),pedestrianCount);
  const hoods=new THREE.InstancedMesh(new THREE.SphereGeometry(.20,9,7),
    new THREE.MeshStandardMaterial({color:0x434c58,roughness:1}),pedestrianCount);
  for(const m of [backpacks,hoods]){m.frustumCulled=false;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);world.add(m);}
  const hands=new THREE.InstancedMesh(new THREE.SphereGeometry(.068,8,6),
    new THREE.MeshStandardMaterial({color:0xffffff,roughness:1}),pedestrianCount*2);
  hands.frustumCulled=false;hands.instanceMatrix.setUsage(THREE.DynamicDrawUsage);world.add(hands);
  const pedColors=[0x242d3d,0x655449,0x9a8c7d,0x46505a,0x384b4c,0x6e6370];
  const walkways=[
    {from:[-120,-56],to:[120,-56]},
    {from:[-130,-34],to:[120,-34]},
    {from:[-135,-205],to:[100,-205]},
  ];
  const skinTones=[0xe6b79b,0xc78d67,0x9a694e,0xd4a078,0x684537,0xe3c1a0];
  const hairTones=[0x231c1d,0x5c4430,0x141922,0x8f6650,0x433032];
  const bags=[0x1b2b3b,0x46372c,0x7b6350,0x24282c];
  const pedestrians=Array.from({length:pedestrianCount},(_,i)=>{
    coats.setColorAt(i,new THREE.Color(pedColors[i%pedColors.length]));
    heads.setColorAt(i,new THREE.Color(skinTones[i%skinTones.length]));
    hair.setColorAt(i,new THREE.Color(hairTones[i%hairTones.length]));
    backpacks.setColorAt(i,new THREE.Color(bags[i%bags.length]));
    for(let side=0;side<2;side++){
      const trousers=new THREE.Color([0x252a33,0x303d50,0x50483e,0x68645d][i%4]);
      const sleeve=new THREE.Color(pedColors[i%pedColors.length]);
      legs.setColorAt(2*i+side,trousers);calves.setColorAt(2*i+side,trousers);
      arms.setColorAt(2*i+side,sleeve);forearms.setColorAt(2*i+side,sleeve);
      hands.setColorAt(2*i+side,new THREE.Color(skinTones[i%skinTones.length]));
    }
    const way=walkways[i%walkways.length];
    return {a:way.from,b:way.to,phase:random(),speed:rand(.72,1.40),
      height:rand(.90,1.11),reverse:i%3===0};
  });
  coats.instanceColor.needsUpdate=true;
  for(const m of [coats,heads,hair,backpacks,legs,calves,arms,forearms,hands])m.instanceColor.needsUpdate=true;
  const stats={buildings:buildingCount,vehicles:vehicleCount,pedestrians:pedestrianCount,roofLounge:true,customCarGlazing:true,detailedFerrys:true,bridgeStayCount:infrastructure.stayCount,bridgeSuspenderCount:infrastructure.suspenderCount,ferryLength:infrastructure.ferryLength,river:true,bridge:true,water:'oleaje y reflejos de ribera + microondas + estelas de ferris',facades:fronts.length,boats:2,
    place:'Brooklyn Bridge Park · Pier 1', bridgeSide:'right',waterReflections:'reflexión planar experimental por ojo, atlas de respaldo, estelas',shoreReflection,clouds:'capa nocturna original 2K',parkTrees:treeCount,shops:shopCount,
    accuracy:'interpretación geográfica artística',windows:authenticWindows.length,streetlights:streetPositions.length, facadePassesPerBuilding:2, pierPbr:2, animatedWheels:true,plantedGait:true,lodHysteresis:true,curvedCabin:true,actorContactShadows:true,roofIrradiance:true,buildingNightVariants:0};
  // El índice lógico pertenece al actor; la GPU recibe solo instancias que pueden
  // contribuir a alguna de las cámaras activas. Colores conservados al compactar.
  const carShadowGeo=new THREE.PlaneGeometry(2.5,5.1);carShadowGeo.rotateX(-Math.PI/2);
  const footShadowGeo=new THREE.PlaneGeometry(.95,.78);footShadowGeo.rotateX(-Math.PI/2);
  const carShadow=new THREE.InstancedMesh(carShadowGeo,contactMat,vehicleCount);
  const footShadow=new THREE.InstancedMesh(footShadowGeo,contactMat,pedestrianCount);
  for(const m of [carShadow,footShadow]){m.frustumCulled=false;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);world.add(m);}
  const carParts=[body,cabin,paintRoof,carShadow,headlights,taillights,tires,roadGlow,frontBeam,brakeBeam,taxiSigns,mirrors,windshields,bumpers,wheelRims,grille,plates,doorHandles,sideWindows,roofPillars,sideMarkers,roofRails];
  const pedestrianParts=[footShadow,coats,heads,legs,arms,calves,forearms,hair,shoes,backpacks,hoods,hands];
  const dynamicMeshes=new Set([...carParts,...pedestrianParts]);
  const packed=new Map([...dynamicMeshes].map(m=>[m,{n:0,capacity:m.count,colors:m.instanceColor?.array?.slice()||null}]));
  const farCarDetail=new Set([mirrors,windshields,bumpers,wheelRims,grille,plates,doorHandles,sideWindows,roofPillars,sideMarkers,roofRails]);
  const mediumCarDetail=new Set([doorHandles,plates,sideMarkers,roofRails]);
  const farPedDetail=new Set([hands,backpacks,hoods,hair,footShadow]);
  const lastCarLOD=new Int8Array(vehicleCount).fill(-1),lastPedLOD=new Int8Array(pedestrianCount).fill(-1);
  let detailLevel=0;
  // Actual textured building meshes, instanced per 64-metre sector. The
  // corresponding complete fallback group (including its old windows) is hidden.
  stats.glbBuildings=0;
  function reduceBuildingGeometry(source){
    const pos=source.getAttribute('position'),uv=source.getAttribute('uv'),normal=source.getAttribute('normal'),idx=source.getIndex();
    if(!pos||!uv||!normal||!idx)return source;
    const table=new Map(),remap=new Uint32Array(pos.count),P=[],U=[],N=[],I=[];
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),u=uv.getX(i),v=uv.getY(i),nx=normal.getX(i),ny=normal.getY(i),nz=normal.getZ(i);
      const key=[Math.round(x/.075),Math.round(y/.075),Math.round(z/.075),Math.floor(u*16),Math.floor(v*16),Math.round(nx),Math.round(ny),Math.round(nz)].join(',');
      let k=table.get(key);if(k===undefined){k=P.length/3;table.set(key,k);P.push(x,y,z);U.push(u,v);N.push(nx,ny,nz);}remap[i]=k;
    }
    const seen=new Set();for(let i=0;i<idx.count;i+=3){const a=remap[idx.getX(i)],b=remap[idx.getX(i+1)],c=remap[idx.getX(i+2)];if(a===b||b===c||a===c)continue;const key=[a,b,c].sort((a,b)=>a-b).join(',');if(seen.has(key))continue;seen.add(key);I.push(a,b,c);}
    if(I.length<12)return source;
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setIndex(I);g.computeBoundingBox();g.computeBoundingSphere();return g;
  }
  function installBuildings(type,source){
    if(type!=='historic'&&type!=='office')return;
    source.updateMatrixWorld(true);let mesh=null;source.traverse(o=>{if(!mesh&&o.isMesh&&!o.isSkinnedMesh)mesh=o;});
    if(!mesh)throw Error('GLB de edificio sin malla');
    const geo=mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);geo.computeBoundingBox();
    const size=geo.boundingBox.getSize(new THREE.Vector3()),center=geo.boundingBox.getCenter(new THREE.Vector3());
    if(![size.x,size.y,size.z].every(n=>Number.isFinite(n)&&n>.001))throw Error('Dimensiones de edificio inválidas');
    geo.translate(-center.x,-geo.boundingBox.min.y,-center.z);geo.computeBoundingSphere();
    const mat=mesh.material,lowGeo=reduceBuildingGeometry(geo);const cells=new Map(),dummy=new THREE.Object3D();
    const variants=[mat];
    if(mat?.emissiveMap&&typeof mat.clone==='function'){
      const modelName=type==='historic'?'historico':'oficina';
      for(let i=0;i<3;i++){
        const next=mat.clone();
        // GLTFLoader images are not flipped; keep the same UV convention.
        const emission=texLoader.load(textureURL('modelos/edificios/'+modelName+'-emision-52-'+i+'.webp'),tex=>{tex.colorSpace=THREE.SRGBColorSpace;tex.flipY=false;tex.needsUpdate=true;next.emissiveMap=tex;next.needsUpdate=true;},undefined,()=>console.warn('Se conserva la emisión original del edificio'));
        variants.push(next);
      }
      stats.buildingNightVariants=(stats.buildingNightVariants||0)+variants.length;
    }
    for(const lot of buildingSlots.filter(a=>a.type===type&&!a.installed)){
      const detail=Math.hypot(lot.x,lot.z)<245?'alto':'medio';const key=detail+':'+Math.floor(lot.x/64)+','+Math.floor(lot.z/64);if(!cells.has(key))cells.set(key,[]);cells.get(key).push(lot);
    }
    for(const [key,lots] of cells){
      const cell=key.split(':')[1].split(',').map(Number);const variant=((cell[0]*37+cell[1]*53)%variants.length+variants.length)%variants.length;
      const batch=new THREE.InstancedMesh(key.startsWith('alto:')?geo:lowGeo,variants[variant],lots.length);batch.name='Edificios GLB '+type+' · '+key;
      lots.forEach((lot,i)=>{dummy.position.set(lot.x,groundY,lot.z);dummy.rotation.set(0,0,0);dummy.scale.set(lot.w/size.x,lot.h/size.y,lot.d/size.z);dummy.updateMatrix();batch.setMatrixAt(i,dummy.matrix);});
      batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();batch.frustumCulled=true;world.add(batch);
      for(const lot of lots){lot.group.visible=false;lot.installed=true;stats.glbBuildings++;}
    }
    // The old solid box can overestimate occlusion of an articulated building.
    // Use only the conservative inner volume for the imported buildings.
    // GPU depth testing remains authoritative for the imported building geometry.
    for(let i=occluders.length-1;i>=0;i--){const b=occluders[i];const l=buildingSlots.find(l=>l.installed&&Math.abs((b[0]+b[3])/2-l.x)<.1&&Math.abs((b[2]+b[5])/2-l.z)<.1);if(l){b[0]=l.x-l.w*.30;b[3]=l.x+l.w*.30;b[2]=l.z-l.d*.30;b[5]=l.z+l.d*.30;b[1]=groundY+.8;b[4]=groundY+l.h*.70;}}
    stats.opaqueBlockers=occluders.length;
  }
  let urbanAssets=null;
  const setUrbanAssets=assets=>{urbanAssets=assets;};
  const scratchColor=new THREE.Color();
  function setDynamicMatrix(mesh,logicalIndex,matrix){
    if(detailLevel>=2&&(farCarDetail.has(mesh)||farPedDetail.has(mesh)))return;
    if(detailLevel>=1&&mediumCarDetail.has(mesh))return;
    const record=packed.get(mesh);if(!record){mesh.setMatrixAt(logicalIndex,matrix);return;}
    const slot=record.n++;mesh.setMatrixAt(slot,matrix);
    if(record.colors){scratchColor.fromArray(record.colors,logicalIndex*3);mesh.setColorAt(slot,scratchColor);}
  }
  function finishPacked(){
    let instances=0;
    for(const [mesh,r] of packed){mesh.count=r.n;mesh.visible=r.n>0;instances+=r.n;
      if(!r.n)continue;
      mesh.instanceMatrix.clearUpdateRanges?.();mesh.instanceMatrix.addUpdateRange?.(0,r.n*16);mesh.instanceMatrix.needsUpdate=true;
      if(r.colors){mesh.instanceColor.clearUpdateRanges?.();mesh.instanceColor.addUpdateRange?.(0,r.n*3);mesh.instanceColor.needsUpdate=true;}}
    stats.visibleDynamicInstances=instances;
  }
  function update(milliseconds,xrHighRate=false,visibility=null){
    // Objetos a 25 Hz producían saltos en el casco. Priorizar cada fotograma XR;
    // en vista de escritorio mantener 30 Hz para no gastar CPU innecesariamente.
    if(!world.visible)return;
    for(const r of packed.values())r.n=0;
    stats.glbCars=0;stats.glbPedestrians=0;
    // No hacer desaparecer objetos si el visor no entrega pose por un fotograma.
    const level=(x,y,z,r,near,far,opaque=false,previous=-1)=>visibility?visibility.level(x,y,z,r,near,far,opaque?occluders:null,previous):0;
    stats.occludedCars=0;stats.occludedPedestrians=0;
    stats.visibleCars=0;stats.visiblePedestrians=0;stats.detailedCars=0;stats.detailedPedestrians=0;
    const sec=milliseconds*.001;
    // Corrientes y reflejos; la geometría del agua permanece fija.
    waterUniforms.uTime.value=sec;
    for(let j=0;j<boats.length;j++){
      const drift=wrap(sec*(j?1.5:-1.65)+j*136+250,430)-215;
      boats[j].position.set(drift,groundY+.18+.055*Math.sin(sec*.94+j),j?-150:-116);
      boats[j].rotation.y=j?0:Math.PI;boats[j].rotation.x=.008*Math.sin(sec*.83+j);boats[j].rotation.z=.006*Math.sin(sec*.71+j);
      boats[j].visible=level(drift,groundY+3.5,j?-150:-116,26,160,350)>=0;
      if(j)waterUniforms.uFerryB.value=drift;
      else waterUniforms.uFerryA.value=drift;
    }
    airplane.position.set(-220+(sec*3.1)%420,75+Math.sin(sec*.1)*1.1,-430);
    airplane.visible=level(airplane.position.x,airplane.position.y,airplane.position.z,15,180,450)>=0;
    airplane.children[0].visible=wrap(sec,1.25)<.18;

    // Determine visibility once per actor, before allocating expensive models.
    // Distance is measured against the active headset/recording cameras.
    const distance=(x,y,z)=>visibility?.distance?.(x,y,z)??Math.hypot(x,y-1.25,z);
    const carActors=[],personActors=[];
    for(let i=0;i<vehicleCount;i++){
      const v=vehicles[i],dx=v.b[0]-v.a[0],dz=v.b[1]-v.a[1],len=Math.hypot(dx,dz);
      let u=wrap(sec*v.speed/len+v.phase,1);if(v.reverse)u=1-u;
      const x=v.a[0]+dx*u-v.offset*dz/len,z=v.a[1]+dz*u+v.offset*dx/len;
      const rot=Math.atan2(v.reverse?dx:-dx,v.reverse?dz:-dz),py=v.y+.49;
      const lod=level(x,py,z,7,110,220,true,lastCarLOD[i]);if(lod>=0)lastCarLOD[i]=lod;
      if(lod<0){if(lod===-2)stats.occludedCars++;continue;}
      stats.visibleCars++;if(lod===0)stats.detailedCars++;
      const variant=i%9,suv=variant===2||variant===6,van=variant===5;
      carActors.push({id:i,v,x,z,rot,py,lod,suv,van,distance:distance(x,py,z),eligible:true});
    }
    for(let i=0;i<pedestrianCount;i++){
      const p=pedestrians[i],dx=p.b[0]-p.a[0],dz=p.b[1]-p.a[1],len=Math.hypot(dx,dz);
      const walk=walkingRoute(sec,p.speed,len,p.phase,p.reverse),u=walk.u;
      const x=p.a[0]+dx*u,z=p.a[1]+dz*u+(i%2?.9:-.9);
      const lod=level(x,groundY+1,z,2.0,75,150,true,lastPedLOD[i]);if(lod>=0)lastPedLOD[i]=lod;
      if(lod<0){if(lod===-2)stats.occludedPedestrians++;continue;}
      stats.visiblePedestrians++;if(lod===0)stats.detailedPedestrians++;
      personActors.push({id:i,p,dx,dz,walk,x,z,lod,distance:distance(x,groundY+1,z),eligible:true});
    }
    urbanAssets?.begin({car:carActors,person:personActors});
    for(const actor of carActors){
      const {id:i,v,x,z,rot,py,lod,suv,van}=actor;detailLevel=lod;
      // Preserve shadow and lights when replacing a complete actor.
      if(urbanAssets?.show('car',i,detailLevel,x,v.y,z,rot,sec,v.speed)){
        stats.glbCars++;
        placeInstance(carShadow,i,x,v.y+.016,z,rot);
        const si=Math.sin(rot),co=Math.cos(rot);
        for(let side of [-1,1]){
          const lx=side*.55;
          placeInstance(headlights,2*i+(side+1)/2,x+lx*co-2.17*si,v.y+.58,z-lx*si-2.17*co,rot);
          placeInstance(taillights,2*i+(side+1)/2,x+lx*co+2.17*si,v.y+.58,z-lx*si+2.17*co,rot);
        }
        placeInstance(frontBeam,i,x-4.15*si,v.y+.045,z-4.15*co,rot);
        placeInstance(brakeBeam,i,x+2.70*si,v.y+.048,z+2.70*co,rot);
        continue;
      }
      placeInstance(body,i,x,py+(suv?.06:0),z,rot,van?1.12:suv?1.09:1,van?1.22:suv?1.13:1,van?1.18:1);
      placeInstance(carShadow,i,x,v.y+.016,z,rot,van?1.12:1,1,van?1.18:1);
      placeInstance(roadGlow,i,x,v.y+.04,z,rot);
      // La parte del techo y las lámparas se calculan respecto a la rotación.
      const si=Math.sin(rot),co=Math.cos(rot);
      const shift=(dz,dx=0)=>[x+dx*co+dz*si,z-dx*si+dz*co];
      const beam=shift(-4.15),rear=shift(2.70);
      placeInstance(frontBeam,i,beam[0],v.y+.045,beam[1],rot);
      placeInstance(brakeBeam,i,rear[0],v.y+.048,rear[1],rot);
      const [cx,cz]=shift(-.16);placeInstance(cabin,i,cx,py+.48+(van?.13:suv?.07:0),cz,rot,
        van?1.11:suv?1.08:1,van?1.24:suv?1.12:1,van?1.08:1);
      placeInstance(paintRoof,i,cx,py+.48+(van?.13:suv?.07:0),cz,rot,van?1.11:suv?1.08:1,van?1.24:suv?1.12:1,van?1.08:1);
      // Placas de cristal realmente inclinadas: dos superficies visibles
      // y no solo un habitáculo de color oscuro.
      for(let k=0;k<2;k++){
        const [wx,wz]=shift(k===0?-1.13:.88);
        place.position.set(wx,py+.56,wz);
        place.rotation.set(k===0?-.61:.57,rot,0);
        place.scale.set(1,1,1);place.updateMatrix();/* glazing is now the curved cabin surface */
        const [bx,bz]=shift(k===0?-2.08:2.08);
        place.position.set(bx,py-.13,bz);place.rotation.set(0,rot,0);
        place.updateMatrix();setDynamicMatrix(bumpers,2*i+k,place.matrix);
      }
      // Todos se inicializan (también vehículos sin letrero, con escala mínima).
      const [tx,tz]=shift(-.17);
      place.position.set(tx,py+1.20,tz);place.rotation.set(0,rot,0);
      place.scale.set((i%7===0||i%7===5)?1:.0001,(i%7===0||i%7===5)?1:.0001,(i%7===0||i%7===5)?1:.0001);
      if(i%7===0||i%7===5){place.updateMatrix();setDynamicMatrix(taxiSigns,i,place.matrix);}
      place.scale.set(1,1,1);
      for(let s=0;s<2;s++){
        const xx=s===0?-.52:.52;
        let q=shift(-2.07,xx);placeInstance(headlights,2*i+s,q[0],py+.04,q[1],rot);
        q=shift(2.07,xx);placeInstance(taillights,2*i+s,q[0],py+.04,q[1],rot);
        q=shift(-.60,xx<0?-.86:.86);placeInstance(mirrors,2*i+s,q[0],py+.59,q[1],rot);
        for(let door=0;door<2;door++){
          q=shift(door===0?-.52:.73,xx<0?-.88:.88);
          placeInstance(doorHandles,4*i+2*s+door,q[0],py+.26,q[1],rot);
        }
        for(let axle=0;axle<2;axle++){
          const wheelPoint=shift(axle===0?-1.32:1.32,xx<0?-.86:.86);
          const spin=sec*v.speed/.30*(v.reverse?-1:1);
          placeInstance(tires,4*i+2*s+axle,wheelPoint[0],v.y+.32,wheelPoint[1],rot,1,1,1,spin);
          placeInstance(wheelRims,4*i+2*s+axle,wheelPoint[0],v.y+.32,wheelPoint[1],rot,1,1,1,spin);
        }
      }
      // Detalle lateral anclado a la transformación y altura de cada coche.
      for(let side=0;side<2;side++){
        const sign=side===0?-1:1;
        for(let pane=0;pane<2;pane++){
          const localZ=pane===0?-.69:.43;
          const [gx,gz]=shift(localZ,sign*.785);
          place.position.set(gx,py+.71+(van?.12:0),gz);
          place.rotation.set(0,rot+(sign===1?Math.PI/2:-Math.PI/2),0);
          place.scale.set(van?1.2:suv?1.06:1,van?1.15:suv?1.1:1,1);
          place.updateMatrix();/* glazing integrated into cabin */
          place.position.y=py+.77+(van?.12:0);
          place.scale.set(1,van?1.2:1,1);
          place.updateMatrix();/* no floating pillars on new cabin */
        }
        const [mx,mz]=shift(-1.72,sign*.89);
        placeInstance(sideMarkers,2*i+side,mx,py+.04,mz,rot);
        const [rx,rz]=shift(-.17,sign*.58);
        if(van||suv)placeInstance(roofRails,2*i+side,rx,py+1.05+(van?.16:suv?.07:0),rz,rot);
      }
      let q=shift(-2.115);placeInstance(grille,i,q[0],py-.015,q[1],rot);
      q=shift(-2.155);placeInstance(plates,2*i,q[0],py-.13,q[1],rot);
      q=shift(2.155);placeInstance(plates,2*i+1,q[0],py-.13,q[1],rot);
    }
    for(const actor of personActors){
      const {id:i,p,dx,dz,walk,x,z,lod}=actor;detailLevel=lod;
      const baseY=groundY+(i%3===0?.1575:i%3===1?.1675:.155);
      const stride=plantedStep(sec,p.speed,p.height,i*.17);
      const bob=Math.cos(stride.phase*Math.PI*4)*.014;
      placeInstance(footShadow,i,x,baseY+.012,z,0,p.height,1,p.height);
      const yaw=Math.atan2(walk.reverse?dx:-dx,walk.reverse?dz:-dz); // paso orientado en la dirección real
      if(urbanAssets?.show('person',i,detailLevel,x,baseY,z,yaw,sec,p.speed,p.height)){stats.glbPedestrians++;continue;}
      const phase=stride.phase*Math.PI*2;
      const gait=Math.sin(phase)*.28;
      const cy=Math.cos(yaw),sy=Math.sin(yaw);
      // Base local: +Z queda detrás de la persona; -Z es la dirección de avance.
      const at=(mesh,index,lx,y,lz,pitch=0,sc=1)=>{
        const lxScaled=lx*p.height,lzScaled=lz*p.height;
        place.position.set(x+lxScaled*cy+lzScaled*sy,
          baseY+(y-groundY)*p.height,z-lxScaled*sy+lzScaled*cy);
        place.rotation.set(pitch,yaw,0,'YXZ');
        place.scale.set(sc*p.height,sc*p.height,sc*p.height);
        place.updateMatrix();setDynamicMatrix(mesh,index,place.matrix);
      };
      at(coats,i,0,groundY+1.08+bob,0);
      at(heads,i,0,groundY+1.765+bob,-.025);
      at(hair,i,0,groundY+1.85+bob,.005);
      const backpackVisible=i%4!==0;
      if(backpackVisible)at(backpacks,i,0,groundY+1.16+bob,.24);
      if(i%5===0)at(hoods,i,0,groundY+1.69+bob,.025);
      for(let side=0;side<2;side++){
        const swing=side===0?gait:-gait;
        const lateral=side===0?-.135:.135;
        // Los pies oscilan hacia delante/atrás, nunca de lado respecto a la ruta.
        const hip=.77+bob;
        const foot=plantedStep(sec,p.speed,p.height,i*.17+side*.5);
        const {thigh,shin,kneeY,kneeZ,ankleY,ankleZ}=solveLeg(hip,foot.y,foot.z);
        at(legs,2*i+side,lateral,groundY+(hip+kneeY)*.5,kneeZ*.5,thigh);
        at(calves,2*i+side,lateral,groundY+(kneeY+ankleY)*.5,(kneeZ+ankleZ)*.5,shin);
        at(shoes,2*i+side,lateral,groundY+Math.max(.08,ankleY),ankleZ-.055,foot.y>.12?shin*.20:0);
        const shoulder=1.48+bob,armPitch=-swing*.72,elbowY=shoulder-.30*Math.cos(armPitch),elbowZ=-.30*Math.sin(armPitch);
        const forePitch=armPitch-.25,handY=elbowY-.28*Math.cos(forePitch),handZ=elbowZ-.28*Math.sin(forePitch);
        const armX=side===0?-.275:.275;
        at(arms,2*i+side,armX,groundY+(shoulder+elbowY)*.5,elbowZ*.5,armPitch);
        at(forearms,2*i+side,armX,groundY+(elbowY+handY)*.5,(elbowZ+handZ)*.5,forePitch);
        at(hands,2*i+side,armX,groundY+handY,handZ);
      }
    }
    finishPacked();
  }
  // Rendimiento Quest: consolidar elementos arquitectónicos estáticos con el
  // mismo material en InstancedMesh. Se respeta cada dimensión, giro y grupo.
  // No altera coches, peatones, agua, ferris ni otras piezas animadas.
  const batchStats={before:0,after:0,merged:0,batches:0};
  function batchStaticBoxes(parent){
    if(parent.name.startsWith('Ferri'))return;
    const buckets=new Map();
    const direct=parent.children.slice();
    for(const child of direct){
      if(child.isGroup){batchStaticBoxes(child);continue;}
      if(!child.isMesh||child.isInstancedMesh||child.isSkinnedMesh||child.geometry?.type!=='BoxGeometry')continue;
      const m=child.material;
      if(!m||Array.isArray(m)||m===roadMatPhoto||m===roadMatLong||m===grassMat||m.transparent||m.depthWrite===false||child.renderOrder!==0)continue;
      const dims=child.geometry.parameters;
      if(Math.max(dims.width,dims.height,dims.depth)>72)continue;
      const cell=Math.floor(child.position.x/64)+','+Math.floor(child.position.z/64);
      const key=m.uuid+'|'+cell;
      if(!buckets.has(key))buckets.set(key,{mat:m,items:[]});
      buckets.get(key).items.push(child);
    }
    for(const {mat,items} of buckets.values()){
      batchStats.before+=items.length;
      if(items.length<3)continue;
      const instance=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),mat,items.length);
      instance.name='Arquitectura estática optimizada · '+items.length;
      const obj=new THREE.Object3D();
      items.forEach((mesh,i)=>{
        const d=mesh.geometry.parameters;
        obj.position.copy(mesh.position);
        obj.quaternion.copy(mesh.quaternion);
        obj.scale.set(mesh.scale.x*d.width,mesh.scale.y*d.height,mesh.scale.z*d.depth);
        obj.updateMatrix();instance.setMatrixAt(i,obj.matrix);
        parent.remove(mesh);
      });
      instance.instanceMatrix.needsUpdate=true;
      instance.frustumCulled=true;instance.computeBoundingSphere();
      parent.add(instance);
      batchStats.merged+=items.length-1;
      batchStats.batches++;
    }
  }
  // Dividir lotes previamente globales (farolas, ventanas, árboles, marcas) en
  // celdas espaciales. Three.js comprueba las esferas por cámara, también en XR.
  const sectorStats={source:0,batches:0};
  function sectorize(parent){
    const matrix=new THREE.Matrix4(),color=new THREE.Color();
    for(const child of parent.children.slice()){
      if(child.isGroup){if(!boats.includes(child)&&child!==airplane)sectorize(child);continue;}
      if(!child.isInstancedMesh||dynamicMeshes.has(child))continue;
      const cells=new Map();
      for(let i=0;i<child.count;i++){
        child.getMatrixAt(i,matrix);const a=matrix.elements;
        const key=Math.floor(a[12]/64)+','+Math.floor(a[14]/64);
        if(!cells.has(key))cells.set(key,[]);cells.get(key).push(i);
      }
      if(cells.size<=1){child.frustumCulled=true;child.computeBoundingSphere();continue;}
      sectorStats.source++;
      for(const [key,indices] of cells){
        const batch=new THREE.InstancedMesh(child.geometry,child.material,indices.length);
        batch.name=(child.name||'Sector urbano')+' · '+key;batch.renderOrder=child.renderOrder;
        batch.position.copy(child.position);batch.quaternion.copy(child.quaternion);batch.scale.copy(child.scale);
        batch.castShadow=child.castShadow;batch.receiveShadow=child.receiveShadow;
        indices.forEach((old,i)=>{child.getMatrixAt(old,matrix);batch.setMatrixAt(i,matrix);if(child.instanceColor){child.getColorAt(old,color);batch.setColorAt(i,color);}});
        batch.instanceMatrix.needsUpdate=true;if(batch.instanceColor)batch.instanceColor.needsUpdate=true;
        batch.frustumCulled=true;batch.computeBoundingSphere();parent.add(batch);sectorStats.batches++;
      }
      parent.remove(child);child.dispose();
    }
  }
  // Iniciar también las matrices dinámicas antes de permitir que se vea la escena.
  world.visible=true;update(100);world.visible=false;
  batchStaticBoxes(world);
  sectorize(world);
  stats.sectorizedSources=sectorStats.source;stats.sectorBatches=sectorStats.batches;stats.sectorSize=64;stats.opaqueBlockers=occluders.length;
  stats.drawCallSaving=batchStats.merged;
  stats.staticBatches=batchStats.batches;
  return {group:world,update,stats,setUrbanAssets,installBuildings,river,waterUniforms,waterY:groundY+.075};
}
