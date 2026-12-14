# Terraza NY · Podcast VR 2.8 — revisión de arranque e interfaz

## Cambios
- Interfaz visual renovada en tonos azul noche y dorado, botones grandes y opciones avanzadas plegables.
- Acceso individual principal habilitado sin micrófono, y entrada alternativa «VR segura» que no depende de Three.js ni PeerJS.
- `solo-seguro.html` / `solo-seguro.js`: panorama 4K WebXR independiente. Este modo es para revisar visualización y entrada, no para grabar podcasts.
- Tests WebXR corregidos: ya no cargan archivos antiguos inexistentes.
- La ciudad 3D se importa solamente bajo demanda y vuelve a Híbrido si falla.
- Motor 3D principal sigue usando Three.js r160 desde CDN; si el CDN falla, el modo seguro funciona igualmente.
- La panorámica 4K es el valor predeterminado; 8K experimental.
- Revisión de mensajes de error y recuperación de caché.

## Instalación
Extrae el ZIP completo en la raíz de GitHub Pages. NO subas el ZIP como archivo único.
Visita `https://lityrmail-arch.github.io/terraza-ny/?revision=28`.

## Prueba recomendada
1. Abre `solo-seguro.html` desde Quest Browser y pulsa «Entrar en VR»; la imagen debe verse 360º.
2. Vuelve a `index.html` y comprueba versión 2.8.
3. Usa «Entrar solo en VR»; el motor 3D debe mostrar mesa, asientos y skyline.
4. Si falla, copia el mensaje de error de la interfaz y compártelo.

## Verificaciones y limitaciones
Se verifican sintaxis JS, presencia de archivos, HTML y paquete ZIP. Las Quest 3 reales, PeerJS y WebXR físico deben probarse en casco. No se garantiza que los fallos estén solucionados sin esa prueba.
