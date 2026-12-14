import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const html=readFileSync(new URL('../../404.html',import.meta.url),'utf8');const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
function redirect(path){let target;const links={};runInNewContext(script,{URL,location:{href:'https://lityrmail-arch.github.io'+path,replace(url){target=new URL(url)}},document:{getElementById(id){return links[id]??={}}}});return {target,links};}
let r=redirect('/terraza-ny/entrada-4-4.html?sala=123&modo=espectador#vr');assert.equal(r.target.pathname,'/terraza-ny/index.html');assert.equal(r.target.searchParams.get('sala'),'123');assert.equal(r.target.searchParams.get('modo'),'espectador');assert.equal(r.target.hash,'#vr');assert.equal(r.target.searchParams.get('revision'),'490');
r=redirect('/terraza-ny/recuperar-3-2.html');assert.equal(r.target.pathname,'/terraza-ny/herramientas/recuperar.html');
r=redirect('/terraza-ny/solo-seguro.html');assert.equal(r.target.pathname,'/terraza-ny/herramientas/solo-seguro.html');
r=redirect('/terraza-ny/podcast.html?modo=realizacion');assert.equal(r.target.searchParams.get('modo'),'realizacion');
r=redirect('/terraza-ny/carpeta/inexistente');assert.equal(r.target,undefined);assert.ok(r.links.home.href.includes('/terraza-ny/index.html'));
console.log('Redirección de enlaces antiguos, recuperación, sala, modo y hash: 10 aserciones correctas.');
