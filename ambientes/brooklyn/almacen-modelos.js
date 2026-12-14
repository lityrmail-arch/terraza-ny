// Storage is per origin AND deployment path. Only explicit opt-in saves a GLB.
export function createModelStore(factory=globalThis.indexedDB,scope=new URL('../../',import.meta.url).pathname){
 const name='terraza-ny-modelos-'+scope;
 let dbPromise;
 const open=()=>{
  if(!factory)return Promise.reject(Error('IndexedDB no disponible'));
  if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{
   const req=factory.open(name,1);
   req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('models'))req.result.createObjectStore('models');};
   req.onsuccess=()=>{const db=req.result;db.onversionchange=()=>{db.close();dbPromise=null;};resolve(db);};
   req.onerror=()=>reject(req.error||Error('No se pudo abrir el almacén'));
   req.onblocked=()=>reject(Error('Almacén ocupado por otra pestaña'));
  }).catch(e=>{dbPromise=null;throw e;});
  return dbPromise;
 };
 async function request(mode,action){
  const db=await open();return new Promise((resolve,reject)=>{
   const tx=db.transaction('models',mode),req=action(tx.objectStore('models'));
   tx.oncomplete=()=>resolve(req.result);
   tx.onerror=()=>reject(tx.error||req.error||Error('Error de almacenamiento'));
   tx.onabort=()=>reject(tx.error||Error('Almacenamiento cancelado'));
  });
 }
 const check=kind=>{if(kind!=='car'&&kind!=='person')throw Error('Categoría desconocida');};
 return {async get(kind){check(kind);return request('readonly',s=>s.get(kind));},async put(kind,record){check(kind);return request('readwrite',s=>s.put(record,kind));},async remove(kind){check(kind);return request('readwrite',s=>s.delete(kind));}};
}
