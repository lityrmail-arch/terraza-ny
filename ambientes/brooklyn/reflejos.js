// Proyección de una aproximación estática de la ribera en un plano virtual.
// Las cajas y las ventanas pertenecen a la escena, no a una imagen externa.
// No es una reflexión planar exacta ni sustituye el render de la geometría.
export const REFLECTION_PLANE={z:-200,refZ:-132,halfWidth:380,height:180};
export function projectShore(x,y,z,waterY){
 const p=REFLECTION_PLANE;
 if(![x,y,z,waterY].every(Number.isFinite)||z>=p.refZ-12)return null;
 const s=(p.z-p.refZ)/(z-p.refZ);
 return {u:.5+x*s/(2*p.halfWidth),v:(y-waterY)*s/p.height,s};
}
// Draw the same façade UV scale as the actual buildings. Starting from the
// bottom preserves the texture phase for a partially filled top storey tile.
export function paintFacade(ctx,image,x,y,w,h,metresW,metresH){
 const iw=image?.naturalWidth||image?.width,ih=image?.naturalHeight||image?.height;
 if(!ctx.drawImage||!(iw>0&&ih>0&&w>0&&h>0&&metresW>0&&metresH>0))return false;
 const nx=metresW/20,ny=metresH/22;
 if(nx>50||ny>50)return false;
 for(let j=0;j<Math.ceil(ny);j++)for(let i=0;i<Math.ceil(nx);i++){
  const fu=Math.min(1,nx-i),fv=Math.min(1,ny-j);
  if(fu<=0||fv<=0)continue;
  ctx.drawImage(image,0,ih*(1-fv),iw*fu,ih*fv,x+w*i/nx,y+h-h*(j+fv)/ny,w*fu/nx,h*fv/ny);
 }
 return true;
}
export function buildShoreAtlas(canvas,boxes,windows,lamps,waterY,facades=new Map()){
 canvas.width=2048;canvas.height=512;
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas 2D no disponible');
 const W=canvas.width,H=canvas.height;
 ctx.clearRect(0,0,W,H);
 const front=boxes.filter(b=>b[5]<-200).sort((a,b)=>a[5]-b[5]);
 let drawnBuildings=0,drawnWindows=0,drawnLamps=0,texturedBuildings=0;
 for(const b of front){
  const left=projectShore(b[0],b[1],b[5],waterY),right=projectShore(b[3],b[4],b[5],waterY);
  if(!left||!right)continue;
  const xx=left.u*W,yy=(1-right.v)*H,ww=(right.u-left.u)*W,hh=(right.v-left.v)*H;
  if(ww<=0||hh<=0||xx>W||xx+ww<0)continue;
  const grad=ctx.createLinearGradient(0,yy,0,yy+hh);grad.addColorStop(0,'#28313e');grad.addColorStop(1,'#141c26');ctx.fillStyle=grad;ctx.fillRect(xx,yy,ww,hh);drawnBuildings++;
  const facade=facades.get(b);
  if(facade&&ctx.drawImage){
   const mw=b[3]-b[0],mh=b[4]-b[1];
   // Textured diffuse and emissive layers are shared with the geometry, not
   // separate image downloads. Keep nighttime brightness subdued.
   ctx.save();try{
    ctx.globalAlpha=.32;
    if(paintFacade(ctx,facade.map?.image,xx,yy,ww,hh,mw,mh))texturedBuildings++;
    ctx.globalCompositeOperation='screen';ctx.globalAlpha=.53;
    paintFacade(ctx,facade.emissiveMap?.image,xx,yy,ww,hh,mw,mh);
   }catch(e){/* a pending/undecodable image leaves the gradient fallback */}finally{ctx.restore();}
  }
  for(const win of windows){
   if(Math.abs(win.z-b[5])>.75||win.x<b[0]-.4||win.x>b[3]+.4||win.y<b[1]-.4||win.y>b[4]+.4)continue;
   const pos=projectShore(win.x,win.y,win.z,waterY);if(!pos)continue;
   const x=pos.u*W,y=(1-pos.v)*H;
   const w=Math.max(.6,1.12*pos.s*W/760),h=Math.max(.65,1.38*pos.s*H/180);
   ctx.fillStyle=win.kind?'#b4d3e2':'#e7b477';ctx.fillRect(x-w/2,y-h/2,w,h);drawnWindows++;
  }
 }
 // Lamp heads and their soft light are derived from the same street coordinates.
 for(const lamp of lamps){
  if(lamp.z>-200||lamp.z<-230)continue;
  const pos=projectShore(lamp.x+.72,waterY+4.6,lamp.z,waterY);if(!pos)continue;
  const x=pos.u*W,y=(1-pos.v)*H,r=2.5;
  const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(255,199,133,.95)');g.addColorStop(1,'rgba(255,179,95,0)');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);drawnLamps++;
 }
 return {drawnBuildings,drawnWindows,drawnLamps,texturedBuildings};
}
