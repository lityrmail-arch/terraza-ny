/* Terraza NY · ambiente alternativo completamente 3D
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
  const roadMat = new THREE.MeshBasicMaterial({color:0x171d27});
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
  const floor=add(new THREE.BoxGeometry(9.1,.18,7.5),new THREE.MeshStandardMaterial({map:floorTexture,roughness:.89}),0,-.14,0,roof);
  // Base de la torre bajo la terraza, fachada y cornisas.
  add(new THREE.BoxGeometry(9.0,27,7.4),wall,0,-13.65,0,roof);
  add(new THREE.BoxGeometry(9.3,.25,7.7),steel,0,-.28,0,roof);
  const glassMat=new THREE.MeshPhysicalMaterial({color:0xb8dbe7,transparent:true,opacity:.09,metalness:0,roughness:.11,depthWrite:false,side:THREE.DoubleSide});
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
  add(new THREE.PlaneGeometry(550,550),roadMat,0,groundY,0).rotation.x=-Math.PI/2;
  const streetCenters=[];
  for(let c=-240;c<=240;c+=32)streetCenters.push(c);
  for(const c of streetCenters){
    add(new THREE.BoxGeometry(6.7,.04,500),roadMat,c,groundY+.03,0);
    add(new THREE.BoxGeometry(500,.04,6.7),roadMat,0,groundY+.03,c);
  }
  // Señalización discontinua como una única malla instanciada.
  const marks=[];
  for(let x=-240;x<=240;x+=32)for(let z=-235;z<235;z+=12){marks.push([x,z,false]);marks.push([z,x,true]);}
  const dashGeo=new THREE.BoxGeometry(.08,.012,4.0);
  const dashMesh=new THREE.InstancedMesh(dashGeo,laneMat,marks.length);dashMesh.frustumCulled=false;world.add(dashMesh);
  const temp=new THREE.Object3D();marks.forEach(([x,z,rot],i)=>{temp.position.set(x,groundY+.075,z);temp.rotation.set(0,rot?Math.PI/2:0,0);temp.scale.set(1,1,1);temp.updateMatrix();dashMesh.setMatrixAt(i,temp.matrix);});
  dashMesh.instanceMatrix.needsUpdate=true;

  // Tejido de fachadas, con UV que repiten ventanas según metros reales.
  const palettes=[
    ['#1f2734','#e5b771','#8097a6'],['#302b2f','#ffcb8c','#708698'],
    ['#232f39','#e6bb8c','#78a1b9'],['#39312d','#efc38d','#8092a2']
  ];
  function facadeMaterial(index){
    const [base,light,cold]=palettes[index];
    const c=document.createElement('canvas');c.width=256;c.height=384;
    const ctx=c.getContext('2d');ctx.fillStyle=base;ctx.fillRect(0,0,c.width,c.height);
    for(let yy=0;yy<6;yy++)for(let xx=0;xx<4;xx++){
      const x=xx*64,y=yy*64;ctx.fillStyle='rgba(0,0,0,.33)';ctx.fillRect(x+8,y+7,48,47);
      ctx.fillStyle=random()>.47?light:random()>.62?cold:'#1a2834';
      ctx.globalAlpha=random()>.2?rand(.65,1):.17;ctx.fillRect(x+12,y+11,40,38);ctx.globalAlpha=1;
      ctx.fillStyle='rgba(25,34,44,.82)';ctx.fillRect(x+31,y+11,2,38);ctx.fillRect(x+12,y+28,40,2);
      ctx.fillStyle='rgba(255,255,230,.10)';ctx.fillRect(x+12,y+11,2,38);
      ctx.fillStyle='rgba(10,14,20,.23)';ctx.fillRect(x,y+59,64,5);
    }
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
    t.wrapS=t.wrapT=THREE.RepeatWrapping;
    t.anisotropy=4;
    return new THREE.MeshBasicMaterial({map:t,toneMapped:false});
  }
  const fronts=Array.from({length:4},(_,i)=>facadeMaterial(i));
  function facadeBox(w,h,d){
    const geo=new THREE.BoxGeometry(w,h,d);
    const uv=geo.attributes.uv;
    for(let face=0;face<6;face++){
      const uvX=face<2?d/8.5:face<4?w/8.5:w/8.5;
      const uvY=face<2?h/18:face<4?d/18:h/18;
      for(let i=0;i<4;i++){const idx=face*4+i;uv.setXY(idx,uv.getX(idx)*uvX,uv.getY(idx)*uvY);}
    }
    uv.needsUpdate=true;return geo;
  }
  let buildingCount=0;
  for(let x=-224;x<=224;x+=32)for(let z=-224;z<=224;z+=32){
    if(Math.abs(x)<18&&Math.abs(z)<26)continue;
    if(Math.abs(x)<20&&z<0&&z>-100)continue; // corredor de vistas hacia Manhattan
    if(random()>.91)continue;
    const w=rand(18.6,24.8),d=rand(18.0,24.9);
    const dist=Math.hypot(x,z);
    let h=rand(26,64)+(dist>110?rand(0,62):0);
    if(dist<60)h*=.62;
    if(random()>.92)h+=rand(30,85);
    const b=add(facadeBox(w,h,d),fronts[buildingCount%4],x+rand(-1.8,1.8),groundY+h/2,z+rand(-1.6,1.6));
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
  }
  // Perfil reconocible: torre escalonada con corona y aguja iluminada.
  function landmark(x,z,spireHeight,accent){
    const structure = new THREE.Group();structure.position.set(x,groundY,z);world.add(structure);
    const mat=fronts[2];const levels=[[17,spireHeight*.51,17,0],[13,spireHeight*.27,13,spireHeight*.51],[9,spireHeight*.15,9,spireHeight*.78]];
    for(const [w,h,d,start] of levels)add(facadeBox(w,h,d),mat,0,start+h/2,0,structure);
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
  const vehicleCount=64;
  const body=new THREE.InstancedMesh(new THREE.BoxGeometry(1.55,.62,3.25),new THREE.MeshStandardMaterial({color:0xffffff,roughness:.42,metalness:.22}),vehicleCount);
  const cabin=new THREE.InstancedMesh(new THREE.BoxGeometry(1.24,.42,1.62),new THREE.MeshStandardMaterial({color:0x243545,roughness:.26,metalness:.36}),vehicleCount);
  const headlights=new THREE.InstancedMesh(new THREE.BoxGeometry(.18,.18,.13),white,vehicleCount*2);
  const taillights=new THREE.InstancedMesh(new THREE.BoxGeometry(.18,.15,.13),red,vehicleCount*2);
  for(const m of [body,cabin,headlights,taillights]){m.frustumCulled=false;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);world.add(m);}
  const vehicleColors=[0x404a54,0x3b3e45,0x977e4e,0x667887,0x2d3643,0x7b8086];
  const vehicles=Array.from({length:vehicleCount},(_,i)=>{
    body.setColorAt(i,new THREE.Color(vehicleColors[i%vehicleColors.length]));
    const alongX=i%3===0;
    return {alongX,route:(-6+((i*7)%13))*32+(i%2?1.8:-1.8),phase:random(),speed:rand(6.5,16),reverse:i%2===0};
  });
  body.instanceColor.needsUpdate=true;
  const place=new THREE.Object3D();
  const tmpVec=new THREE.Vector3();
  function placeInstance(inst,i,x,y,z,ang){
    place.position.set(x,y,z);place.rotation.set(0,ang,0);place.scale.set(1,1,1);place.updateMatrix();inst.setMatrixAt(i,place.matrix);
  }
  // Siluetas humanas caminando en aceras lejanas. Tamaño real, sin sprites.
  const pedestrianCount=58;
  const coats=new THREE.InstancedMesh(new THREE.CapsuleGeometry(.27,.72,4,6),new THREE.MeshStandardMaterial({color:0xa5aab6,roughness:.9}),pedestrianCount);
  const heads=new THREE.InstancedMesh(new THREE.SphereGeometry(.21,7,5),new THREE.MeshStandardMaterial({color:0xc59979,roughness:1}),pedestrianCount);
  coats.frustumCulled=heads.frustumCulled=false;
  coats.instanceMatrix.setUsage(THREE.DynamicDrawUsage);heads.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  world.add(coats,heads);
  const pedColors=[0x242d3d,0x655449,0x9a8c7d,0x46505a,0x384b4c,0x6e6370];
  const pedestrians=Array.from({length:pedestrianCount},(_,i)=>{
    coats.setColorAt(i,new THREE.Color(pedColors[i%pedColors.length]));
    return {alongX:i%2===0,lane:(-6+((i*5)%13))*32+(i%2?4.7:-4.7),phase:random(),speed:rand(.6,1.65),reverse:i%3===0};
  });
  coats.instanceColor.needsUpdate=true;
  let lastTick=0;
  const stats={buildings:buildingCount,vehicles:vehicleCount,pedestrians:pedestrianCount};
  function update(milliseconds){
    if(!world.visible||milliseconds-lastTick<40)return;
    lastTick=milliseconds;
    const sec=milliseconds*.001;
    for(let i=0;i<vehicleCount;i++){
      const v=vehicles[i],u=(sec*v.speed/470+v.phase)%1;
      const along=(u-.5)*470*(v.reverse?-1:1);
      const x=v.alongX?along:v.route,z=v.alongX?v.route:along;
      const rot=v.alongX?(v.reverse?-Math.PI/2:Math.PI/2):(v.reverse?Math.PI:0);
      const py=groundY+.5;
      placeInstance(body,i,x,py,z,rot);
      // La parte del techo y las lámparas se calculan respecto a la rotación.
      const si=Math.sin(rot),co=Math.cos(rot);
      const shift=(dz,dx=0)=>[x+dx*co+dz*si,z-dx*si+dz*co];
      const [cx,cz]=shift(-.23);placeInstance(cabin,i,cx,py+.48,cz,rot);
      for(let s=0;s<2;s++){
        const xx=s===0?-.52:.52;
        let q=shift(-1.64,xx);placeInstance(headlights,2*i+s,q[0],py+.05,q[1],rot);
        q=shift(1.64,xx);placeInstance(taillights,2*i+s,q[0],py+.05,q[1],rot);
      }
    }
    for(const inst of [body,cabin,headlights,taillights])inst.instanceMatrix.needsUpdate=true;
    for(let i=0;i<pedestrianCount;i++){
      const p=pedestrians[i],u=(sec*p.speed/470+p.phase)%1;
      const distance=(u-.5)*470*(p.reverse?-1:1);
      const x=p.alongX?distance:p.lane,z=p.alongX?p.lane:distance;
      const bob=Math.sin(sec*8+i*1.7)*.045;
      const yaw=p.alongX?Math.PI/2:0;
      placeInstance(coats,i,x,groundY+1.05+bob,z,yaw);
      placeInstance(heads,i,x,groundY+1.9+bob,z,yaw);
    }
    coats.instanceMatrix.needsUpdate=true;heads.instanceMatrix.needsUpdate=true;
  }
  // Inicializar matrices antes de dibujar la primera vez.
  world.visible=true;update(100);world.visible=false;
  return {group:world,update,stats};
}
