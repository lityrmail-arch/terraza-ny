/* Local reflection probe: one 128px cube per GPU context, captured only once
   when the real city is ready. No extra camera passes during normal VR frames. */
export function createCityProbe(THREE){
 let target=null,done=false,error=null;
 return {
  get texture(){return done?target?.texture:null;}, get error(){return error;},
  capture(renderer,scene,excluded=[]){
   if(done||error||renderer.xr.isPresenting)return this.texture;
   const hidden=excluded.filter(Boolean).map(o=>[o,o.visible]);
   const previousEnvironment=scene.environment,previousTarget=renderer.getRenderTarget();
   const xr=renderer.xr.enabled,shadow=renderer.shadowMap.autoUpdate;
   const viewport=renderer.getViewport(new THREE.Vector4()),scissor=renderer.getScissor(new THREE.Vector4()),scissorTest=renderer.getScissorTest();
   try{
    target=new THREE.WebGLCubeRenderTarget(128,{type:THREE.UnsignedByteType,generateMipmaps:false,depthBuffer:true});
    target.texture.colorSpace=THREE.LinearSRGBColorSpace;
    const cube=new THREE.CubeCamera(.12,900,target);cube.position.set(0,1.65,0);
    // The river cannot launch its own planar-reflection pass inside this probe.
    for(const [object] of hidden)object.visible=false;
    renderer.xr.enabled=false;renderer.shadowMap.autoUpdate=false;
    cube.update(renderer,scene);
    done=true;
   }catch(e){error=String(e.message||e);target?.dispose();target=null;console.warn('Sonda de iluminación: conservando el ambiente anterior.',e);}
   finally{
    for(const [object,visible] of hidden)object.visible=visible;
    scene.environment=previousEnvironment;renderer.xr.enabled=xr;renderer.shadowMap.autoUpdate=shadow;
    renderer.setRenderTarget(previousTarget);renderer.setViewport(viewport);renderer.setScissor(scissor);renderer.setScissorTest(scissorTest);
   }
   return this.texture;
  },
  dispose(){target?.dispose();target=null;done=false;error=null;}
 };
}
