import assert from 'node:assert/strict';
import {selectModelIds,validateGLB,MODEL_BUDGET,assetSources} from '../../ambientes/brooklyn/modelos.js';
const candidates=Array.from({length:14},(_,id)=>({id,eligible:true,lod:0,distance:100-id*5}));
assert.deepEqual([...selectModelIds(candidates,new Set(),3)],[13,12,11]);
assert.equal(selectModelIds(candidates).size,8);
assert.deepEqual([...selectModelIds([{id:1,eligible:true,lod:0,distance:10},{id:2,eligible:true,lod:0,distance:11}],new Set([2]),1)],[2]);
assert.equal(selectModelIds([{id:1,eligible:false,lod:0,distance:1},{id:2,eligible:true,lod:2,distance:1},{id:3,eligible:true,lod:-1,distance:1}]).size,0);
assert.equal(MODEL_BUDGET.car,8);assert.equal(MODEL_BUDGET.person,8);
assert.equal(assetSources.car.file,'modelos/coches/sedan.glb');assert.equal(assetSources.person.file,'modelos/personas/sam.glb');
function glb(meta){let json=JSON.stringify(meta);json=json.padEnd(Math.ceil(json.length/4)*4,' ');const bytes=new TextEncoder().encode(json),data=new ArrayBuffer(20+bytes.length),v=new DataView(data);v.setUint32(0,0x46546c67,true);v.setUint32(4,2,true);v.setUint32(8,data.byteLength,true);v.setUint32(12,bytes.length,true);v.setUint32(16,0x4e4f534a,true);new Uint8Array(data,20).set(bytes);return data;}
const good=glb({asset:{version:'2.0'}});assert.equal(validateGLB(good),good);
assert.throws(()=>validateGLB(new ArrayBuffer(16)));
assert.throws(()=>validateGLB(glb({asset:{version:'2.0'},images:[{uri:'external.png'}]})),/autocontenido/);
const bad=glb({asset:{version:'2.0'}});new DataView(bad).setUint32(8,12,true);assert.throws(()=>validateGLB(bad),/Cabecera/);
console.log('Selección por distancia, presupuesto, histéresis y comprobación de GLB: 12 aserciones correctas.');
// Test local file handling and atomic replacement with an injected GLTFLoader mock.
import {createUrbanAssets,MAX_GLB_BYTES} from '../../ambientes/brooklyn/modelos.js';
let mode='good',releases=[];
class Vec{constructor(){this.x=0;this.y=0;this.z=0;}}
class Box{setFromObject(){return this;}getSize(){return {x:1,y:1,z:1};}}
const fakeScene={traverse(fn){fn({isMesh:mode!=='empty'});}};
const assets=await createUrbanAssets({Box3:Box,Vector3:Vec},{remove(){}},{autoLoad:false,getTools:async()=>({clone:s=>s,loader:{async parseAsync(){if(mode==='fail')throw Error('parse failure');if(mode==='wait')await new Promise(resolve=>releases.push(resolve));return {scene:fakeScene,animations:mode==='noanim'?[]:[{duration:1,name:'Walk'}]};}}})});
const file={size:good.byteLength,arrayBuffer:async()=>good};
assert.equal(await assets.importFile('car',file),true);
assert.equal(assets.status.car,'disponible (archivo local)');
mode='fail';await assert.rejects(assets.importFile('car',file),/parse failure/);assert.equal(assets.status.car,'disponible (modelo anterior)');
mode='noanim';await assert.rejects(assets.importFile('person',file),/clip/);
mode='empty';await assert.rejects(assets.importFile('car',file),/mallas/);
await assert.rejects(assets.importFile('car',{size:MAX_GLB_BYTES+1}),/95 MiB/);
mode='wait';const older=assets.importFile('car',file);await new Promise(resolve=>setImmediate(resolve));
mode='good';assert.equal(await assets.importFile('car',file),true);releases.shift()();assert.equal(await older,false);assert.equal(assets.status.car,'disponible (archivo local)');
console.log('Importación local simulada: modelo válido, rechazo de archivos, conservación del modelo anterior y carrera de cargas correctos.');
// Persistence contract: explicit opt-in, no server, saved model loaded first,
// no loss of active model on quota failure, deletion independent of active model.
const saved=new Map();
const store={async get(k){return saved.get(k);},async put(k,v){saved.set(k,v);},async remove(k){saved.delete(k);}};
const make=async(store,autoLoad=false)=>createUrbanAssets({Box3:Box,Vector3:Vec},{remove(){}},{store,autoLoad,getTools:async()=>({clone:s=>s,loader:{async parseAsync(){return {scene:fakeScene,animations:[{duration:1,name:'Walk'}]};}}})});
const first=await make(store);mode='good';
assert.equal(await first.importFile('car',{...file,name:'coche.glb'},{remember:true,front:'-Z'}),true);
assert.equal(saved.get('car').front,'-Z');assert.equal(saved.get('car').name,'coche.glb');assert.equal(saved.get('car').bytes,good);
assert.equal(await first.importFile('person',file),true);assert.equal(saved.has('person'),false);
await first.importFile('person',file,{remember:true});assert.equal(saved.has('person'),true);
const second=await make(store,true);await second.ready;
assert.equal(second.status.car,'disponible (guardado en navegador)');assert.equal(second.status.person,'disponible (guardado en navegador)');
await second.forgetSaved('car');assert.equal(saved.has('car'),false);assert.equal(second.status.car,'disponible (guardado en navegador)');
const failing=await make({...store,async put(){throw Error('quota');}});
assert.equal(await failing.importFile('car',file,{remember:true}),true);assert.equal(failing.status.car,'disponible (archivo local)');assert.match(failing.storageStatus.car,/quota/);
console.log('Persistencia simulada: consentimiento, recarga sin red, orientación, borrado y fallo de cuota correctos.');
import {modelOrientation} from '../../ambientes/brooklyn/modelos.js';
for(const [front,x,z] of [['+Z',0,1],['-Z',0,-1],['+X',1,0],['-X',-1,0]]){
 const o=modelOrientation(front),c=Math.cos(o.yaw),s=Math.sin(o.yaw);
 assert.ok(Math.abs(c*x+s*z)<1e-9);assert.ok(Math.abs(-s*x+c*z+1)<1e-9);
 assert.equal(o.lengthAxis,front.endsWith('X')?'x':'z');
}
console.log('Orientaciones +Z, -Z, +X, -X: frente y eje de longitud comprobados.');
