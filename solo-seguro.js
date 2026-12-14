'use strict';
// WebXR standalone: sin motor 3D ni librerías externas.
// Entrada inmersiva segura con fondo equirectangular 360°. No graba audio/vídeo.
(() => {
  const $ = (id) => document.getElementById(id);
  const button = $('enter');
  const status = $('state');
  const logBox = $('log');
  const canvas = $('xrCanvas');
  const photo = $('preview');
  let busy = false, session = null;
  function log(line){logBox.textContent += '[' + new Date().toLocaleTimeString() + '] ' + line + '\n';}
  function state(line, problem=false){status.textContent=line;status.style.color=problem?'#ffbe9e':'#b1dfc3';log(line);}
  const available = !!navigator.xr && isSecureContext;
  if(!available){state('WebXR no disponible: abre esta página HTTPS en Meta Quest Browser.',true);}
  else {
    state('WebXR encontrado. Comprobando visor…');
    navigator.xr.isSessionSupported('immersive-vr').then(ok=>{
      state(ok?'Casco VR disponible. Pulsa Entrar.':'El navegador no admite sesiones immersive-vr aquí.',!ok);
    }).catch(e=>state('No se pudo comprobar VR: '+e.message,true));
  }
  const vert = 'attribute vec2 a_position; varying vec2 v_clip; void main(){v_clip=a_position;gl_Position=vec4(a_position,0.0,1.0);}';
  const frag = `precision highp float;
    varying vec2 v_clip;
    uniform mat4 u_proj, u_pose;
    uniform sampler2D u_photo;
    uniform bool u_loaded;
    void main(){
      vec3 eyeRay=normalize(vec3((v_clip.x + u_proj[2][0])/u_proj[0][0], (v_clip.y + u_proj[2][1])/u_proj[1][1], -1.0));
      vec3 dir=normalize(mat3(u_pose)*eyeRay);
      vec2 uv=vec2(fract(0.5+atan(dir.x,-dir.z)/6.28318530718), clamp(0.5+asin(clamp(dir.y,-1.0,1.0))/3.14159265359,0.003,0.997));
      if(u_loaded){gl_FragColor=texture2D(u_photo,uv);}
      else {float horizon=1.0-smoothstep(-.1,.26,dir.y);gl_FragColor=vec4(mix(vec3(.035,.075,.135),vec3(.14,.18,.25),horizon),1.0);}
    }`;
  function makeShader(gl,type,code){
    const s=gl.createShader(type);gl.shaderSource(s,code);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error('Shader: '+gl.getShaderInfoLog(s));
    return s;
  }
  function prepareGL(gl){
    const program=gl.createProgram();gl.attachShader(program,makeShader(gl,gl.VERTEX_SHADER,vert));
    gl.attachShader(program,makeShader(gl,gl.FRAGMENT_SHADER,frag));gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error('Enlace WebGL: '+gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1, 1,-1, -1,1, 1,1]),gl.STATIC_DRAW);
    const at=gl.getAttribLocation(program,'a_position');gl.enableVertexAttribArray(at);gl.vertexAttribPointer(at,2,gl.FLOAT,false,0,0);
    gl.uniform1i(gl.getUniformLocation(program,'u_photo'),0);
    const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([23,37,57,255]));
    let ready=false;
    const upload=()=>{
      if(!photo.naturalWidth)return;
      try{
        if(photo.naturalWidth>gl.getParameter(gl.MAX_TEXTURE_SIZE) || photo.naturalHeight>gl.getParameter(gl.MAX_TEXTURE_SIZE))
          throw new Error('Imagen demasiado grande para la GPU');
        gl.bindTexture(gl.TEXTURE_2D,tex);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,photo);
        ready=true;state('Fotografía 360° cargada ('+photo.naturalWidth+' × '+photo.naturalHeight+').');
      }catch(e){state('Error al subir la textura: '+e.message,true);}
    };
    if(photo.complete && photo.naturalWidth)upload();
    else photo.addEventListener('load',upload,{once:true});
    photo.addEventListener('error',()=>state('Falta panorama: terraza-ny-nocturna-v211-4k.webp.',true),{once:true});
    return {proj:gl.getUniformLocation(program,'u_proj'),pose:gl.getUniformLocation(program,'u_pose'),loaded:gl.getUniformLocation(program,'u_loaded'),ready:()=>ready};
  }
  async function enter(){
    if(busy||session)return;
    if(!navigator.xr)return state('WebXR no está disponible. Usa Quest Browser.',true);
    busy=true;button.disabled=true;let step='solicitud de sesión';
    try{
      // Primera operación asíncrona: la solicitud debe ocurrir directamente en el gesto del usuario.
      const active=await navigator.xr.requestSession('immersive-vr');
      session=active;state('Sesión VR aceptada. Preparando imagen…');
      active.addEventListener('end',()=>{if(session===active)session=null;busy=false;button.disabled=false;canvas.style.display='none';state('Saliste de VR. Puedes volver a entrar.');},{once:true});
      step='contexto WebGL';
      const gl=canvas.getContext('webgl',{xrCompatible:true,alpha:false,antialias:true,preserveDrawingBuffer:false});
      if(!gl)throw new Error('No existe contexto WebGL disponible');
      if(gl.makeXRCompatible)await gl.makeXRCompatible();
      step='capa XR';
      const layer=new XRWebGLLayer(active,gl,{alpha:false});
      active.updateRenderState({baseLayer:layer,depthNear:0.05,depthFar:1000});
      step='espacio local';const reference=await active.requestReferenceSpace('local');
      step='programa gráfico';const shader=prepareGL(gl);
      canvas.style.display='block';
      let first=true;
      function frame(timestamp,xrFrame){
        if(active.ended)return;
        active.requestAnimationFrame(frame);
        try{
          const pose=xrFrame.getViewerPose(reference);
          if(!pose)return;
          gl.bindFramebuffer(gl.FRAMEBUFFER,layer.framebuffer);
          gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);
          gl.uniform1i(shader.loaded,shader.ready()?1:0);
          for(const view of pose.views){
            const v=layer.getViewport(view);gl.viewport(v.x,v.y,v.width,v.height);
            gl.uniformMatrix4fv(shader.proj,false,view.projectionMatrix);
            gl.uniformMatrix4fv(shader.pose,false,view.transform.matrix);
            gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
          }
          if(first){first=false;state('Primer fotograma VR dibujado. Mira alrededor para comprobar la terraza.');}
        }catch(e){state('Fallo en fotograma VR: '+e.message,true);active.end().catch(()=>{});}
      }
      active.requestAnimationFrame(frame);
    }catch(e){state('Fallo en '+step+': '+(e.name||'Error')+' — '+e.message,true);if(session)await session.end().catch(()=>{});session=null;busy=false;button.disabled=false;}
  }
  button.addEventListener('click',enter);
})();
