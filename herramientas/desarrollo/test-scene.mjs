// Instrumented mock of the Three.js construction API: validates app scene
// object creation and animation matrices without pretending to render WebGL.
import { createCityWorld } from '../../ambientes/brooklyn/ciudad.js';
let numMeshes=0, numInstances=0, drawCalls=0, materialId=0;
class Matrix4{constructor(){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];}copy(m){this.elements=m.elements.slice();return this;}}
class V {
  constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z;}
  set(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z;return this;}
  setXY(){} getX(){return 0;} getY(){return 0;}
  copy(v){this.x=v.x;this.y=v.y;this.z=v.z;return this;}
  add(v){this.x+=v.x;this.y+=v.y;this.z+=v.z;return this;}
  addScaledVector(v,n){this.x+=v.x*n;this.y+=v.y*n;this.z+=v.z*n;return this;}
  clone(){return new V(this.x,this.y,this.z);}
  normalize(){return this;}
  setFromUnitVectors(){return this;}
  multiplyScalar(){return this;}
}
class Geometry {
  constructor(...args){this.parameters={width:args[0],height:args[1],depth:args[2]};
    this.type=this.constructor.name;this.attributes={uv:new V()};
    this.index={array:new Uint16Array(36)};}
  rotateX(){return this;} rotateY(){return this;} rotateZ(){return this;}
  translate(){return this;} scale(){return this;} computeVertexNormals(){return this;}
  setAttribute(n,a){this.attributes[n]=a;return this;}
  getIndex(){return this.index;} setIndex(a){this.index={array:a};return this;}
  clearGroups(){return this;} addGroup(){return this;}
}
class O {
  constructor(){this.children=[];this.name='';this.visible=true;this.rotation=new V();this.position=new V();
    this.scale=new V(1,1,1);this.quaternion=new V();this.matrix=new Matrix4();this.renderOrder=0;this.isGroup=false;this.isMesh=false;this.isInstancedMesh=false;}
  add(...o){this.children.push(...o);return this;}
  remove(o){this.children.splice(this.children.indexOf(o),1);return this;}
  updateMatrix(){this.matrix.elements[12]=this.position.x;this.matrix.elements[13]=this.position.y;this.matrix.elements[14]=this.position.z;return this;}updateMatrixWorld(){return this;}
}
class Group extends O{constructor(){super();this.isGroup=true;}}
class Mesh extends O{constructor(g,m){super();this.geometry=g;this.material=m;this.isMesh=true;numMeshes++;}}
class InstancedMesh extends Mesh {
 constructor(g,m,count){super(g,m);this.count=count;this.capacity=count;this.matrices=Array.from({length:count},()=>new Matrix4());this.isInstancedMesh=true;this.instanceMatrix={needsUpdate:false,setUsage(){},clearUpdateRanges(){},addUpdateRange(){}};this.instanceColor=null;numInstances++;}
 setMatrixAt(i,m){if(i<0||i>=this.capacity)throw Error('InstancedMesh invalid index '+i+'/'+this.capacity);this.matrices[i].copy(m);}
 getMatrixAt(i,m){m.copy(this.matrices[i]);}
 setColorAt(i,c){if(i<0||i>=this.capacity)throw Error('setColorAt invalid index');if(!this.instanceColor)this.instanceColor={array:new Float32Array(this.capacity*3)};this.instanceColor.array.set(c.values,i*3);}
 getColorAt(i,c){c.fromArray(this.instanceColor.array,i*3);}
 computeBoundingSphere(){} dispose(){}
}
class Material{constructor(opts={}){Object.assign(this,opts);this.uuid="m"+(materialId++);this.transparent=!!opts.transparent;}}
class Texture{constructor(){this.repeat=new V(1,1);this.offset=new V();this.image={width:512,height:512};} }
class TextureLoader{load(url,onLoad){if(!existsSync(fileURLToPath(new URL(url))))throw Error('missing texture '+url);
 let t=new Texture();onLoad?.(t);return t;}}
class Color{constructor(hex=0xffffff){this.values=[(hex>>16&255)/255,(hex>>8&255)/255,(hex&255)/255];}set(){return this;}fromArray(a,i=0){this.values=Array.from(a.slice(i,i+3));return this;}}
class Shape{moveTo(){}lineTo(){}quadraticCurveTo(){} }
class CanvasCtx{
 constructor(){this.fillStyle='';this.strokeStyle='';}
 fillRect(){}strokeRect(){}clearRect(){}beginPath(){}moveTo(){}lineTo(){}stroke(){}fill(){}arc(){}ellipse(){}bezierCurveTo(){}save(){}restore(){}
 createRadialGradient(){return {addColorStop(){}};}createLinearGradient(){return {addColorStop(){}};}
}
globalThis.document={createElement(tag){if(tag==='canvas')return {width:512,height:512,getContext(){return new CanvasCtx();}};throw Error('unexpected element '+tag);}};
import {existsSync} from 'node:fs';import {fileURLToPath} from 'node:url';

