# Terraza NY 2.10 — arranque protegido

**Problema observado:** pantalla blanca en Quest al abrir la aplicación publicada. No se ha podido leer la consola del casco ni la página publicada para determinar de forma definitiva la causa; una posible causa es el inicio inmediato de WebGL, otra es la publicación o la caché.

**Cambios:** la portada se muestra como HTML estático y no inicia WebGL automáticamente. `Preparar estudio` importa Three.js y construye la escena solo cuando el usuario lo pide. Después, `Entrar solo en VR` solicita WebXR desde un segundo gesto, de forma compatible. La página alternativa `entrada-2-10.html` utiliza una dirección inédita para evitar entradas antiguas en caché. `recuperar-2-10.html` no utiliza dependencias externas. No se instala ningún nuevo Service Worker; el código intenta dar de baja los antiguos.

**Publicación:** extraer TODO el ZIP en la raíz del repositorio `terraza-ny`, incluyendo los HTML nuevos, `city-world.js`, ambos WebP y `main.js`.

**Verificación:** abrir `https://lityrmail-arch.github.io/terraza-ny/recuperar-2-10.html`. Deberá aparecer el texto "Terraza NY · 2.10". Luego abrir el estudio con el enlace, pulsar `1 · Preparar estudio` y, cuando aparezca el indicador de preparación, pulsar `2 · Entrar solo en VR`. En sesiones de podcast, tras preparar, crear o unirse a la sala.

**Advertencias:** no se ha confirmado un inicio inmersivo real en Quest 3 ni una entrevista entre dos cascos. Las panorámicas 8K son opcionales. `solo-seguro.html` es un modo de diagnóstico y no graba audio ni vídeo.
