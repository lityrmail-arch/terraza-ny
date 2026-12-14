/* Infraestructura propia 5.3. Coordenadas en metros de la escena comprimida.
   Puente inspirado en los dos portales góticos, cuatro cables y celosías del
   Brooklyn Bridge; ferris inspirados en catamaranes de pasajeros del East River. */
export function createInfrastructure(THREE,world,{add,textured,asphaltBox,roadMat,groundY,warm,steel}){
 const v=(x,y,z)=>new THREE.Vector3(x,y,z);
 const solid=(color,roughness=.72,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
 const pbr=(name,rx=1,ry=1)=>{const map=textured(name+'-color-53.webp',rx,ry),normalMap=textured(name+'-normal-53.webp',rx,ry),roughnessMap=textured(name+'-orm-53.webp',rx,ry);normalMap.colorSpace=roughnessMap.colorSpace=THREE.NoColorSpace;return {map,normalMap,roughnessMap};};
 const glow=color=>new THREE.MeshBasicMaterial({color,toneMapped:false});
 const geo=(p,uv,ix)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g;};
 // Batch bars with real orientation and length, so stays and trusses use only a few draws.
 function bars(parent,segments,mat,thick=.05){
  const batch=new THREE.InstancedMesh(new THREE.CylinderGeometry(thick,thick,1,6),mat,segments.length),o=new THREE.Object3D(),up=v(0,1,0);
  segments.forEach(([a,b],i)=>{const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],length=Math.hypot(dx,dy,dz);o.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);o.quaternion.setFromUnitVectors(up,v(dx/length,dy/length,dz/length));o.scale.set(1,length,1);o.updateMatrix();batch.setMatrixAt(i,o.matrix);});
  batch.instanceMatrix.needsUpdate=true;batch.frustumCulled=true;batch.computeBoundingSphere();parent.add(batch);return batch;
 }
 function boxes(parent,items,mat){if(!items.length)return;const batch=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),mat,items.length),o=new THREE.Object3D();for(let i=0;i<items.length;i++){const [x,y,z,w,h,d]=items[i];o.position.set(x,y,z);o.scale.set(w,h,d);o.updateMatrix();batch.setMatrixAt(i,o.matrix);}batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();parent.add(batch);return batch;}
 const deckY=groundY+13.5,from=[58,-61],to=[183,-216],L=Math.hypot(to[0]-from[0],to[1]-from[1]),half=L/2;
 const bridge=new THREE.Group();bridge.name='Brooklyn Bridge · piedra, portales góticos y cuatro cables';bridge.position.set((from[0]+to[0])/2,0,(from[1]+to[1])/2);bridge.rotation.y=Math.atan2(from[1]-to[1],to[0]-from[0]);world.add(bridge);
 const b=(g,m,x,y,z)=>add(g,m,x,y,z,bridge);
 const granite=textured('granito-51.webp'),graniteN=textured('granito-normal-51.webp'),graniteR=textured('granito-rugosidad-51.webp');graniteN.colorSpace=graniteR.colorSpace=THREE.NoColorSpace;
 const masonry=new THREE.MeshStandardMaterial({map:granite,normalMap:graniteN,roughnessMap:graniteR,normalScale:new THREE.Vector2(.45,.45),color:0xc5b5a2,roughness:.88});
 // Separate material without tile distortion for small cornices; stone pattern on tower uses metre UV.
 const coping=new THREE.MeshStandardMaterial({map:granite,normalMap:graniteN,roughnessMap:graniteR,normalScale:new THREE.Vector2(.24,.24),color:0xa99a87,roughness:1});
 const bridgeSteel=pbr('acero'),metal=new THREE.MeshStandardMaterial({...bridgeSteel,color:0xb7b3a8,normalScale:new THREE.Vector2(.18,.18),roughness:.88,metalness:.5}),dark=solid(0x373b40,.82,.22),walk=new THREE.MeshStandardMaterial({...pbr('madera'),color:0xc0ae96,normalScale:new THREE.Vector2(.27,.27),roughness:1}),paint=solid(0xb1ac9c,.9);
 function towerGeo(){
  const s=new THREE.Shape();s.moveTo(-7.8,0);s.lineTo(7.8,0);s.lineTo(7.8,30);s.lineTo(-7.8,30);s.lineTo(-7.8,0);
  // True holes through the stone volume. Lancet arch with circular two-centre curves.
  for(const center of [-3.65,3.65]){const a=new THREE.Path(),r=2.76,base=15.9,top=25.4;
   a.moveTo(center-r,.54);a.lineTo(center-r,base);a.quadraticCurveTo(center-r,base+5.7,center,top);a.quadraticCurveTo(center+r,base+5.7,center+r,base);a.lineTo(center+r,.54);a.lineTo(center-r,.54);s.holes.push(a);}
  const g=new THREE.ExtrudeGeometry(s,{depth:4.2,steps:1,bevelEnabled:false,curveSegments:24});
  const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/4,uv.getY(i)/4);uv.needsUpdate=true;
  g.rotateY(Math.PI/2);g.translate(-2.1,0,0);return g;
 }
 const towerXs=[-half*.48,half*.48],tgeo=towerGeo(),stoneBase=[];
 // Same deck height and approach alignment as traffic. Two lanes and a raised promenade.
 b(new THREE.BoxGeometry(L,.34,12.6),dark,0,deckY+.54,0);
 b(asphaltBox(L,.035,12.2),roadMat,0,deckY+.743,0);
 b(asphaltBox(L,.25,1.6),walk,0,deckY+.89,0);
 const deckItems=[],truss=[],rail=[],stays=[],suspenders=[],lights=[],joints=[],bolts=[];
 for(let x=-half+1;x<half-1;x+=3.6){
  deckItems.push([x,deckY-.58,0,.16,.27,12.8]);
  for(const z of [-6.05,6.05]){joints.push([x,deckY-.20,z,.28,.85,.14]);for(const dx of [-.09,.09])for(const dy of [-.24,.24])bolts.push([x+dx,deckY-.20+dy,z+Math.sign(z)*.083,.065,.065,.065]);}
  for(const z of [-6.05,6.05]){truss.push([[x,deckY-.70,z],[Math.min(x+3.6,half),deckY+.32,z]],[[x,deckY+.32,z],[Math.min(x+3.6,half),deckY-.70,z]]);rail.push([[x,deckY+.72,z],[x,deckY+1.76,z]]);}
  for(const z of [-.86,.86])rail.push([[x,deckY+.95,z],[x,deckY+1.8,z]]);
 }
 for(const z of [-6.1,6.1]){b(new THREE.BoxGeometry(L,.16,.20),dark,0,deckY-.72,z);b(new THREE.BoxGeometry(L,.12,.16),metal,0,deckY+1.76,z);b(new THREE.BoxGeometry(L,.012,.09),paint,0,deckY+.766,z*.89);}
 for(const z of [-.86,.86])b(new THREE.BoxGeometry(L,.07,.07),metal,0,deckY+1.8,z);
 boxes(bridge,deckItems,dark);boxes(bridge,joints,metal);boxes(bridge,bolts,dark);bars(bridge,truss,metal,.064);bars(bridge,rail,metal,.034);
 for(const tx of towerXs){
  b(tgeo,masonry,tx,deckY,0);
  b(new THREE.BoxGeometry(5.4,deckY-groundY+.25,16.1),masonry,tx,(deckY+groundY)/2,0);
  for(const z of [-7.0,0,7.0]){
   for(const x of [-2.25,2.25])b(new THREE.BoxGeometry(.50,26.9,z===0?1.25:1.55),coping,tx+x,deckY+13.7,z);
   b(new THREE.BoxGeometry(5.2,.55,z===0?2.0:2.7),coping,tx,deckY+30.27,z);
   b(new THREE.BoxGeometry(4.8,.34,z===0?1.65:2.25),coping,tx,deckY+30.72,z);
  }
  for(const y of [26.1,29.5])b(new THREE.BoxGeometry(4.55,.24,15.85),coping,tx,deckY+y,0);
  // Stone archivolts drawn as a continuous band along each of the two arch contours.
  for(const zc of [-3.65,3.65])for(const sign of [-1,1])for(const face of [-1,1]){
   const P=[],U=[],I=[];for(let k=0;k<=28;k++){const t=k/28,zz=zc+sign*2.76*(1-t*t),yy=deckY+15.9+11.4*t-1.9*t*t;for(const edge of [0,1]){P.push(tx+face*2.15,yy+edge*.26,zz+sign*edge*.34);U.push(t*4,edge*.2);}}
   for(let k=0;k<28;k++){const a=k*2;I.push(a,a+2,a+1,a+1,a+2,a+3);}const band=geo(P,U,I);const archMat=new THREE.MeshStandardMaterial({map:granite,color:0xd0bfa9,roughness:.93,side:THREE.DoubleSide});b(band,archMat,0,0,0);
  }
 }
 // Four main cables, separate vertical suspenders, diagonal stays fanning from tower tops.
 function cableH(x){const ax=Math.abs(x),span=towerXs[1];return ax<=span?deckY+7.1+23.4*(ax/span)**2:deckY+4.4+26.1*((half-ax)/(half-span))**2;}
 for(const z of [-6.0,-1.35,1.35,6.0]){
  const pts=[];for(let k=0;k<=160;k++){const x=-half+L*k/160;pts.push(v(x,cableH(x),z));}
  b(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),180,.115,7,false),metal,0,0,0);
  for(let k=1;k<75;k++){const x=-half+L*k/75;suspenders.push([[x,deckY+1,z],[x,cableH(x),z]]);}
  for(const tx of towerXs)for(const sign of [-1,1])for(let k=1;k<=11;k++){const x=tx+sign*k*3.3;if(Math.abs(x)>half-1)continue;stays.push([[tx,deckY+29.5,z],[x,deckY+1.05,z]]);}
 }
 bars(bridge,suspenders,metal,.025);bars(bridge,stays,metal,.032);
 // Discrete lights, not a continuous orange tube.
 for(let x=-half+2;x<half-2;x+=5.3)for(const z of [-6.15,6.15])lights.push([x,deckY+1.54,z,.22,.19,.20]);boxes(bridge,lights,glow(0xffd0a2));
 // Ferries: real curved hull surfaces using section lofts, double hulls, a glazed passenger saloon.
 const hullMap=textured('casco-pintado-51.webp');
 const aluminum=new THREE.MeshPhysicalMaterial({map:hullMap,color:0xe5e5de,roughness:.47,metalness:.15,clearcoat:.23});
 const deckPBR=pbr('cubierta',3,2);
 const navy=new THREE.MeshStandardMaterial({map:hullMap,color:0x344b61,roughness:.64,metalness:.14}),rubber=solid(0x161d23,.93),deck=new THREE.MeshStandardMaterial({...deckPBR,color:0xc1c5c4,normalScale:new THREE.Vector2(.24,.24),roughness:1}),trim=solid(0x32424e,.45,.35),glass= new THREE.MeshPhysicalMaterial({color:0x66848f,roughness:.23,metalness:.15,transparent:true,opacity:.64,depthWrite:false,side:THREE.DoubleSide});
 const cabinLight= new THREE.MeshStandardMaterial({color:0xc9b991,emissive:0xffcb84,emissiveIntensity:.62,roughness:.9});
 function hull(){
  const stations=[[-12.0,.66,.03],[-11.5,.93,-.50],[-10,1.24,-.83],[-7,1.38,-.93],[-2,1.4,-.99],[4,1.34,-.93],[8,1.06,-.65],[10.3,.73,-.32],[11.8,.32,.19],[12.5,.065,.53]];
  const p=[],uv=[],ix=[],M=10;for(let k=0;k<stations.length;k++){const [x,w,bottom]=stations[k];for(let j=0;j<=M;j++){const theta=j/M*Math.PI;const z=w*Math.cos(theta),y=1.30-(1.30-bottom)*Math.sin(theta);p.push(x,y,z);uv.push((x+12)/5,j/M);}}
  for(let k=0;k<stations.length-1;k++)for(let j=0;j<M;j++){const a=k*(M+1)+j,c=a+M+1;ix.push(a,a+1,c,a+1,c+1,c);}
  // Close deck and end sections; the top is additionally covered by the passenger platform.
  for(let k=0;k<stations.length-1;k++){const a=k*(M+1),c=a+M+1;ix.push(a,c,a+M,a+M,c,c+M);}for(const k of [0,stations.length-1]){const a=k*(M+1);for(let j=1;j<M;j++){if(k===0)ix.push(a,a+j+1,a+j);else ix.push(a,a+j,a+j+1);}}
  return geo(p,uv,ix);
 }
 const hullGeo=hull(),boats=[];
 for(let n=0;n<2;n++){
  const g=new THREE.Group();g.name=n?'Ferri ribera este · catamarán':'Ferri East River · catamarán';world.add(g);boats.push(g);const f=(ge,m,x,y,z)=>add(ge,m,x,y,z,g);
  for(const z of [-2.14,2.14])f(hullGeo,navy,0,0,z);
  // Sculpted bow deck, white superstructure and roof with rounded corners.
  function platform(w,length,height,xx,yy,mat){const s=new THREE.Shape(),a=length/2,b=w/2,r=Math.min(.9,b*.55);s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r);s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);const ge=new THREE.ExtrudeGeometry(s,{depth:height,bevelEnabled:false,curveSegments:10});ge.rotateX(-Math.PI/2);return f(ge,mat,xx,yy,0);}
  platform(7.03,24.7,.30,0,1.12,aluminum);platform(6.65,19.5,.17,-.85,1.42,deck);
  platform(6.35,17.5,.23,-1.1,1.55,aluminum);platform(6.52,18.5,.23,-1.1,3.72,aluminum);
  platform(6.66,19.0,.10,-1.1,3.95,navy);platform(5.90,14.2,.13,-2.2,4.07,deck);
  // Inner cabin wall and illuminated glass strip: mullions separate true panes.
  // Interior visible through glass: seats, aisle, ceiling strips, not a glowing solid cube.
  const seats=[],seatBacks=[],ceiling=[];
  for(let k=0;k<10;k++){const x=-8.3+k*1.49;for(const z of [-2.14,-1.35,1.35,2.14]){
   seats.push([x,2.03,z,.52,.15,.57]);seatBacks.push([x-.24,2.28,z,.11,.65,.56]);
  }}
  for(let k=0;k<8;k++)for(const z of [-1.2,1.2])ceiling.push([-8.0+k*2.0,3.68,z,1.25,.035,.22]);
  boxes(g,seats,navy);boxes(g,seatBacks,navy);boxes(g,ceiling,cabinLight);
  f(new THREE.BoxGeometry(16.6,.08,5.75),deck,-1.1,1.80,0);
  const mullions=[],panes=[],railSeg=[],upperRail=[],vents=[],stripe=[];
  for(const z of [-3.03,3.03]){
   for(let k=0;k<12;k++){const x=-8.55+k*1.36;panes.push([x,2.82,z,1.17,1.18,.045]);mullions.push([x-.66,2.82,z,.12,1.45,.10]);}
   stripe.push([-1.0,1.91,z,17.4,.24,.10]);stripe.push([-1.0,3.52,z,17.4,.22,.10]);
   for(let k=0;k<20;k++){const x=-10.9+k*1.14;railSeg.push([[x,1.49,z*1.10],[x,2.35,z*1.10]]);if(k<19)railSeg.push([[x,2.35,z*1.10],[x+1.14,2.35,z*1.10]]);}
   for(let k=0;k<13;k++){const x=-8.8+k*1.08;upperRail.push([[x,4.20,z*.90],[x,5.06,z*.90]]);if(k<12)upperRail.push([[x,5.06,z*.90],[x+1.08,5.06,z*.90]]);}
   for(let k=0;k<3;k++){const x=-8.2+k*5.9;const ring=f(new THREE.TorusGeometry(.31,.075,8,20),solid(0xc96133,.8),x,2.15,z*1.11);ring.rotation.y=0;vents.push([x,1.35,z*1.12,.20,.55,.17]);}
  }
  boxes(g,panes,glass);boxes(g,mullions,aluminum);boxes(g,stripe,navy);boxes(g,vents,rubber);bars(g,railSeg,trim,.032);bars(g,upperRail,trim,.032);
  // End walls and sliding doors. The pilothouse is forward, with a sloped front windshield.
  for(const x of [-9.85,7.65]){
   // True window openings: avoid opaque wall behind the glass.
   f(new THREE.BoxGeometry(.13,.42,6.02),aluminum,x,1.99,0);
   f(new THREE.BoxGeometry(.13,.28,6.02),aluminum,x,3.58,0);
   for(const z of [-2.66,-.825,.825,2.66])f(new THREE.BoxGeometry(.13,1.29,z===-2.66||z===2.66?.70:.32),aluminum,x,2.82,z);
   for(const z of [-1.65,0,1.65])f(new THREE.BoxGeometry(.09,1.21,1.33),glass,x,2.82,z);
  }
  const cleats=[],fenders=[];for(const z of [-3.35,3.35])for(const x of [-10.7,-4.8,4.8,10.4]){cleats.push([x,1.57,z,.32,.13,.16]);fenders.push([x,1.04,z,.42,.26,.17]);}
  boxes(g,cleats,trim);boxes(g,fenders,rubber);
  const pilot=new THREE.Group();g.add(pilot);pilot.position.set(4.65,4.08,0);
  add(new THREE.BoxGeometry(3.65,.38,4.7),aluminum,0,.18,0,pilot);
  add(new THREE.BoxGeometry(.13,1.24,4.55),aluminum,-1.78,.97,0,pilot);
  add(new THREE.BoxGeometry(.78,.63,4.15),trim,1.18,.53,0,pilot);
  for(const z of [-1.2,0,1.2])add(new THREE.BoxGeometry(.28,.035,.47),cabinLight,1.30,.86,z,pilot);
  const wind=add(new THREE.BoxGeometry(.08,1.32,4.66),glass,1.85,1.04,0,pilot);wind.rotation.z=.16;
  for(const z of [-2.28,-.76,.76,2.28]){const m=add(new THREE.BoxGeometry(.10,1.40,.12),trim,1.90,1.04,z,pilot);m.rotation.z=.16;}
  for(const z of [-2.30,2.30])add(new THREE.BoxGeometry(3.45,.94,.09),glass,0,1.02,z,pilot);
  add(new THREE.BoxGeometry(4.05,.19,4.96),aluminum,0,1.70,0,pilot);
  for(const z of [-1.8,1.8]){f(new THREE.BoxGeometry(1.3,.83,.85),navy,-6.55,4.55,z);for(let k=0;k<4;k++)f(new THREE.BoxGeometry(.92,.06,.018),trim,-6.55,4.38+k*.13,z+.44);}
  f(new THREE.CylinderGeometry(.055,.10,1.6,10),trim,4.4,6.7,0);f(new THREE.BoxGeometry(1.38,.095,.22),aluminum,4.4,7.46,0);
  f(new THREE.SphereGeometry(.095,8,6),glow(0xff4536),6.20,4.45,-3.22);f(new THREE.SphereGeometry(.095,8,6),glow(0x53e797),6.20,4.45,3.22);f(new THREE.SphereGeometry(.12,8,6),glow(0xfff1d5),4.4,7.57,0);f(new THREE.SphereGeometry(.10,8,6),glow(0xffe6bd),-11.9,2.1,0);
 }
 return {bridge,deckY,boats,bridgeLength:L,towerCount:2,stayCount:stays.length,suspenderCount:suspenders.length,ferryLength:24.7};
}