const CT=new Proxy({}, {get(t,k){if(k==='Matrix4')return Matrix4;if(k==='Group')return Group;if(k==='Object3D')return O;if(k==='Mesh')return Mesh;if(k==='InstancedMesh')return InstancedMesh;
 if(k==='Points'||k==='Line'||k==='LineSegments')return Mesh;
 if(k==='TextureLoader')return TextureLoader;if(k==='CanvasTexture'||k==='DataTexture')return Texture;
 if(k==='Vector2'||k==='Vector3'||k==='Euler'||k==='Quaternion')return V;if(k==='Color')return Color;if(k==='Shape')return Shape;
 if(k==='Curve'||k==='CatmullRomCurve3')return Geometry;
 if(k==='BufferGeometry')return Geometry;
 if(k==='Float32BufferAttribute'||k==='BufferAttribute')return Geometry;
 if(String(k).includes('Material'))return Material;
 if(String(k).includes('Geometry'))return class extends Geometry{constructor(...args){super(...args);this.type=k;}};
 if(k==='SRGBColorSpace'||k==='NoColorSpace')return k;
 if(k==='DoubleSide'||k==='FrontSide'||k==='BackSide')return k;
 if(k==='DynamicDrawUsage'||k==='AdditiveBlending'||k==='RepeatWrapping')return k;
 throw Error('unknown THREE API '+String(k)); }});
const world=createCityWorld(CT);
if(!world||!world.group||!world.update||world.stats.buildings<110)throw Error('missing scene result');
world.group.visible=true;
for(let i=0;i<240;i++) world.update(200+i*13,i%2===0);
const names=[];function rec(g){if(g.name) names.push(g.name);for(const c of g.children)rec(c);}
rec(world.group);
if(!names.some(n=>n.includes('Pérgola')))throw Error('no rooftop lounge');
if(!names.some(n=>n.includes('Brooklyn Bridge')))throw Error('no bridge');
if(!names.some(n=>n.includes('Ferri')))throw Error('no ferries');
const all={...world.stats};if(all.visibleCars!==28||all.visiblePedestrians!==32)throw Error('full view lost actors');
world.update(4000,true,{level(){return -1}});const none={...world.stats};
if(none.visibleCars||none.visiblePedestrians||none.visibleDynamicInstances)throw Error('culled actors still drawn');
world.update(4013,true,{level(x){return x<0?0:-1}});const half={...world.stats};
if(!(half.visibleCars>0&&half.visibleCars<28&&half.visiblePedestrians>0&&half.visiblePedestrians<32))throw Error('bad partial view');
world.update(4026,true,{level(){return 2}});const far={...world.stats};
if(far.visibleCars!==28||far.visiblePedestrians!==32||far.visibleDynamicInstances>=all.visibleDynamicInstances)throw Error('LOD ineffective');
world.update(4039,true,{level(){return 0}});const restored={...world.stats};
if(restored.visibleDynamicInstances!==all.visibleDynamicInstances)throw Error('actors failed to return');
if(!(restored.sectorBatches>0))throw Error('static sectorization missing');
console.log(JSON.stringify({tests:{all:all.visibleDynamicInstances,none:none.visibleDynamicInstances,half:half.visibleDynamicInstances,far:far.visibleDynamicInstances,restored:restored.visibleDynamicInstances},halfCars:half.visibleCars,halfPeople:half.visiblePedestrians,staticSectors:restored.sectorBatches}));
console.log(JSON.stringify({success:true,stats:world.stats,sceneObjects:numMeshes,instancedMeshes:numInstances,namedObjects:names.slice(0,15)}));
world.update(4052,true,{level(x,y,z,r,near,far,boxes){if(boxes){if(boxes.length!==120)throw Error('missing blockers');return -2;}return 0;}});
if(world.stats.occludedCars!==28||world.stats.occludedPedestrians!==32||world.stats.visibleDynamicInstances!==0)throw Error('occlusion not wired');
world.update(4065,true,{level(){return 0}});
if(world.stats.visibleDynamicInstances!==all.visibleDynamicInstances)throw Error('occlusion restoration failed');
console.log('Occlusion interface integrated: 28 cars and 32 pedestrians hidden/restored in controlled mock.');
// Test the optional model substitution contract independently of GLTFLoader.
let seen=[];let calls=0;let poolCandidates;
world.setUrbanAssets({begin(candidates){calls++;seen=[];poolCandidates=candidates;},show(kind,id,lod,x,y,z,yaw,t,speed,scale){if(lod!==0||id!==3)return false;seen.push({kind,id,x,y,z,yaw,t,speed});return true;}});
world.update(4078,true,{level(){return 0}});
if(poolCandidates.car.length!==28||poolCandidates.person.length!==32||poolCandidates.car.some(a=>!Number.isFinite(a.distance)))throw Error('candidate list invalid');
if(calls!==1||world.stats.glbCars!==1||world.stats.glbPedestrians!==1||seen.length!==2||world.stats.visibleDynamicInstances>=all.visibleDynamicInstances)throw Error('GLB substitution failed');
if(seen.some(actor=>Object.values(actor).slice(2).some(v=>!Number.isFinite(v))))throw Error('bad transform');
world.update(4091,true,{level(){return -1}});
if(poolCandidates.car.length||poolCandidates.person.length||seen.length||world.stats.glbCars||world.stats.glbPedestrians||world.stats.visibleDynamicInstances)throw Error('GLB culling failed');
world.update(4104,true,{level(){return 2}});
if(seen.length||world.stats.visibleDynamicInstances!==far.visibleDynamicInstances)throw Error('GLB far fallback failed');
world.setUrbanAssets(null);world.update(4117,true,{level(){return 0}});
if(world.stats.visibleDynamicInstances!==all.visibleDynamicInstances)throw Error('GLB base fallback failed');
console.log('Optional asset substitution: near, invisible, far, fallback passed with fake model provider.');
