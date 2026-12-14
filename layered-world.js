/* Terraza NY · Experimento A: profundidad multicapa WebXR.
   La imagen 4096 x 2048 se pinta en una esfera lejana. El suelo, la barandilla,
   fachadas a varias distancias y el tráfico son volúmenes independientes.
   No contiene ningun objeto de la aplicación Virtual Desktop. */
export function createLayeredWorld(THREE) {
  const group = new THREE.Group();
  group.name = 'A · Terraza con profundidad por capas';
  let seed=831275, random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
  const add=(g,m,x,y,z,p=group)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o;};
  const stone=new THREE.MeshStandardMaterial({color:0x5b5147,roughness:.91});
  const metal=new THREE.MeshStandardMaterial({color:0x666a6b,metalness:.74,roughness:.34});
  const glass=new THREE.MeshPhysicalMaterial({color:0xb4d8eb,metalness:0,roughness:.08,transparent:true,opacity:.09,depthWrite:false,side:THREE.DoubleSide});
  const warm=new THREE.MeshBasicMaterial({color:0xfbc48c,toneMapped:false});
  const dark=new THREE.MeshStandardMaterial({color:0x262b33,roughness:.92});
  // Superficie física a cota cero: la silla y mesa apoyan sobre la misma cubierta.
  const deck=add(new THREE.BoxGeometry(9.3,.16,7.5),stone,0,-.12,0);
  // Juntas de piedra de proporciones reales.
  const joint=new THREE.MeshBasicMaterial({color:0x4e4740});
  for(let z=-3.6;z<=3.6;z+=.75)add(new THREE.BoxGeometry(9.1,.003,.008),joint,0,-.036,z);
  for(let x=-4.5;x<=4.5;x+=1.15)add(new THREE.BoxGeometry(.008,.003,7.4),joint,x,-.035,0);
  // Barandilla RECTA y transparente, jamás dibujada de forma circular en la foto.
  for(const [horizontal,x,z,length] of [[true,0,-3.62,9.15],[true,0,3.62,9.15],[false,-4.48,0,7.3],[false,4.48,0,7.3]]){
    const bar=add(new THREE.BoxGeometry(horizontal?length:.016,1.08,horizontal?.016:length),glass,x,.57,z);bar.renderOrder=2;
    add(new THREE.BoxGeometry(horizontal?length:.035,.03,horizontal?.035:length),metal,x,1.11,z);
    add(new THREE.BoxGeometry(horizontal?length:.028,.024,horizontal?.028:length),metal,x,.08,z);
    const n=Math.ceil(length/2.3);for(let i=0;i<=n;i++){
      const t=-length/2+length*i/n;
      add(new THREE.BoxGeometry(.03,1.09,.03),metal,x+(horizontal?t:0),.57,z+(horizontal?0:t));
    }
  }
  // Iluminación de contorno prehorneada y balizas ligeras.
  for(const z of [-3.45,3.45])add(new THREE.BoxGeometry(8.9,.014,.025),warm,0,.02,z);
  for(const x of [-4.37,4.37])add(new THREE.BoxGeometry(.025,.014,6.95),warm,x,.02,0);
  // Vegetación ligera en el perímetro. No tapa las caras durante la entrevista.
  const potMat=new THREE.MeshStandardMaterial({color:0x3a3532,roughness:.8});
  const leafMats=[0x365842,0x2d4738,0x5b7454].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:.9}));
  const leafGeo=new THREE.SphereGeometry(.12,7,5);
  for(const [x,z] of [[-4,-2.9],[4,-2.9],[-4,2.9],[4,2.9]]){
    add(new THREE.CylinderGeometry(.30,.25,.55,10),potMat,x,.27,z);
    for(let j=0;j<9;j++){
      const phi=j*2.39996,v=add(leafGeo,leafMats[j%3],x+Math.cos(phi)*.18,.61+(j%4)*.085,z+Math.sin(phi)*.18);
      v.scale.set(.62,1.5,.3);v.rotation.set(Math.sin(phi)*.5,phi,Math.cos(phi)*.4);
    }
  }
  // Tres bandas de arquitectura realmente separadas: hay paralaje al mover la cabeza.
  let buildingCount=0;
  const styles=[0x39383d,0x333d47,0x4b3f3c,0x41454b];
  const lit=new THREE.MeshBasicMaterial({color:0xffc98b,toneMapped:false});
  const neutral=new THREE.MeshBasicMaterial({color:0x647789});
  const windowTransforms=[[],[]];
  const bGeo=new THREE.BoxGeometry(1,1,1);
  for(let depth=0;depth<3;depth++){
    const dist=[21,44,82][depth];
    const yy=[-24,-40,-63][depth];
    const count=[11,18,24][depth];
    for(let i=0;i<count;i++){
      const theta=-Math.PI+.15+(i+.4)*(2*Math.PI-.3)/count + (random()-.5)*.11;
      const x=Math.sin(theta)*dist,z=Math.cos(theta)*dist;
      if(Math.abs(x)<10 && z<-10 && depth===0)continue; // vista libre entre entrevistados y skyline
      const height=([21,44,67][depth])*(.7+random()*.62);
      const w=[6,9,12][depth]*(.65+random()*.7),d=w*(.7+random()*.6);
      const mat=new THREE.MeshStandardMaterial({color:styles[Math.floor(random()*styles.length)],roughness:.83});
      add(new THREE.BoxGeometry(w,height,d),mat,x,yy+height/2,z);
      const roof=add(new THREE.BoxGeometry(w+.2,.17,d+.2),dark,x,yy+height+.09,z);
      const cols=Math.min(13,Math.floor(w/1.1)), rows=Math.min(28,Math.floor(height/1.8));
      const pxw=w/(cols+1),pyh=height/(rows+1);
      // Agrupación por fachada, sin fuentes puntuales dinámicas.
      for(let side of [-1,1]) for(let cx=1;cx<=cols;cx++) for(let cy=1;cy<=rows;cy++){
        if(random()<.50)continue;
        windowTransforms[random()>.18?0:1].push([x+(cx-(cols+1)/2)*pxw,yy+cy*pyh,z+side*(d/2+.012),pxw*.49,pyh*.48,side===-1?Math.PI:0]);
      }
      buildingCount++;
    }
  }
  // Ventanas instanciadas: dos llamadas de dibujo incluso con miles de ventanas.
  for(let variant=0;variant<2;variant++){
    const entries=windowTransforms[variant],windows=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),variant===0?lit:neutral,entries.length);
    const temp=new THREE.Object3D();
    entries.forEach(([x,y,z,w,h,yaw],i)=>{temp.position.set(x,y,z);temp.scale.set(w,h,1);temp.rotation.set(0,yaw,0);temp.updateMatrix();windows.setMatrixAt(i,temp.matrix);});
    windows.instanceMatrix.needsUpdate=true;windows.frustumCulled=false;group.add(windows);
  }
  // Carreteras alejadas de la azotea, en la geometría real de la escena.
  const road=new THREE.MeshBasicMaterial({color:0x161a22});
  for(const z of [-20,-42])add(new THREE.BoxGeometry(110,.06,5.2),road,0,-24.1,z);
  const cars=[];
  const cargeo=new THREE.BoxGeometry(.52,.20,1.10);
  const colors=[0x9ca2ac,0x333942,0xb7a47a,0x6c7078];
  for(let i=0;i<28;i++){
    const c=add(cargeo,new THREE.MeshStandardMaterial({color:colors[i%4],roughness:.48}),0,-23.9,-20);
    const light=add(new THREE.BoxGeometry(.19,.07,.08),new THREE.MeshBasicMaterial({color:i%2?0xffe1a8:0xec4344}),0,.015,-.53,c);
    cars.push({c,speed:.7+i%5*.19,offset:i/28,lane:i%4});
  }
  const update=(t)=>{for(const {c,speed,offset,lane} of cars){const ph=((t*.00001*speed+offset)%1)*96-48;const sign=lane%2?1:-1;c.position.set(ph*sign,-23.9, lane<2?-20:-42);c.rotation.y=sign*Math.PI/2;}};
  return {group,update,stats:{buildings:buildingCount,vehicles:cars.length,pedestrians:0}};
}
