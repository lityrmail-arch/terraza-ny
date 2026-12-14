import ctypes as C, os
os.environ['EGL_PLATFORM']='surfaceless';os.environ['LIBGL_ALWAYS_SOFTWARE']='1'
e=C.CDLL('libEGL.so.1');g=C.CDLL('libGL.so.1');P=C.c_void_p;I=C.c_int;U=C.c_uint

def fn(lib,n,r,args):
 f=getattr(lib,n);f.restype=r;f.argtypes=args;return f
get=fn(e,'eglGetDisplay',P,[P]);init=fn(e,'eglInitialize',U,[P,C.POINTER(I),C.POINTER(I)]);d=get(None);a=I();b=I();assert init(d,C.byref(a),C.byref(b)), 'EGL initialize failed';print('EGL',a.value,b.value)
bind=fn(e,'eglBindAPI',U,[U]);assert bind(0x30A2)
choose=fn(e,'eglChooseConfig',U,[P,C.POINTER(I),C.POINTER(P),I,C.POINTER(I)]);attrs=(I*9)(0x3033,1,0x3040,8,0x3024,8,0x3023,8,0x3038);config=P();n=I();assert choose(d,attrs,C.byref(config),1,C.byref(n)) and n.value
surf=fn(e,'eglCreatePbufferSurface',P,[P,P,C.POINTER(I)])(d,config,(I*5)(0x3057,16,0x3056,16,0x3038));ctx=fn(e,'eglCreateContext',P,[P,P,P,C.POINTER(I)])(d,config,None,(I*1)(0x3038));assert surf and ctx;assert fn(e,'eglMakeCurrent',U,[P,P,P,P])(d,surf,surf,ctx)
print('GL version',fn(g,'glGetString',C.c_char_p,[U])(0x1F02))
# Test the actual water source with standard Three-provided attributes/uniforms.
# The two Three output chunks are deliberately replaced by identity output:
# this is a desktop Mesa compiler/linker smoke test, NOT a Quest/WebGL test.
from pathlib import Path
import re
source=(Path(__file__).resolve().parents[2]/'ambientes/brooklyn/ciudad.js').read_text()
water=source.split('const waterMat=new THREE.ShaderMaterial',1)[1].split('const river=add',1)[0]
vs=re.search(r'vertexShader:`([\s\S]*?)`',water).group(1)
fs=re.search(r'fragmentShader:`([\s\S]*?)`',water).group(1)
fs=re.sub(r'^\s*#include\s+<(?:tonemapping_fragment|colorspace_fragment)>\s*$', '', fs, flags=re.M)
vs='#version 130\nattribute vec3 position; attribute vec2 uv; uniform mat4 modelMatrix,viewMatrix,projectionMatrix;\n'+vs
fs='#version 130\nuniform vec3 cameraPosition;\n'+fs
create=fn(g,'glCreateShader',U,[U]); src=fn(g,'glShaderSource',None,[U,I,C.POINTER(C.c_char_p),C.POINTER(I)]); comp=fn(g,'glCompileShader',None,[U]); getiv=fn(g,'glGetShaderiv',None,[U,U,C.POINTER(I)]); getlog=fn(g,'glGetShaderInfoLog',None,[U,I,C.POINTER(I),P]);
def compile_shader(kind,code):
 shader=create(kind); raw=C.c_char_p(code.encode());src(shader,1,C.byref(raw),None);comp(shader);status=I();getiv(shader,0x8B81,C.byref(status));buf=C.create_string_buffer(16384);getlog(shader,len(buf),None,buf);assert status.value,buf.value.decode();return shader
v=compile_shader(0x8B31,vs);f=compile_shader(0x8B30,fs)
program=fn(g,'glCreateProgram',U,[])();attach=fn(g,'glAttachShader',None,[U,U]);attach(program,v);attach(program,f);fn(g,'glLinkProgram',None,[U])(program);status=I();fn(g,'glGetProgramiv',None,[U,U,C.POINTER(I)])(program,0x8B82,C.byref(status));buf=C.create_string_buffer(16384);fn(g,'glGetProgramInfoLog',None,[U,I,C.POINTER(I),P])(program,len(buf),None,buf);assert status.value,buf.value.decode();print('Shader del agua: compilación y enlace GLSL con Mesa correctos (sin los dos chunks de salida Three.js).')
