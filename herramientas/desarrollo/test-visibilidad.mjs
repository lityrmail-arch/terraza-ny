import assert from 'node:assert/strict';
import {fullyOccluded,chooseDetail,wrap,walkingRoute,plantedStep,solveLeg} from '../../app/visibilidad.js';
const box=[-3,-3,-6,3,3,-4],eye={x:0,y:0,z:0},center={x:0,y:0,z:-12};
assert.equal(fullyOccluded(eye,0,0,-12,1,[box]),true);
assert.equal(fullyOccluded(eye,6,0,-12,2,[box]),false); // partial edge
assert.equal(fullyOccluded(eye,0,0,-2,1,[box]),false); // in front
assert.equal(fullyOccluded(eye,0,8,-12,1,[box]),false); // above
assert.equal(fullyOccluded(eye,0,0,-5,1,[box]),false); // intersects
assert.equal(fullyOccluded(eye,0,0,-12,1,[]),false);
const a={position:eye},b={position:{x:12,y:0,z:0}};
assert.equal(chooseDetail([a],center,1,15,30,[box],()=>true),-2);
assert.equal(chooseDetail([a,b],center,1,15,30,[box],()=>true),1); // other eye or camera sees actor
assert.equal(chooseDetail([a,b],center,1,15,30,[box],()=>false),-1);
assert.equal(chooseDetail([a,b],center,1,15,30,[box],v=>v===a),-2);
assert.equal(wrap(-1,430),429);
assert.ok(Math.abs(walkingRoute(99.99,1,100,0,false).u-walkingRoute(100.01,1,100,0,false).u)<.001);
assert.equal(walkingRoute(100.01,1,100,0,false).reverse,true);
console.log('13 assertions: conservative full/partial occlusion, multi-camera, route continuity and wrap OK');

const view={position:{x:0,y:0,z:0}};
assert.equal(chooseDetail([view],{x:0,y:0,z:103},1,100,200,null,()=>true,0),0);
assert.equal(chooseDetail([view],{x:0,y:0,z:109},1,100,200,null,()=>true,0),1);
assert.equal(chooseDetail([view],{x:0,y:0,z:98},1,100,200,null,()=>true,1),1);
assert.equal(chooseDetail([view],{x:0,y:0,z:91},1,100,200,null,()=>true,1),0);
const f1=plantedStep(.1,1.2,1,0),f2=plantedStep(.2,1.2,1,0);
assert.ok(Math.abs((f2.z-f1.z)-.12)<1e-8);
assert.equal(f1.y,.09);assert.ok(plantedStep(f1.period*.8,1.2,1,0).y>.09);
for(let i=0;i<96;i++){const f=plantedStep(i*.01,1.4,1,0),k=solveLeg(.77,f.y,f.z);assert.ok(Object.values(k).every(Number.isFinite));assert.ok(Math.abs(Math.hypot(k.kneeY-.77,k.kneeZ)-.39)<1e-7);assert.ok(Math.abs(Math.hypot(k.ankleY-k.kneeY,k.ankleZ-k.kneeZ)-.37)<1e-7);}
console.log('LOD hysteresis and stance-foot motion + 96 IK samples passed');

for(const scale of [.90,1,1.11])for(const speed of [.72,1,1.4])for(let i=0;i<96;i++){const f=plantedStep(i*.01,speed,scale),k=solveLeg(.77+.014*Math.cos(f.phase*Math.PI*4),f.y,f.z);assert.ok(Math.abs(k.ankleY-f.y)<1e-7);assert.ok(Math.abs(k.ankleZ-f.z)<1e-7);}
console.log('864 additional IK poses: all reachable at scene speeds and heights');
