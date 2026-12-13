'use strict';
const log = s => document.querySelector('#log').textContent += s+'\n';
const canvas=document.querySelector('#c');
log('Versión 0.7 | HTTPS: '+isSecureContext+' | Página principal: '+(self===top));
const policy=document.permissionsPolicy||document.featurePolicy;
if(policy) try {log('Permiso de seguimiento espacial: '+policy.allowsFeature('xr-spatial-tracking'));}catch(e){}
if(navigator.xr) navigator.xr.isSessionSupported('immersive-vr').then(x=>log('VR disponible: '+x)).catch(e=>log(e.message));
let active=false;
const video=document.createElement('video');video.src='fondo-noche.mp4';video.loop=true;video.muted=true;video.playsInline=true;video.preload='auto';
const image=new Image();image.src='panorama-noche.jpg';
function shader(gl,type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
async function start(pano){if(active)return;active=true;let session,stage='solicitud';try{
 if(!navigator.xr)throw Error('WebXR no disponible');
 // Request immediately in the trusted click; no asynchronous work precedes it.
 session=await navigator.xr.requestSession('immersive-vr');log('Sesión aceptada');
 session.addEventListener('end',()=>{active=false;video.pause();log('Sesión terminada');},{once:true});
 stage='contexto WebGL';const gl=canvas.getContext('webgl',{xrCompatible:true,alpha:false});if(!gl)throw Error('WebGL no disponible');await gl.makeXRCompatible();
 stage='capa XR';const layer=new XRWebGLLayer(session,gl);session.updateRenderState({baseLayer:layer});
 stage='espacio local';const ref=await session.requestReferenceSpace('local');
 stage='shaders';const p=gl.createProgram();gl.attachShader(p,shader(gl,gl.VERTEX_SHADER,'attribute vec2 a; varying vec2 q; void main(){q=a;gl_Position=vec4(a,0.,1.);}'));gl.attachShader(p,shader(gl,gl.FRAGMENT_SHADER,`precision highp float; varying vec2 q; uniform mat4 proj; uniform mat4 pose; uniform sampler2D tex; uniform bool pano; void main(){vec3 d=normalize(vec3((q.x+proj[2][0])/proj[0][0],(q.y+proj[2][1])/proj[1][1],-1.));d=normalize(mat3(pose)*d);vec2 uv=vec2(fract(0.5+atan(d.x,-d.z)/6.2831853),0.5+asin(clamp(d.y,-1.,1.))/3.14159265);if(pano){gl_FragColor=texture2D(tex,uv);}else{float grid=step(.96,cos(uv.x*125.66))*0.3+step(.96,cos(uv.y*62.83))*0.3;gl_FragColor=vec4(vec3(.10,.25,.45)+grid,1.);}}`));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));gl.useProgram(p);
 const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);const a=gl.getAttribLocation(p,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
 const proj=gl.getUniformLocation(p,'proj'),pose=gl.getUniformLocation(p,'pose');gl.uniform1i(gl.getUniformLocation(p,'pano'),pano?1:0);const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([20,30,50,255]));
 if(pano){if(image.complete&&image.naturalWidth)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);video.play().catch(e=>log('Vídeo: '+e.message));}
 stage='renderizado';let first=true,last=-1;function frame(t,f){try{session.requestAnimationFrame(frame);const v=f.getViewerPose(ref);if(!v)return;gl.bindFramebuffer(gl.FRAMEBUFFER,layer.framebuffer);if(pano&&video.readyState>=2&&video.currentTime!==last){gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,video);last=video.currentTime;}for(const eye of v.views){const vp=layer.getViewport(eye);gl.viewport(vp.x,vp.y,vp.width,vp.height);gl.uniformMatrix4fv(proj,false,eye.projectionMatrix);gl.uniformMatrix4fv(pose,false,eye.transform.matrix);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);}if(first){first=false;log('Primer fotograma XR dibujado');}}catch(e){log('Render: '+e.message);session.end().catch(()=>{});}}session.requestAnimationFrame(frame);
 }catch(e){log(stage+': '+e.name+' — '+e.message);if(session)await session.end().catch(()=>{});active=false;}}
document.querySelector('#go').onclick=()=>start(true);document.querySelector('#basic').onclick=()=>start(false);
