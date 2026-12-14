// Reflection of the actual 3D scene, per eye and per renderer. The earlier atlas
// remains the fallback. A bounded low-resolution pass avoids a second full-size view.
export function enableRiverReflection(THREE,river,uniforms,height,stats){
 const cache=new WeakMap();let busy=false;
 const normal=new THREE.Vector3(0,1,0), plane=new THREE.Plane(normal,-height-.025);
 const position=new THREE.Vector3(),direction=new THREE.Vector3(),target=new THREE.Vector3(),up=new THREE.Vector3();
 const clip=new THREE.Vector4(),q=new THREE.Vector4(),cameraPlane=new THREE.Plane();
 const mirrorCamera=new THREE.PerspectiveCamera();
 const reflectPoint=v=>{v.y=2*height-v.y;return v;};
 function stateFor(renderer,camera,xr){
  let state=cache.get(renderer);if(!state){state={eyes:new WeakMap(),disabled:false,lastXRFrame:-1};cache.set(renderer,state);}
  if(state.disabled)return null;
  let eye=state.eyes.get(camera);if(!eye){const size=xr?512:1024;
   const texture=new THREE.WebGLRenderTarget(size,xr?384:768,{type:THREE.UnsignedByteType,depthBuffer:true,stencilBuffer:false});
   texture.texture.colorSpace=THREE.LinearSRGBColorSpace;texture.texture.generateMipmaps=false;
   eye={texture,matrix:new THREE.Matrix4(),time:-1e9,ready:false,lastPos:new THREE.Vector3(),lastDir:new THREE.Vector3()};state.eyes.set(camera,eye);}
  return {state,eye};
 }
 river.onBeforeRender=function(renderer,scene,camera){
  if(busy||!camera?.isPerspectiveCamera)return;
  uniforms.uMirrorReady.value=0;river.material.uniformsNeedUpdate=true;
  const xr=renderer.xr.isPresenting;
  // Recording or desktop gets its own buffer. Both XR eyes get independent views.
  const pair=stateFor(renderer,camera,xr);if(!pair)return;const {state,eye}=pair;
  camera.getWorldPosition(position);if(position.y<=height+.2)return;
  camera.getWorldDirection(direction);
  const now=performance.now(), moved=eye.lastPos.distanceToSquared(position)>.04,turned=eye.lastDir.dot(direction)<.997;
  const interval=xr?(stats.fps>0&&stats.fps<48?200:stats.fps>0&&stats.fps<60?145:100):48;
  const budgetOK=!xr||stats.frameId===undefined||state.lastXRFrame!==stats.frameId;
  if(budgetOK&&(!eye.ready||now-eye.time>interval&&(moved||turned||now-eye.time>interval*2))){
   if(xr)state.lastXRFrame=stats.frameId;
   const oldTarget=renderer.getRenderTarget(),oldXR=renderer.xr.enabled,oldShadow=renderer.shadowMap.autoUpdate,oldAuto=renderer.autoClear;
   const oldVisible=river.visible;const oldViewport=renderer.getViewport(new THREE.Vector4());
   const oldScissor=renderer.getScissor(new THREE.Vector4());const oldScissorTest=renderer.getScissorTest();
   try{
    target.copy(position).add(direction);reflectPoint(target);mirrorCamera.position.copy(position);reflectPoint(mirrorCamera.position);
    up.set(0,1,0).transformDirection(camera.matrixWorld);up.reflect(normal);mirrorCamera.up.copy(up);
    mirrorCamera.lookAt(target);mirrorCamera.near=camera.near;mirrorCamera.far=camera.far;
    mirrorCamera.projectionMatrix.copy(camera.projectionMatrix);mirrorCamera.updateMatrixWorld(true);
    // Oblique near plane clips the world below the river (same principle as planar reflection).
    cameraPlane.copy(plane).applyMatrix4(mirrorCamera.matrixWorldInverse);
    clip.set(cameraPlane.normal.x,cameraPlane.normal.y,cameraPlane.normal.z,cameraPlane.constant);
    const p=mirrorCamera.projectionMatrix.elements;
    q.set((Math.sign(clip.x)+p[8])/p[0],(Math.sign(clip.y)+p[9])/p[5],-1,(1+p[10])/p[14]);
    const denom=clip.dot(q);if(Math.abs(denom)<1e-6)throw Error('plano de reflexión degenerado');clip.multiplyScalar(2/denom);
    p[2]=clip.x;p[6]=clip.y;p[10]=clip.z+1-.002;p[14]=clip.w;
    mirrorCamera.projectionMatrixInverse.copy(mirrorCamera.projectionMatrix).invert();
    eye.matrix.multiplyMatrices(mirrorCamera.projectionMatrix,mirrorCamera.matrixWorldInverse);
    busy=true;river.visible=false;renderer.xr.enabled=false;renderer.shadowMap.autoUpdate=false;renderer.autoClear=true;
    renderer.setRenderTarget(eye.texture);renderer.state.buffers.depth.setMask(true);renderer.clear();renderer.render(scene,mirrorCamera);
    eye.ready=true;eye.time=now;eye.lastPos.copy(position);eye.lastDir.copy(direction);stats.reflectionPasses=(stats.reflectionPasses||0)+1;
   }catch(e){state.disabled=true;eye.ready=false;stats.reflectionError=String(e.message||e);console.warn('Reflejo planar: usando atlas',e);}
   finally{river.visible=oldVisible;busy=false;renderer.xr.enabled=oldXR;renderer.shadowMap.autoUpdate=oldShadow;renderer.autoClear=oldAuto;renderer.setRenderTarget(oldTarget);renderer.setViewport(oldViewport);renderer.setScissor(oldScissor);renderer.setScissorTest(oldScissorTest);if(camera.viewport)renderer.state.viewport(camera.viewport);}
  }
  if(eye.ready){uniforms.uMirror.value=eye.texture.texture;uniforms.uMirrorMatrix.value.copy(eye.matrix);uniforms.uMirrorReady.value=1;river.material.uniformsNeedUpdate=true;}
 };
}
