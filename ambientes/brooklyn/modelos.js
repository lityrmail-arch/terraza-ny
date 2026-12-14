import {createModelStore} from './almacen-modelos.js?v=490';
// Optional, independently loaded textured GLB assets. The base scene never waits.
export const assetSources={
 car:{file:'modelos/coches/sedan.glb',url:'https://cdn.mint.gg/owned-artifacts/f25096fa940b1ece067017b70fff6d9dff65aa610aabb08c3015b545d4a9c379',length:4.5,yaw:Math.PI},
 person:{file:'modelos/personas/sam.glb',url:'https://www.innerscene.com/api/library/relaxed-walk-sam-3d-person-animated-732f1206/download',height:1.78,yaw:Math.PI}
};
// Eight reusable slots per kind. Prioritise visible near actors, not arbitrary IDs.
export const MODEL_BUDGET={car:8,person:8};
export function selectModelIds(candidates,previous=new Set(),budget=8){
 return new Set((candidates||[]).filter(a=>a.eligible&&a.lod===0&&Number.isFinite(a.distance))
  .map(a=>({id:a.id,score:a.distance*(previous.has(a.id)?.85:1)}))
  .sort((a,b)=>a.score-b.score||a.id-b.id).slice(0,budget).map(a=>a.id));
}
// Source front is mapped to the existing actor convention (-Z forward).
export function modelOrientation(front='+Z'){
  return ({'+Z':{yaw:Math.PI,lengthAxis:'z'},'-Z':{yaw:0,lengthAxis:'z'},'+X':{yaw:Math.PI/2,lengthAxis:'x'},'-X':{yaw:-Math.PI/2,lengthAxis:'x'}})[front]||{yaw:Math.PI,lengthAxis:'z'};
}
export const MAX_GLB_BYTES=95*1024*1024;
export function validateGLB(data){
 if(data.byteLength<20||data.byteLength>MAX_GLB_BYTES)throw Error('Tamaño GLB inválido');
 const d=new DataView(data);if(d.getUint32(0,true)!==0x46546c67||d.getUint32(4,true)!==2||d.getUint32(8,true)!==data.byteLength)throw Error('Cabecera GLB 2.0 inválida');
 const n=d.getUint32(12,true);if(!n||n%4||20+n>data.byteLength||d.getUint32(16,true)!==0x4e4f534a)throw Error('Bloque JSON GLB inválido');
 const meta=JSON.parse(new TextDecoder().decode(new Uint8Array(data,20,n)));
 if(!meta.asset||!String(meta.asset.version).startsWith('2.'))throw Error('Versión glTF inválida');
 for(const item of [...(meta.buffers||[]),...(meta.images||[])])if(item.uri&&!item.uri.startsWith('data:'))throw Error('Se requiere GLB autocontenido');
 return data;
}
export async function createUrbanAssets(THREE, parent, options={}){
 const status={car:'pendiente',person:'pendiente'};
 const entries={car:new Map(),person:new Map()};
 const templates={};
 const generation={car:0,person:0};
 const store=options.store||createModelStore();
 const storageStatus={car:'sin guardar',person:'sin guardar'};
 const storageQueue={car:Promise.resolve(),person:Promise.resolve()};
 function storageTask(kind,fn){const next=storageQueue[kind].catch(()=>{}).then(fn);storageQueue[kind]=next;return next;}
 let toolsPromise;
 const getTools=()=>options.getTools?options.getTools():toolsPromise||(toolsPromise=Promise.all([import(base+'loaders/GLTFLoader.js'),import(base+'utils/SkeletonUtils.js')]).then(([{GLTFLoader},{clone}])=>({loader:new GLTFLoader(),clone})).catch(e=>{toolsPromise=null;throw e;}));
 const selected={car:new Set(),person:new Set()};
 // Release old GPU resources on replacement. Clones share geometries/textures
 // with their own template; dispose only after removing every slot.
 function disposeTemplate(template){
  const geometries=new Set(),materials=new Set(),textures=new Set();
  template?.scene?.traverse(o=>{if(o.geometry)geometries.add(o.geometry);for(const m of (Array.isArray(o.material)?o.material:[o.material]))if(m)materials.add(m);});
  for(const m of materials)for(const value of Object.values(m))if(value?.isTexture)textures.add(value);
  for(const t of textures)t.dispose?.();for(const m of materials)m.dispose?.();for(const g of geometries)g.dispose?.();
 }
 function disposeSlot(slot){slot.mixer?.stopAllAction();slot.root.traverse?.(o=>o.skeleton?.dispose?.());parent.remove(slot.root);}

 const api={status,storageStatus,begin(candidates={}){for(const kind of Object.keys(entries)){
   selected[kind]=selectModelIds(candidates[kind],selected[kind],MODEL_BUDGET[kind]);
   for(const entry of entries[kind].values())entry.root.visible=false;
  }},
  show(kind,id,lod,x,y,z,yaw,sec,speed,scale=1){
   if(!templates[kind]||templates[kind].failed||lod!==0||!selected[kind]?.has(id))return false;
   const map=entries[kind];let entry=map.get(id);
   try{
    if(!entry){
     // Reassign a hidden slot rather than accumulating clones indefinitely.
     for(const [oldId,slot] of map){if(!selected[kind].has(oldId)){map.delete(oldId);entry=slot;map.set(id,slot);break;}}
     if(!entry&&map.size>=MODEL_BUDGET[kind])return false;
    }
    if(!entry){const t=templates[kind],model=kind==='person'?t.clone(t.scene):t.scene.clone(true);
     const root=new THREE.Group(),pivot=new THREE.Group();root.name='Modelo GLB '+kind+' '+id;
     const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3());
     if(!Number.isFinite(size.y)||size.y<=.001||size.z<=.001)throw Error('dimensiones inválidas');
     const s=kind==='car'?assetSources.car.length/size[t.lengthAxis||'z']:assetSources.person.height/size.y;
     pivot.scale.setScalar(s);model.position.x-=(bounds.min.x+bounds.max.x)/2;model.position.y-=bounds.min.y;model.position.z-=(bounds.min.z+bounds.max.z)/2;
     pivot.add(model);pivot.rotation.y=t.yaw??assetSources[kind].yaw;root.add(pivot);root.visible=false;
     let mixer=null,duration=0;
     if(kind==='person'){const clip=t.animations.find(c=>/walk|marcha/i.test(c.name))||t.animations[0];if(!clip||clip.duration<=0)throw Error('sin animación de marcha');mixer=new THREE.AnimationMixer(model);mixer.clipAction(clip).play();duration=clip.duration;}
     parent.add(root);entry={root,mixer,duration};map.set(id,entry);
    }
    entry.root.name='Modelo GLB '+kind+' '+id;entry.root.position.set(x,y,z);entry.root.rotation.y=yaw;entry.root.scale.setScalar(scale);
    if(entry.mixer){const time=((sec*speed/(1.3*scale)+id*.173)%entry.duration+entry.duration)%entry.duration;entry.mixer.setTime(time);}
    entry.root.visible=true;return true;
   }catch(error){if(entry)entry.root.visible=false;status[kind]='respaldo: '+(error.message||error);// Keep template ownership until a replacement can dispose all slots.
    if(templates[kind])templates[kind].failed=true;return false;}
  }};
 // Download with a hard byte ceiling even if the server omits Content-Length.
 async function fetchGLB(url){const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),25000);try{
  const response=await fetch(url,{signal:controller.signal,credentials:'omit'});if(!response.ok)throw Error('HTTP '+response.status);
  const length=Number(response.headers.get('content-length'));if(length>MAX_GLB_BYTES)throw Error('GLB demasiado grande');
  if(!response.body)return validateGLB(await response.arrayBuffer());
  const reader=response.body.getReader(),chunks=[];let total=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>MAX_GLB_BYTES){controller.abort();throw Error('GLB demasiado grande');}chunks.push(value);}}
  finally{reader.releaseLock();}
  const data=new Uint8Array(total);let offset=0;for(const c of chunks){data.set(c,offset);offset+=c.byteLength;}return validateGLB(data.buffer);
 }finally{clearTimeout(timeout);}}
 const base='https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/';
 async function parse(kind,bytes,front='+Z'){const {loader,clone}=await getTools();const candidate=await loader.parseAsync(validateGLB(bytes),'');
  if(!candidate.scene)throw Error('escena GLB vacía');
  let meshes=0;candidate.scene.traverse(o=>{if(o.isMesh)meshes++;});if(!meshes)throw Error('modelo sin mallas');
  if(kind==='person'&&!candidate.animations?.some(c=>c.duration>0))throw Error('Se requiere un clip de animación de marcha');
  const size=new THREE.Box3().setFromObject(candidate.scene).getSize(new THREE.Vector3());
  if(![size.x,size.y,size.z].every(n=>Number.isFinite(n)&&n>.001))throw Error('dimensiones inválidas');
  return {scene:candidate.scene,animations:candidate.animations||[],clone,...modelOrientation(front)};
 }
 function install(kind,t,label){
  for(const slot of entries[kind].values())disposeSlot(slot);
  entries[kind].clear();selected[kind].clear();disposeTemplate(templates[kind]);templates[kind]=t;status[kind]='disponible ('+label+')';
 }
 // Manual file import is independent of the remote download and wins any race.
 api.importFile=async(kind,file,{remember=false,front='+Z'}={})=>{
  if(!Object.hasOwn(entries,kind))throw Error('categoría desconocida');
  if(!file||!Number.isFinite(file.size)||file.size<20||file.size>MAX_GLB_BYTES)throw Error('Archivo GLB entre 20 bytes y 95 MiB requerido');
  const ticket=++generation[kind];status[kind]='validando archivo local';
  try{const bytes=await file.arrayBuffer();const t=await parse(kind,bytes,front);if(ticket!==generation[kind]){disposeTemplate(t);return false;}
   install(kind,t,'archivo local');
   if(remember){await storageTask(kind,async()=>{if(ticket!==generation[kind])return;try{await store.put(kind,{bytes,front,name:String(file.name||'modelo.glb').slice(0,160)});storageStatus[kind]='guardado en este navegador';}catch(e){storageStatus[kind]='no se pudo guardar: '+(e.message||e);}});}
   return ticket===generation[kind];
  }catch(e){if(ticket===generation[kind])status[kind]=templates[kind]?'disponible (modelo anterior)':'respaldo: '+(e.message||e);throw e;}
 };
 api.forgetSaved=async kind=>{if(!Object.hasOwn(entries,kind))throw Error('categoría desconocida');await storageTask(kind,()=>store.remove(kind));storageStatus[kind]='sin guardar';};
 async function init(){
  // Keep automatic downloads sequential to limit standalone-headset memory peaks.
  for(const [kind,source] of Object.entries(assetSources)){
   const ticket=generation[kind];if(ticket!==0)continue;status[kind]='cargando';let lastError,loaded=false;
   try{const saved=await store.get(kind);if(ticket!==generation[kind])continue;if(saved){const t=await parse(kind,saved.bytes,saved.front);if(ticket!==generation[kind]){disposeTemplate(t);continue;}install(kind,t,'guardado en navegador');storageStatus[kind]='guardado en este navegador';continue;}}catch(e){storageStatus[kind]='almacén no disponible o modelo inválido';}
   if(ticket!==generation[kind])continue;
   for(const [label,url] of [['local',new URL(source.file,import.meta.url)],['remoto',source.url]]){
    if(ticket!==generation[kind])break;
    try{const bytes=await fetchGLB(url);if(ticket!==generation[kind])break;
     const t=await parse(kind,bytes);if(ticket===generation[kind]){install(kind,t,label);loaded=true;}else disposeTemplate(t);break;
    }catch(e){lastError=e;}
   }
   if(!loaded&&ticket===generation[kind])status[kind]='respaldo: '+(lastError?.message||'modelo no disponible');
  }
 }
 // Start only after caller attaches the base city, no blocking or rejected promises.
 api.ready=options.autoLoad!==false?init().catch(e=>console.warn('Carga GLB:',e)):Promise.resolve();return api;
}
