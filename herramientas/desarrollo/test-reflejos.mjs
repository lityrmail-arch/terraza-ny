import assert from 'node:assert/strict';
import {projectShore,buildShoreAtlas} from '../../ambientes/brooklyn/reflejos.js';
const p=projectShore(0,-27,-200,-27);assert.equal(p.u,.5);assert.equal(p.v,0);assert.equal(p.s,1);
assert.equal(projectShore(2,4,-120,-27),null);assert.equal(projectShore(NaN,0,-200,-27),null);
assert.ok(Math.abs(projectShore(380,153,-200,-27).u-1)<1e-10);
const draws=[];const ctx={clearRect(){},createLinearGradient(){return {addColorStop(){}}},createRadialGradient(){return {addColorStop(){}}},fillRect(...v){assert.ok(v.every(Number.isFinite));draws.push(v);}};
const canvas={getContext(){return ctx;}};
const stats=buildShoreAtlas(canvas,[[-20,-27,-220,20,20,-205],[-10,-27,-300,10,60,-280],[0,-27,-100,10,20,-90]],[{x:0,y:0,z:-205,kind:0},{x:6,y:4,z:-280,kind:1},{x:80,y:0,z:-205,kind:1}],[{x:0,z:-204},{x:0,z:-100}],-27);
assert.equal(stats.drawnBuildings,2);assert.equal(stats.drawnWindows,2);assert.equal(stats.drawnLamps,1);assert.equal(draws.length,5);assert.equal(canvas.width,2048);assert.equal(canvas.height,512);
console.log('Atlas de ribera: proyección, límites, ventanas ligadas a fachadas y luces correctos en simulación.');
import {paintFacade} from '../../ambientes/brooklyn/reflejos.js';
const tiles=[];const c={drawImage(...args){tiles.push(args.slice(1));}};
assert.equal(paintFacade(c,{width:600,height:600},10,20,50,55,25,33),true);
assert.equal(tiles.length,4);assert.ok(tiles.every(t=>t.every(Number.isFinite)));
assert.equal(tiles[2][1],300); // topmost partial tile uses lower half of source
assert.equal(paintFacade(c,null,0,0,1,1,20,22),false);
console.log('Mosaico de fachada del reflejo: escala UV y recorte de losetas parciales comprobados.');
