/* Terraza NY 3.0 · ambiente principal 3D con materiales fotográficos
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

  // La calle está unos 27 metros debajo de la terraza.
  const groundY=-27.1;
  add(new THREE.PlaneGeometry(550,550),roadMatPhoto,0,groundY,0).rotation.x=-Math.PI/2;
  const streetCenters=[];
  for(let c=-240;c<=240;c+=32)streetCenters.push(c);
  for(const c of streetCenters){
    add(new THREE.BoxGeometry(6.7,.04,500),roadMatPhoto,c,groundY+.03,0);
    add(new THREE.BoxGeometry(500,.04,6.7),roadMatPhoto,0,groundY+.03,c);
  }
  // Aceras junto a las vías VISIBLES desde la azotea, sin geometría bajo cada edificio lejano.
  const sidewalkMat=new THREE.MeshStandardMaterial({color:0x57565a,roughness:.91});
  const curbMat=new THREE.MeshStandardMaterial({color:0x9a928a,roughness:.86});
  const nearRoutes=[-80,-48,-16,16,48,80];
  for(const c of nearRoutes){
    for(const side of [-1,1]){
      const offset=c+side*4.25;
      add(new THREE.BoxGeometry(1.55,.11,230),sidewalkMat,offset,groundY+.085,0);
      add(new THREE.BoxGeometry(.12,.13,230),curbMat,c+side*3.49,groundY+.087,0);
      add(new THREE.BoxGeometry(230,.11,1.55),sidewalkMat,0,groundY+.085,offset);
      add(new THREE.BoxGeometry(230,.13,.12),curbMat,0,groundY+.087,c+side*3.49);
    }
  }
  // Dos pasos peatonales y farolas pequeñas solo en el cruce delantero.
  const crossingMat=new THREE.MeshBasicMaterial({color:0xb6aca1});
  for(const cz of [-16,16])for(let k=0;k<8;k++){
    add(new THREE.BoxGeometry(.36,.011,4.9),crossingMat,-20+k*.8,groundY+.115,cz);
  }
  for(const [x,z] of [[-20,-24],[20,-24],[-20,24],[20,24],[-52,-24],[52,24]]){
    add(new THREE.CylinderGeometry(.085,.11,4.1,7),steel,x,groundY+2.05,z);
    add(new THREE.SphereGeometry(.22,10,7),warm,x,groundY+4.11,z);
  }
  // Señalización discontinua como una única malla instanciada.
  const marks=[];
  for(let x=-240;x<=240;x+=32)for(let z=-235;z<235;z+=12){marks.push([x,z,false]);marks.push([z,x,true]);}
  const dashGeo=new THREE.BoxGeometry(.08,.012,4.0);
  const dashMesh=new THREE.InstancedMesh(dashGeo,laneMat,marks.length);dashMesh.frustumCulled=false;world.add(dashMesh);
  const temp=new THREE.Object3D();marks.forEach(([x,z,rot],i)=>{temp.position.set(x,groundY+.075,z);temp.rotation.set(0,rot?Math.PI/2:0,0);temp.scale.set(1,1,1);temp.updateMatrix();dashMesh.setMatrixAt(i,temp.matrix);});
  dashMesh.instanceMatrix.needsUpdate=true;

  // Tejido de fachadas, con UV que repiten ventanas según metros reales.
  // Cuatro fotografías de fachadas originales (NO ampliadas): ladrillo,
  // caliza, vidrio y piedra. Permanecen PEGADAS a volúmenes físicos 3D.
  const photoFiles=['fachada-ladrillo-ny.webp','fachada-caliza-ny.webp',
    'fachada-vidrio-ny.webp','fachada-piedra-ny.webp'];
  const fronts=photoFiles.map((file,i)=>{
    const tile=textured(file);
    return new THREE.MeshStandardMaterial({
      map:tile,color:i===2?0xd8e0e8:0xffffff,
      // La luminosidad de las ventanas proviene de la propia foto, no
      // de rectángulos amarillos añadidos sobre cada edificio.
      emissiveMap:tile,emissive:0xffffff,emissiveIntensity:i===2?.46:.31,
      roughness:i===2?.38:.90,metalness:i===2?.13:0,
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
  // Las calles se centran en -240+32n; las manzanas, a 16 m entre carriles.
  for(let x=-224;x<=224;x+=32)for(let z=-224;z<=224;z+=32){
    if(Math.abs(x)<18&&Math.abs(z)<26)continue;
    if(Math.abs(x)<20&&z<0&&z>-100)continue; // corredor de vistas hacia Manhattan
    if(random()>.91)continue;
    const w=rand(17.0,23.2),d=rand(17.0,22.9);
    const dist=Math.hypot(x,z);
    let h=rand(26,64)+(dist>110?rand(0,62):0);
    if(dist<60)h*=.62;
    if(random()>.92)h+=rand(30,85);
    const facade=fronts[Math.floor(random()*fronts.length)];
    const matSides=[facade,facade,buildingRoof,buildingRoof,facade,facade];
    const b=add(facadeBox(w,h,d),matSides,x+rand(-1.05,1.05),groundY+h/2,z+rand(-1.05,1.05));
    buildingCount++;
    // Techos / ventilaciones reconocibles; solo edificios cercanos, menor coste.
    if(dist<116){
      const top=groundY+h;
      add(new THREE.BoxGeometry(w+.5,.35,d+.5),charcoal,b.position.x,top+.15,b.position.z);
      const count=1+Math.floor(random()*3);
      for(let k=0;k<count;k++){
        const ww=rand(1.1,3.3),hh=rand(.8,2.2),dd=rand(1.2,2.6);
        add(new THREE.BoxGeometry(ww,hh,dd),steel,b.position.x+rand(-w*.3,w*.3),top+hh/2,b.position.z+rand(-d*.3,d*.3));
      }
    }
    // Arquitectura real a escala de calle: balcones y cornisas solo en primeros planos.
    if(dist<83&&buildingCount%4===1){
      const bx=b.position.x, bz=b.position.z,top=groundY+h;
      // fire-escape steel bars sit outside visible street-facing facade
      const escapeSide=bz-d/2-.14;
      for(let level=0;level<Math.min(5,Math.floor(h/4.2));level++){
        const yy=groundY+3.7+level*4.2;
        add(new THREE.BoxGeometry(2.4,.08,.72),steel,bx+w*.19,yy,escapeSide);
        for(const edge of [-1.08,1.08])
          add(new THREE.BoxGeometry(.03,.8,.03),steel,bx+w*.19+edge,yy+.42,escapeSide-.28);
      }
      add(new THREE.BoxGeometry(w+.3,.23,d+.3),stone,bx,top+.05,bz);
    }
  }
  // Perfil reconocible: torre escalonada con corona y aguja iluminada.
  function landmark(x,z,spireHeight,accent){
    const structure = new THREE.Group();structure.position.set(x,groundY,z);world.add(structure);
    const mat=fronts[2];const levels=[[17,spireHeight*.51,17,0],[13,spireHeight*.27,13,spireHeight*.51],[9,spireHeight*.15,9,spireHeight*.78]];
    for(const [w,h,d,start] of levels)add(facadeBox(w,h,d),[mat,mat,buildingRoof,buildingRoof,mat,mat],0,start+h/2,0,structure);
    const crown=new THREE.MeshStandardMaterial({color:accent,metalness:.78,roughness:.36});
    const y=spireHeight*.93;
    add(new THREE.CylinderGeometry(4.1,6.1,13,8),crown,0,y+6.5,0,structure);
    add(new THREE.ConeGeometry(2.0,11,12),crown,0,y+18.5,0,structure);
    add(new THREE.CylinderGeometry(.11,.17,15,8),warm,0,y+31,0,structure);
    add(new THREE.SphereGeometry(.52,10,8),warm,0,y+39,0,structure);
  }
  landmark(61,-191,146,0x8a8c87);
  landmark(-75,-225,132,0x718999);
  // Cielo de ciudad: la propia ShaderMaterial del escenario sirve como fondo.

  // 3D REAL: automóviles con carrocería y faros instanciados.
  // Tráfico concentrado en los corredores que se ven desde los asientos.
  const vehicleCount=30;
  // Silueta de carrocería redondeada (cuerpo instanciado, geometría compartida).
  function roundedCarBody(){
    const shape=new THREE.Shape();
    const w=.775,h=1.625,r=.105;
    shape.moveTo(-w+r,-h);shape.lineTo(w-r,-h);shape.quadraticCurveTo(w,-h,w,-h+r);
    shape.lineTo(w,h-r);shape.quadraticCurveTo(w,h,w-r,h);
    shape.lineTo(-w+r,h);shape.quadraticCurveTo(-w,h,-w,h-r);
    shape.lineTo(-w,-h+r);shape.quadraticCurveTo(-w,-h,-w+r,-h);
    const g=new THREE.ExtrudeGeometry(shape,{depth:.62,bevelEnabled:true,bevelSize:.045,bevelThickness:.055,bevelSegments:2,steps:1});
    g.rotateX(-Math.PI/2);g.translate(0,-.31,0);
    return g;
  }
  function carCabin(){
    const v=[[-.64,-.21,-.8],[.64,-.21,-.8],[.64,-.21,.8],[-.64,-.21,.8],
             [-.51,.27,-.53],[.51,.27,-.53],[.51,.27,.47],[-.51,.27,.47]];
    const inds=[0,1,5,0,5,4,1,2,6,1,6,5,2,3,7,2,7,6,3,0,4,3,4,7,4,5,6,4,6,7,0,3,2,0,2,1];
    const geo=new THREE.BufferGeometry(),pos=[];
    for(const j of inds)pos.push(...v[j]);
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.computeVertexNormals();return geo;
  }
  const body=new THREE.InstancedMesh(roundedCarBody(),new THREE.MeshStandardMaterial({color:0xffffff,roughness:.3,metalness:.36}),vehicleCount);
  const cabin=new THREE.InstancedMesh(carCabin(),new THREE.MeshPhysicalMaterial({color:0x172535,roughness:.16,metalness:.18,clearcoat:.85,clearcoatRoughness:.1,side:THREE.DoubleSide}),vehicleCount);
  const headlights=new THREE.InstancedMesh(new THREE.BoxGeometry(.18,.18,.13),white,vehicleCount*2);
  const taillights=new THREE.InstancedMesh(new THREE.BoxGeometry(.18,.15,.13),red,vehicleCount*2);
  for(const m of [body,cabin,headlights,taillights]){m.frustumCulled=false;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);world.add(m);}
  const vehicleColors=[0x404a54,0x3b3e45,0x977e4e,0x667887,0x2d3643,0x7b8086];
  const vehicleRoutes=[
    {alongX:true,axis:-16},{alongX:true,axis:16},
    {alongX:false,axis:-16},{alongX:false,axis:16},
    {alongX:true,axis:-48},{alongX:false,axis:48}
  ];
  const vehicles=Array.from({length:vehicleCount},(_,i)=>{
    body.setColorAt(i,new THREE.Color(vehicleColors[i%vehicleColors.length]));
    const route=vehicleRoutes[i%vehicleRoutes.length];
    return {alongX:route.alongX,route:route.axis+(i%2?1.55:-1.55),
      phase:random(),speed:rand(7.5,13),reverse:i%2===0,extent:i%6<4?105:125};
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
  const pedestrianCount=24;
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
  const pedestrians=Array.from({length:pedestrianCount},(_,i)=>{
    coats.setColorAt(i,new THREE.Color(pedColors[i%pedColors.length]));
    const selected=[{alongX:true,axis:-16},{alongX:true,axis:16},
      {alongX:false,axis:-16},{alongX:false,axis:16}][i%4];
    return {alongX:selected.alongX,lane:selected.axis+(i%2?4.72:-4.72),
      phase:random(),speed:rand(.7,1.35),reverse:i%3===0,extent:85};
  });
  coats.instanceColor.needsUpdate=true;
  let lastTick=0;
  const stats={buildings:buildingCount,vehicles:vehicleCount,pedestrians:pedestrianCount};
  function update(milliseconds){
    if(!world.visible||milliseconds-lastTick<40)return;
    lastTick=milliseconds;
    const sec=milliseconds*.001;
    for(let i=0;i<vehicleCount;i++){
      const v=vehicles[i],u=(sec*v.speed/(v.extent*2)+v.phase)%1;
      const along=(u-.5)*v.extent*2*(v.reverse?-1:1);
      const x=v.alongX?along:v.route,z=v.alongX?v.route:along;
      const rot=v.alongX?(v.reverse?-Math.PI/2:Math.PI/2):(v.reverse?Math.PI:0);
      const py=groundY+.5;
      placeInstance(body,i,x,py,z,rot);
      placeInstance(roadGlow,i,x,groundY+.17,z,rot);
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
          placeInstance(tires,4*i+2*s+axle,wheelPoint[0],groundY+.32,wheelPoint[1],rot);
        }
      }
    }
    for(const inst of [body,cabin,headlights,taillights,tires,roadGlow])inst.instanceMatrix.needsUpdate=true;
    for(let i=0;i<pedestrianCount;i++){
      const p=pedestrians[i],u=(sec*p.speed/(p.extent*2)+p.phase)%1;
      const distance=(u-.5)*2*p.extent*(p.reverse?-1:1);
      const x=p.alongX?distance:p.lane,z=p.alongX?p.lane:distance;
      const bob=Math.sin(sec*8+i*1.7)*.045;
      const yaw=p.alongX?Math.PI/2:0;
      placeInstance(coats,i,x,groundY+1.09+bob,z,yaw);
      placeInstance(heads,i,x,groundY+1.77+bob,z,yaw);
      for(let side=0;side<2;side++){
        const swing=Math.sin(sec*p.speed*5+i*.81+(side?Math.PI:0))*.18;
        place.position.set(x+(p.alongX?swing:(side?-.13:.13)),groundY+.35+bob,
          z+(p.alongX?(side?-.13:.13):swing));
        place.rotation.set(p.alongX?swing*.38:swing*.38,yaw,0);
        place.scale.set(1,1,1);place.updateMatrix();legs.setMatrixAt(2*i+side,place.matrix);
        const dx=side?-.25:.25;
        place.position.set(x+(p.alongX?0:dx),groundY+1.06+bob,z+(p.alongX?dx:0));
        place.rotation.set(swing*.45,yaw,0);place.updateMatrix();arms.setMatrixAt(2*i+side,place.matrix);
      }
    }
    coats.instanceMatrix.needsUpdate=true;heads.instanceMatrix.needsUpdate=true;legs.instanceMatrix.needsUpdate=true;arms.instanceMatrix.needsUpdate=true;
  }
  // Inicializar matrices antes de dibujar la primera vez.
  world.visible=true;update(100);world.visible=false;
  return {group:world,update,stats};
}
