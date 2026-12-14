// Conservative CPU occlusion: only an opaque box that covers the entire
// padded actor bound can suppress it. Coordinates are in city world metres.
export function segmentHitsBox(ox,oy,oz,tx,ty,tz,b){
  let lo=0,hi=0.9999;
  const dx=tx-ox,dy=ty-oy,dz=tz-oz;
  for(let axis=0;axis<3;axis++){
    const o=axis===0?ox:axis===1?oy:oz,d=axis===0?dx:axis===1?dy:dz;
    const min=b[axis],max=b[axis+3];
    if(Math.abs(d)<1e-9){if(o<min||o>max)return false;continue;}
    let a=(min-o)/d,c=(max-o)/d;if(a>c){const t=a;a=c;c=t;}
    lo=Math.max(lo,a);hi=Math.min(hi,c);if(lo>hi)return false;
  }
  return hi>=lo&&lo>0;
}
export function fullyOccluded(eye,x,y,z,r,boxes){
  if(!boxes?.length||!Number.isFinite(r)||r<=0)return false;
  const ox=eye.x,oy=eye.y,oz=eye.z;
  // Skip any blocker overlapping the target bounds: never hide a partially
  // intersecting actor or an actor on a rooftop. Shrunk building boxes are supplied.
  for(const b of boxes){
    if(b[0]>Math.max(ox,x+r)||b[3]<Math.min(ox,x-r)||b[1]>Math.max(oy,y+r)||b[4]<Math.min(oy,y-r)||b[2]>Math.max(oz,z+r)||b[5]<Math.min(oz,z-r))continue;
    if(x+r>=b[0]&&x-r<=b[3]&&y+r>=b[1]&&y-r<=b[4]&&z+r>=b[2]&&z-r<=b[5])continue;
    if(!segmentHitsBox(ox,oy,oz,x,y,z,b))continue;
    let covered=true;
    // The shadow volume of a convex box from a point is convex; covering all
    // 8 corners guarantees coverage of the enclosed conservative actor sphere.
    for(let i=0;i<8&&covered;i++)covered=segmentHitsBox(ox,oy,oz,x+(i&1?r:-r),y+(i&2?r:-r),z+(i&4?r:-r),b);
    if(covered)return true;
  }
  return false;
}
export function chooseDetail(views,center,r,near,far,boxes,intersects,previous=null){
  let distance=Infinity,inside=false;
  for(const v of views){
    if(!intersects(v))continue;inside=true;
    if(fullyOccluded(v.position,center.x,center.y,center.z,r,boxes))continue;
    distance=Math.min(distance,Math.hypot(v.position.x-center.x,v.position.y-center.y,v.position.z-center.z));
  }
  if(!Number.isFinite(distance))return inside?-2:-1;
  // 8% hysteresis prevents oscillation when a head or actor moves around a threshold.
  const nearThreshold=near*(previous===0?1.08:(previous===1||previous===2)?0.92:1);
  const farThreshold=far*(previous===1?1.08:previous===2?0.92:1);
  return distance<nearThreshold?0:distance<farThreshold?1:2;
}
// Stable time for negative inputs too (long sessions and arbitrary XR clocks).
export const wrap=(x,n)=>((x%n)+n)%n;
export function walkingRoute(sec,speed,length,phase,reverse){
  const p=wrap(sec*speed/length+phase+(reverse?1:0),2);
  return {u:p<=1?p:2-p,reverse:p>1};
}

// Foot coordinates in the walking actor's local metres. Stance foot moves at
// exactly the inverse of root speed; swing is smoothed between endpoints.
export function plantedStep(seconds,speed,scale,offset=0){
  const stance=.62,period=Math.min(.96,.59*Math.max(.5,scale)/(Math.max(.1,speed)*stance));
  const phase=wrap(seconds/period+offset,1);
  const travel=speed*period*stance/Math.max(.5,scale);
  if(phase<stance)return {z:travel*(phase/stance-.5),y:.09,phase,period};
  const q=(phase-stance)/(1-stance),ease=q*q*(3-2*q);
  return {z:travel*(.5-ease),y:.09+.13*Math.sin(Math.PI*q),phase,period};
}
// Two-link sagittal IK with bounded reach; forward-facing knee.
export function solveLeg(hip,footY,footZ){
  const a=.39,b=.37,down=hip-footY,front=-footZ;
  const length=Math.max(.12,Math.min(a+b-.001,Math.hypot(down,front)));
  const direction=Math.atan2(front,down);
  const thigh=direction+Math.acos(Math.max(-1,Math.min(1,(a*a+length*length-b*b)/(2*a*length))));
  const kneeY=hip-a*Math.cos(thigh),kneeZ=-a*Math.sin(thigh);
  const ankleY=hip-length*Math.cos(direction),ankleZ=-length*Math.sin(direction);
  const shin=Math.atan2(kneeZ-ankleZ,kneeY-ankleY);
  return {thigh,shin,kneeY,kneeZ,ankleY,ankleZ};
}
