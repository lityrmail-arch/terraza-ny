/* Terraza NY 3.2 · 1 Hotel Brooklyn Bridge-inspired geography · ambiente principal 3D con materiales fotográficos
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
  function textured(path,repeatX=1,repeatY=1){
    const tex=texLoader.load(path,undefined,undefined,()=>console.warn('No se pudo cargar textura '+path));
    tex.colorSpace=THREE.SRGBColorSpace;
    tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
    tex.repeat.set(repeatX,repeatY);
    tex.anisotropy=4;
    return tex;
  }
  const asphaltTex=textured('asfalto-nocturno.webp',22,22);
  const stoneTex=textured('piedra-terraza-nocturna.webp',1,1);
  const roadMatPhoto=new THREE.MeshStandardMaterial({map:asphaltTex,color:0xe9e9e9,roughness:.77,metalness:.08});
  const laneMat = new THREE.MeshBasicMaterial({color:0x85796a});
  const white = new THREE.MeshBasicMaterial({color:0xffe3b8,toneMapped:false});
  const red = new THREE.MeshBasicMaterial({color:0xf24b40,toneMapped:false});
  const add = (geo,mat,x=0,y=0,z=0,p=world) => {const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);p.add(o);return o;};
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
  // La cara SUPERIOR del pavimento está exactamente en y=0, igual que las patas de sillones y mesa.
  const floor=add(new THREE.BoxGeometry(9.1,.18,7.5),new THREE.MeshStandardMaterial({map:stoneTex,color:0xe6dacf,roughness:.84,metalness:.02}),0,-.09,0,roof);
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
  // Macetas y hojas en la periferia, fuera de la línea de visión entre invitados.
  const planterMat=new THREE.MeshStandardMaterial({color:0x55515a,roughness:.85});
  const foliage=[0x25473a,0x34563e,0x466e4d].map(c=>new THREE.MeshStandardMaterial({color:c,side:THREE.DoubleSide,roughness:.9}));
  const leafGeo=new THREE.SphereGeometry(1,7,5);
  for(const [x,z,s] of [[-3.9,-3.0,1.1],[3.9,-3.0,.92],[-3.9,3.0,.96],[3.9,3.0,1.06]]){
    add(new THREE.CylinderGeometry(.28*s,.22*s,.44*s,10),planterMat,x,.22*s,z,roof);
    for(let k=0;k<11;k++){
      const theta=2.4*k,leaf=add(leafGeo,foliage[k%foliage.length],x+.12*Math.cos(theta),(.54+.1*(k%4))*s,z+.12*Math.sin(theta),roof);
      leaf.scale.set(.08*s,.19*s,.032*s);leaf.rotation.set(.3*Math.cos(theta),theta,.4*Math.sin(theta));
    }
  }

  // REAL-WORLD REFERENCE (not a photogrammetric reconstruction):
  // Se mira desde un estudio ficticio de Pier 1 / Brooklyn Bridge Park hacia Lower Manhattan.
  // -Z: East River, margen opuesta y skyline de Manhattan.
  // +X: Brooklyn Bridge, a un lado de la vista; NUNCA corta el centro de la terraza.
  // La escala relativa es métrica para garantizar paralaje binocular y barandillas rectas.
  const groundY=-27.1;
  const waterfrontY=groundY+.10;
  // Edificio del hotel y Brooklyn Bridge Park, antes del río.
  const brickPark=new THREE.MeshStandardMaterial({color:0x665d53,roughness:.93});
  const grassMat=new THREE.MeshStandardMaterial({color:0x213e32,roughness:1});
  const parkSoil=new THREE.MeshStandardMaterial({color:0x292f2c,roughness:1});
  const sidewalkMat=new THREE.MeshStandardMaterial({color:0x696963,roughness:.95});
  const curbMat=new THREE.MeshStandardMaterial({color:0x928b83,roughness:.82});
  add(new THREE.BoxGeometry(440,.28,74),brickPark,0,groundY-.14,-26);
  // El paseo público, los parterres y una ribera RECTILÍNEA; peatones solo en senderos visibles.
  add(new THREE.BoxGeometry(292,.065,7.0),sidewalkMat,0,waterfrontY+.025,-57);
  add(new THREE.BoxGeometry(290,.085,4.5),sidewalkMat,0,waterfrontY+.025,-34);
  add(new THREE.BoxGeometry(440,.32,1.75),curbMat,0,waterfrontY-.14,-65.1);
  for(const [x,z,w,d] of [[-140,-44,45,13],[-65,-46,44,12],[36,-45,34,13],[118,-46,40,13],[-9,-23,24,9]]){
    add(new THREE.BoxGeometry(w,.09,d),grassMat,x,waterfrontY+.03,z);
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
  // Árboles muy ligeros en el parque, separados de los caminos.
  const bark=new THREE.MeshStandardMaterial({color:0x42332a,roughness:1});
  const leaves=[0x203c35,0x29483c,0x385043].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:1}));
  const crownGeo=new THREE.IcosahedronGeometry(1,1);
  const trunkGeo=new THREE.CylinderGeometry(.085,.12,2.8,7);
  for(const x of [-154,-143,-106,-89,-49,-8,29,61,91,143]){
    const zz=-48+(Math.sin(x*.18)*1.3);
    add(trunkGeo,bark,x,groundY+1.5,zz);
    const crown=add(crownGeo,leaves[Math.abs(Math.floor(x))%3],x,groundY+4.1,zz);
    crown.scale.set(1.7,2.25,1.4);
  }
  // Furman Street está detrás de la terraza y no se cruza con el río.
  const brooklynStreet=add(new THREE.BoxGeometry(370,.05,8),roadMatPhoto,0,groundY+.045,41);
  for(const zz of [35.4,46.4])add(new THREE.BoxGeometry(370,.09,2.25),sidewalkMat,0,groundY+.07,zz);
  const laneMark=new THREE.MeshBasicMaterial({color:0x9d967f});
  for(let x=-165;x<=165;x+=14)add(new THREE.BoxGeometry(5,.012,.085),laneMark,x,groundY+.082,41);
  // EAST RIVER. El agua permanece libre: no hay más vehículos circulando sobre ella.
  const waterTex=textured('agua-nocturna-original.webp',2.0,2.6);
  waterTex.anisotropy=4;
  const waterMat=new THREE.MeshPhysicalMaterial({map:waterTex,color:0xadc8d7,
    metalness:.19,roughness:.28,clearcoat:.52,clearcoatRoughness:.25});
  const river=add(new THREE.PlaneGeometry(830,132),waterMat,0,groundY+.075,-132);
  river.rotation.x=-Math.PI/2; // margen Brooklyn -66, margen Manhattan -198.
  const quayMat=new THREE.MeshStandardMaterial({color:0x393d3d,roughness:.9});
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
  // Reflejos tenues: varias tiras de color sobre el agua, sin luces puntuales costosas.
  const shimmerGeo=new THREE.PlaneGeometry(1,1);shimmerGeo.rotateX(-Math.PI/2);
  const shimmerMats=[
    new THREE.MeshBasicMaterial({color:0xd59b68,transparent:true,opacity:.055,depthWrite:false}),
    new THREE.MeshBasicMaterial({color:0x7a9dbb,transparent:true,opacity:.055,depthWrite:false})
  ];
  for(let tint=0;tint<2;tint++){
    const shimmer=new THREE.InstancedMesh(shimmerGeo,shimmerMats[tint],42);
    const dummy=new THREE.Object3D();
    for(let i=0;i<42;i++){
      dummy.position.set(rand(-340,340),groundY+.10,rand(-184,-84));
      dummy.rotation.set(0,0,0);dummy.scale.set(rand(.5,1.6),1,rand(1.5,4.2));
      dummy.updateMatrix();shimmer.setMatrixAt(i,dummy.matrix);
    }
    shimmer.instanceMatrix.needsUpdate=true;shimmer.frustumCulled=false;world.add(shimmer);
  }
  // Manhattan waterfront: carretera y aceras al otro lado, no una cuadrícula bajo el río.
  add(new THREE.BoxGeometry(760,.25,10),sidewalkMat,0,groundY+.03,-205);
  const roadSegments=[-216,-252,-288,-324,-360,-396,-432];
  const dashPositions=[];
  for(const rz of roadSegments){
    add(new THREE.BoxGeometry(710,.055,6.8),roadMatPhoto,0,groundY+.045,rz);
    for(let x=-345;x<345;x+=15)dashPositions.push([x,rz]);
  }
  const dashes=new THREE.InstancedMesh(new THREE.BoxGeometry(4.6,.009,.06),laneMark,dashPositions.length);
  const dashD=new THREE.Object3D();
  dashPositions.forEach(([x,z],i)=>{dashD.position.set(x,groundY+.082,z);dashD.rotation.set(0,0,0);dashD.scale.set(1,1,1);dashD.updateMatrix();dashes.setMatrixAt(i,dashD.matrix);});
  dashes.instanceMatrix.needsUpdate=true;dashes.frustumCulled=false;world.add(dashes);
  for(let x=-325;x<=325;x+=36){
    add(new THREE.BoxGeometry(7.2,.045,265),roadMatPhoto,x,groundY+.045,-332);
  }
  // BROOKLYN BRIDGE: a la DERECHA del horizonte, suspendido entre ambas riberas.
  // Geometría propia inspirada en el puente real, NO el asset de Virtual Desktop.
  const brFrom=new THREE.Vector3(58,0,-61);
  const brTo=new THREE.Vector3(183,0,-216);
  const brLength=Math.hypot(brTo.x-brFrom.x,brTo.z-brFrom.z);
  const bridgeAngle=Math.atan2(-(brTo.z-brFrom.z),brTo.x-brFrom.x);
  const brCenter=new THREE.Vector3((brFrom.x+brTo.x)/2,0,(brFrom.z+brTo.z)/2);
  const bridge=new THREE.Group();bridge.name='Brooklyn Bridge (interpretación 3D)';
  bridge.position.copy(brCenter);bridge.rotation.y=bridgeAngle;world.add(bridge);
  const deckY=groundY+13.5;
  const deckMat=new THREE.MeshStandardMaterial({color:0x31353b,metalness:.39,roughness:.65});
  const stoneTower=new THREE.MeshStandardMaterial({color:0xa29b8c,roughness:.94});
  const cableMat=new THREE.MeshStandardMaterial({color:0x5d5e5c,metalness:.62,roughness:.46});
  const half=brLength/2;
  const addBr=(g,m,x,y,z)=>add(g,m,x,y,z,bridge);
  addBr(new THREE.BoxGeometry(brLength,1.45,8.2),deckMat,0,deckY,0);
  for(const zz of [-4.05,4.05]){
    addBr(new THREE.BoxGeometry(brLength,.15,.16),bronze,0,deckY+.9,zz);
    addBr(new THREE.BoxGeometry(brLength,.09,.07),warm,0,deckY+.96,zz);
  }
  // Dos torres de mampostería, con aberturas y dovelas a escala realista.
  const towerXs=[-half*.48,half*.48];
  for(const tx of towerXs){
    for(const xx of [-3.55,3.55]){
      addBr(new THREE.BoxGeometry(2.4,28.5,2.8),stoneTower,tx+xx,deckY+14.7,0);
      addBr(new THREE.BoxGeometry(2.9,1.05,3.1),stoneTower,tx+xx,deckY+29.2,0);
    }
    addBr(new THREE.BoxGeometry(10.2,3.4,3.1),stoneTower,tx,deckY+27.2,0);
    addBr(new THREE.BoxGeometry(10.2,1.2,3.15),stoneTower,tx,deckY+18.3,0);
  }
  const high=deckY+27;
  function cableH(x){
    const ax=Math.abs(x),span=Math.abs(towerXs[1]);
    if(ax<=span)return deckY+10+17*(ax/span)**2;
    return deckY+10+17*((half-ax)/(half-span))**2;
  }
  for(const zz of [-3.8,3.8]){
    const curvePts=[];
    for(let i=0;i<=80;i++){
      const x=-half+brLength*i/80;curvePts.push(v3(x,cableH(x),zz));
    }
    const path=new THREE.CatmullRomCurve3(curvePts);
    addBr(new THREE.TubeGeometry(path,154,.072,5,false),cableMat,0,0,0);
    const n=55,rods=new THREE.InstancedMesh(new THREE.CylinderGeometry(.022,.022,1,5),cableMat,n);
    const ob=new THREE.Object3D();
    for(let i=0;i<n;i++){
      const x=-half+brLength*(i+.5)/n,h=Math.max(.2,cableH(x)-(deckY+.92));
      ob.position.set(x,deckY+.92+h/2,zz);ob.rotation.set(0,0,0);ob.scale.set(1,h,1);
      ob.updateMatrix();rods.setMatrixAt(i,ob.matrix);
    }
    rods.instanceMatrix.needsUpdate=true;rods.frustumCulled=false;bridge.add(rods);
  }
  const tinyLamps=new THREE.InstancedMesh(new THREE.SphereGeometry(.12,6,5),warm,160);
  const ob=new THREE.Object3D();
  for(let i=0;i<160;i++){
    ob.position.set(-half+(i%80)*brLength/79,deckY+.95,i<80?-4.2:4.2);
    ob.rotation.set(0,0,0);ob.scale.set(1,1,1);ob.updateMatrix();tinyLamps.setMatrixAt(i,ob.matrix);
  }
  tinyLamps.instanceMatrix.needsUpdate=true;tinyLamps.frustumCulled=false;bridge.add(tinyLamps);
  // Halo vertical detrás de las torres, sutil. Skyline de Manhattan queda hacia -Z.
  const skylineCanvas=document.createElement('canvas');skylineCanvas.width=512;skylineCanvas.height=256;
  const gg=skylineCanvas.getContext('2d'),ggrad=gg.createLinearGradient(0,0,0,256);
  ggrad.addColorStop(0,'rgba(21,39,70,0)');ggrad.addColorStop(.65,'rgba(59,77,92,.045)');
  ggrad.addColorStop(1,'rgba(229,143,80,.11)');gg.fillStyle=ggrad;gg.fillRect(0,0,512,256);
  const skylineGlow=new THREE.Mesh(new THREE.PlaneGeometry(600,210),
    new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(skylineCanvas),transparent:true,depthWrite:false,fog:false,side:THREE.DoubleSide}));
  skylineGlow.position.set(0,31,-460);world.add(skylineGlow);
  // Ferris en agua, a escala razonable.
  const boats=[];
  for(let i=0;i<2;i++){
    const g=new THREE.Group();world.add(g);
    add(new THREE.BoxGeometry(8.2,1.15,2.3),new THREE.MeshStandardMaterial({color:i?0x6f7b80:0x343f45,roughness:.72}),0,.65,0,g);
    add(new THREE.BoxGeometry(4.6,1.15,1.8),new THREE.MeshStandardMaterial({color:0x778388,roughness:.66}),-.25,1.62,0,g);
    for(const zz of [-1.02,1.02])for(let k=0;k<5;k++)
      add(new THREE.BoxGeometry(.48,.25,.03),warm,-1.6+k*.85,1.78,zz,g);
    boats.push(g);
  }
  const airplane=new THREE.Group();world.add(airplane);
  for(const [i,c] of [0xfff2de,0xef4852].entries()){
    const lamp=new THREE.Mesh(new THREE.SphereGeometry(.15,8,6),new THREE.MeshBasicMaterial({color:c,toneMapped:false}));
    lamp.position.x=i?.46:-.46;airplane.add(lamp);
  }

  // Tejido de fachadas, con UV que repiten ventanas según metros reales.
  // Cuatro fotografías de fachadas originales (NO ampliadas): ladrillo,
  // caliza, vidrio y piedra. Permanecen PEGADAS a volúmenes físicos 3D.
  const photoFiles=['fachada-ladrillo-ny.webp','fachada-caliza-ny.webp',
    'fachada-vidrio-ny.webp','fachada-piedra-ny.webp'];
  const fronts=photoFiles.map((file,i)=>{
    const tile=textured(file);
    const emission=textured(file.replace('.webp','-ventanas.webp'));
    const bump=textured(file.replace('.webp','-relieve.webp'));
    return new THREE.MeshStandardMaterial({
      map:tile,color:i===2?0xcfd9e2:0xe3ded7,
      emissiveMap:emission,emissive:0xffffff,emissiveIntensity:i===2?.70:.82,
      bumpMap:bump,bumpScale:i===2?.007:.018,
      roughness:i===2?.35:.92,metalness:i===2?.18:.015,
    });
  });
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
    uv.needsUpdate=true;return geo;
  }
  let buildingCount=0;
  // LOWER MANHATTAN across East River: approx. 120 full 3D buildings with original
  // façade textures. La distribución es una interpretación, NO parcelario GIS exacto.
  const lots=[];
  for(let x=-310;x<=310;x+=34)for(let z=-231;z>=-436;z-=34){
    if(x>99&&z>-295)continue; // aproximación de acceso del Brooklyn Bridge
    if(random()>.88)continue;
    lots.push({x,z});
  }
  for(const {x,z} of lots){
    const w=rand(18,27),d=rand(19,27),dist=Math.hypot(x,z);
    let h=rand(34,77)*(z<-335?1.50:1.05);
    if(random()>.88)h+=rand(44,95);
    const facade=fronts[Math.floor(random()*fronts.length)];
    const b=add(facadeBox(w,h,d),[facade,facade,buildingRoof,buildingRoof,facade,facade],
      x+rand(-1.5,1.5),groundY+h/2,z+rand(-1.3,1.3));
    buildingCount++;
    if(buildingCount%3===0){
      add(new THREE.BoxGeometry(w+.22,.3,d+.22),stone,b.position.x,groundY+h+.16,b.position.z);
      for(let k=0;k<2;k++){
        const ww=rand(1.3,3.4),hh=rand(.8,1.7),dd=rand(1.3,3.1);
        add(new THREE.BoxGeometry(ww,hh,dd),steel,b.position.x+rand(-w*.27,w*.27),
          groundY+h+hh/2,b.position.z+rand(-d*.25,d*.25));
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
  // Una franja de edificios de Brooklyn a los laterales y DETRÁS; no tapan el río.
  for(const x of [-190,-160,-131,142,171,201])for(const z of [17,55]){
    const w=rand(17,25),d=rand(17,23),h=rand(24,52);
    const facade=fronts[Math.floor(random()*fronts.length)];
    add(facadeBox(w,h,d),[facade,facade,buildingRoof,buildingRoof,facade,facade],x,groundY+h/2,z);
    buildingCount++;
  }
  // One World Trade Center y rascacielos de Lower Manhattan al oeste (izquierda).
  function tradeCenter(x,z){
    const glass=fronts[2],gh=220;
    const g=new THREE.Group();g.position.set(x,groundY,z);world.add(g);
    add(new THREE.BoxGeometry(25,gh*.59,25),[glass,glass,buildingRoof,buildingRoof,glass,glass],0,gh*.295,0,g);
    add(new THREE.BoxGeometry(21,gh*.23,21),[glass,glass,buildingRoof,buildingRoof,glass,glass],0,gh*.705,0,g);
    const top=add(new THREE.BoxGeometry(13,gh*.18,13),[glass,glass,buildingRoof,buildingRoof,glass,glass],0,gh*.91,0,g);
    const crown=new THREE.MeshStandardMaterial({color:0x8ba8bd,metalness:.75,roughness:.27});
    add(new THREE.CylinderGeometry(1.0,1.5,11,12),crown,0,gh+5.5,0,g);
    add(new THREE.CylinderGeometry(.22,.45,33,9),crown,0,gh+27,0,g);
    add(new THREE.SphereGeometry(.6,10,8),warm,0,gh+45,0,g);
  }
  tradeCenter(-125,-380);
  // Un contrapunto de torre de caliza en Lower Manhattan.
  const woolworth=new THREE.Group();woolworth.position.set(-35,groundY,-300);world.add(woolworth);
  for(const [w,h,bottom] of [[18,75,0],[13,39,75],[8,26,114]])
    add(facadeBox(w,h,w),[fronts[1],fronts[1],buildingRoof,buildingRoof,fronts[1],fronts[1]],
      0,bottom+h/2,0,woolworth);
  add(new THREE.ConeGeometry(5.3,13,8),stone,0,156,0,woolworth);

  // Cielo de ciudad: la propia ShaderMaterial del escenario sirve como fondo.

  // 3D REAL: automóviles con carrocería y faros instanciados.
  // Tráfico concentrado en los corredores que se ven desde los asientos.
  const vehicleCount=28; // solo rutas visibles: puente, ribera, calles lejanas y Furman.
  function roundedCarBody(){
    const shape=new THREE.Shape();
    const w=.775,h=1.625,r=.105;
    shape.moveTo(-w+r,-h);shape.lineTo(w-r,-h);shape.quadraticCurveTo(w,-h,w,-h+r);
    shape.lineTo(w,h-r);shape.quadraticCurveTo(w,h,w-r,h);
    shape.lineTo(-w+r,h);shape.quadraticCurveTo(-w,h,-w,h-r);
    const g=new THREE.ExtrudeGeometry(shape,{depth:.62,bevelEnabled:true,bevelSize:.045,bevelThickness:.055,bevelSegments:2,steps:1});
    g.rotateX(-Math.PI/2);g.translate(0,-.31,0);return g;
  }
  function carCabin(){
    const v=[[-.64,-.21,-.8],[.64,-.21,-.8],[.64,-.21,.8],[-.64,-.21,.8],
             [-.51,.27,-.53],[.51,.27,-.53],[.51,.27,.47],[-.51,.27,.47]];
    const inds=[0,1,5,0,5,4,1,2,6,1,6,5,2,3,7,2,7,6,3,0,4,3,4,7,4,5,6,4,6,7,0,3,2,0,2,1];
    const geo=new THREE.BufferGeometry(),pos=[];for(const j of inds)pos.push(...v[j]);
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.computeVertexNormals();return geo;
  }
  const body=new THREE.InstancedMesh(roundedCarBody(),new THREE.MeshStandardMaterial({color:0xffffff,roughness:.28,metalness:.45}),vehicleCount);
  const cabin=new THREE.InstancedMesh(carCabin(),new THREE.MeshPhysicalMaterial({color:0x182637,roughness:.16,metalness:.20,clearcoat:.7,clearcoatRoughness:.1,side:THREE.DoubleSide}),vehicleCount);
  const headlights=new THREE.InstancedMesh(new THREE.BoxGeometry(.18,.18,.13),white,vehicleCount*2);
  const taillights=new THREE.InstancedMesh(new THREE.BoxGeometry(.18,.15,.13),red,vehicleCount*2);
  for(const m of [body,cabin,headlights,taillights]){m.frustumCulled=false;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);world.add(m);}
  const vehicleColors=[0x343b44,0x4a4b4b,0xa89a81,0x667887,0x22252e,0xb59a63,0xb7b7b5];
  // El y de las rutas es la altura de la superficie, no la altura del chasis.
  const vehicleRoutes=[
    {from:[-175,-216],to:[165,-216],y:groundY+.1}, // ribera de Manhattan
    {from:[-165,-252],to:[165,-252],y:groundY+.1},
    {from:[-130,-288],to:[130,-288],y:groundY+.1},
    {from:[58,-61],to:[183,-216],y:deckY+.76},       // puente diagonal
    {from:[-140,41],to:[140,41],y:groundY+.1},        // Furman Street
  ];
  const vehicles=Array.from({length:vehicleCount},(_,i)=>{
    body.setColorAt(i,new THREE.Color(vehicleColors[i%vehicleColors.length]));
    const route=vehicleRoutes[i%vehicleRoutes.length];
    return {a:route.from,b:route.to,y:route.y,offset:i%2?1.24:-1.24,
      phase:random(),speed:rand(5.6,10.2),reverse:i%3===0};
  });
  body.instanceColor.needsUpdate=true;

  // Ruedas verdaderas 3D, instanciadas: cuatro por coche con solo una llamada extra.
  const wheelGeo=new THREE.CylinderGeometry(.265,.265,.15,12);wheelGeo.rotateZ(Math.PI/2);
  const tires=new THREE.InstancedMesh(wheelGeo,new THREE.MeshStandardMaterial({color:0x101318,roughness:.93}),vehicleCount*4);
  tires.frustumCulled=false;tires.instanceMatrix.setUsage(THREE.DynamicDrawUsage);world.add(tires);
  const glowCanvas=document.createElement('canvas');glowCanvas.width=glowCanvas.height=128;
  const gc=glowCanvas.getContext('2d'),rad=gc.createRadialGradient(64,64,3,64,64,63);
  rad.addColorStop(0,'rgba(255,191,104,.36)');rad.addColorStop(.4,'rgba(255,163,94,.15)');rad.addColorStop(1,'rgba(255,150,90,0)');
  gc.fillStyle=rad;gc.fillRect(0,0,128,128);
  const glowTex=new THREE.CanvasTexture(glowCanvas);glowTex.colorSpace=THREE.SRGBColorSpace;
  const glowGeo=new THREE.PlaneGeometry(2.6,5.3);glowGeo.rotateX(-Math.PI/2);
  const roadGlow=new THREE.InstancedMesh(glowGeo,new THREE.MeshBasicMaterial({map:glowTex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}),vehicleCount);
  roadGlow.frustumCulled=false;roadGlow.instanceMatrix.setUsage(THREE.DynamicDrawUsage);world.add(roadGlow);
  const place=new THREE.Object3D();
  function placeInstance(inst,i,x,y,z,ang){
    place.position.set(x,y,z);place.rotation.set(0,ang,0);place.scale.set(1,1,1);place.updateMatrix();inst.setMatrixAt(i,place.matrix);
  }
  // Siluetas humanas caminando en aceras lejanas. Tamaño real, sin sprites.
  const pedestrianCount=18; // modelos pequeños a escala real; solo paseo de Brooklyn y Manhattan.
  const coats=new THREE.InstancedMesh(new THREE.CapsuleGeometry(.21,.69,5,9),new THREE.MeshStandardMaterial({color:0xa5aab6,roughness:.9}),pedestrianCount);
  const heads=new THREE.InstancedMesh(new THREE.SphereGeometry(.135,12,8),new THREE.MeshStandardMaterial({color:0xc59979,roughness:1}),pedestrianCount);
  coats.frustumCulled=heads.frustumCulled=false;
  coats.instanceMatrix.setUsage(THREE.DynamicDrawUsage);heads.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  world.add(coats,heads);
  const legs=new THREE.InstancedMesh(new THREE.CylinderGeometry(.068,.079,.68,8),new THREE.MeshStandardMaterial({color:0x2b2e35,roughness:.98}),pedestrianCount*2);
  legs.frustumCulled=false;legs.instanceMatrix.setUsage(THREE.DynamicDrawUsage);world.add(legs);
  const arms=new THREE.InstancedMesh(new THREE.CylinderGeometry(.055,.064,.57,7),new THREE.MeshStandardMaterial({color:0x343a42,roughness:.94}),pedestrianCount*2);
  arms.frustumCulled=false;arms.instanceMatrix.setUsage(THREE.DynamicDrawUsage);world.add(arms);
  const pedColors=[0x242d3d,0x655449,0x9a8c7d,0x46505a,0x384b4c,0x6e6370];
  const walkways=[
    {from:[-120,-56],to:[120,-56]},
    {from:[-130,-34],to:[120,-34]},
    {from:[-135,-205],to:[100,-205]},
  ];
  const pedestrians=Array.from({length:pedestrianCount},(_,i)=>{
    coats.setColorAt(i,new THREE.Color(pedColors[i%pedColors.length]));
    const way=walkways[i%walkways.length];
    return {a:way.from,b:way.to,phase:random(),speed:rand(.7,1.4),reverse:i%3===0};
  });
  coats.instanceColor.needsUpdate=true;
  let lastTick=0;
  const stats={buildings:buildingCount,vehicles:vehicleCount,pedestrians:pedestrianCount,river:true,bridge:true,
    place:'Brooklyn Bridge Park · Pier 1', bridgeSide:'right', accuracy:'artistic geographic interpretation'};
  function update(milliseconds){
    if(!world.visible||milliseconds-lastTick<40)return;
    lastTick=milliseconds;
    const sec=milliseconds*.001;
    // Corrientes y reflejos; la geometría del agua permanece fija.
    waterTex.offset.x=(sec*.006)%1;
    waterTex.offset.y=(sec*.002)%1;
    for(let j=0;j<boats.length;j++){
      const drift=((sec*(j?1.5:-1.65)+j*136+250)%430)-215;
      boats[j].position.set(drift,groundY+.13,j?-165:-108);
      boats[j].rotation.y=j?0:Math.PI;
    }
    airplane.position.set(-220+(sec*3.1)%420,75+Math.sin(sec*.1)*1.1,-430);
    airplane.visible=Math.sin(sec*4)>-.55;

    for(let i=0;i<vehicleCount;i++){
      const v=vehicles[i],dx=v.b[0]-v.a[0],dz=v.b[1]-v.a[1],len=Math.hypot(dx,dz);
      let u=(sec*v.speed/len+v.phase)%1;if(v.reverse)u=1-u;
      const x=v.a[0]+dx*u-v.offset*dz/len,z=v.a[1]+dz*u+v.offset*dx/len;
      const rot=Math.atan2(v.reverse?-dx:dx,v.reverse?-dz:dz);
      const py=v.y+.49;
      placeInstance(body,i,x,py,z,rot);
      placeInstance(roadGlow,i,x,v.y+.04,z,rot);
      // La parte del techo y las lámparas se calculan respecto a la rotación.
      const si=Math.sin(rot),co=Math.cos(rot);
      const shift=(dz,dx=0)=>[x+dx*co+dz*si,z-dx*si+dz*co];
      const [cx,cz]=shift(-.23);placeInstance(cabin,i,cx,py+.48,cz,rot);
      for(let s=0;s<2;s++){
        const xx=s===0?-.52:.52;
        let q=shift(-1.64,xx);placeInstance(headlights,2*i+s,q[0],py+.05,q[1],rot);
        q=shift(1.64,xx);placeInstance(taillights,2*i+s,q[0],py+.05,q[1],rot);
        for(let axle=0;axle<2;axle++){
          const wheelPoint=shift(axle===0?-1.02:1.02,xx<0?-.78:.78);
          placeInstance(tires,4*i+2*s+axle,wheelPoint[0],v.y+.30,wheelPoint[1],rot);
        }
      }
    }
    for(const inst of [body,cabin,headlights,taillights,tires,roadGlow])inst.instanceMatrix.needsUpdate=true;
    for(let i=0;i<pedestrianCount;i++){
      const p=pedestrians[i],dx=p.b[0]-p.a[0],dz=p.b[1]-p.a[1],len=Math.hypot(dx,dz);
      let u=(sec*p.speed/len+p.phase)%1;if(p.reverse)u=1-u;
      const x=p.a[0]+dx*u,z=p.a[1]+dz*u+(i%2?.9:-.9);
      const bob=Math.sin(sec*8+i*1.7)*.045;
      const yaw=Math.atan2(p.reverse?-dx:dx,p.reverse?-dz:dz);
      placeInstance(coats,i,x,groundY+1.09+bob,z,yaw);
      placeInstance(heads,i,x,groundY+1.77+bob,z,yaw);
      for(let side=0;side<2;side++){
        const swing=Math.sin(sec*p.speed*5+i*.81+(side?Math.PI:0))*.18;
        place.position.set(x+swing,groundY+.35+bob,z+(side?-.13:.13));
        place.rotation.set(swing*.38,yaw,0);
        place.scale.set(1,1,1);place.updateMatrix();legs.setMatrixAt(2*i+side,place.matrix);
        const dx=side?-.25:.25;
        place.position.set(x,groundY+1.06+bob,z+dx);
        place.rotation.set(swing*.45,yaw,0);place.updateMatrix();arms.setMatrixAt(2*i+side,place.matrix);
      }
    }
    coats.instanceMatrix.needsUpdate=true;heads.instanceMatrix.needsUpdate=true;legs.instanceMatrix.needsUpdate=true;arms.instanceMatrix.needsUpdate=true;
  }
  // Inicializar matrices antes de dibujar la primera vez.
  world.visible=true;update(100);world.visible=false;
  return {group:world,update,stats};
}
