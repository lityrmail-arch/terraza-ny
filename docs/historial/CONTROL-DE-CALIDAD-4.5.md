# Control de calidad 4.5

- Base exacta: paquete 4.4, 153 archivos de los que 152 estaban en la raíz. Nueva raíz: cuatro archivos y cinco directorios. Se retiraron los HTML numerados y motores antiguos; el historial de informes permanece en documentación.
- 83 imágenes verificadas con Pillow y comparadas byte por byte con el ZIP 4.4: idénticas.
- Auditoría de 39 referencias locales HTML, CSS, importaciones JS y manifest: sin archivos ausentes. La prueba de escena comprueba también rutas generadas de texturas.
- `node --check`: todos los módulos JS/MJS sin errores de sintaxis.
- `test-visibilidad.mjs`: oclusión conservadora y estereoscópica, LOD, continuidad de rutas y 960 poses IK.
- `test-scene.mjs`: construcción y animación con API Three.js simulada. 120 edificios, 28 coches, 32 peatones y 2 ferris; 1465 instancias dinámicas en vista completa simulada, 653 en vista parcial, 812 en LOD lejano, 0 fuera de visión, 1465 tras restaurar. Oclusión y sustitución simulada GLB conservadas. Se verificó la lista de candidatos por visibilidad.
- `test-modelos.mjs`: 12 aserciones de selección por distancia y presupuesto, histéresis y cabecera GLB. No valida GLTFLoader real ni los binarios externos.
- `test-rutas.mjs`: 10 aserciones de redirección y conservación de sala, modo y fragmento con VM JavaScript. No valida configuración del hosting real.
- Navegador Chromium: intento de abrir servidor local rechazado por `ERR_BLOCKED_BY_ADMINISTRATOR`. No se verificaron WebGL, WebXR, FPS, WebRTC, grabaciones ni apariencia visual.
- Descarga externa: DNS falló para ambos proveedores. No hay modelos GLB externos empaquetados. Los modelos de respaldo siguen siendo geométricos.

Comandos: desde la raíz, `node herramientas/desarrollo/test-visibilidad.mjs`, `node herramientas/desarrollo/test-scene.mjs`, `node herramientas/desarrollo/test-modelos.mjs`, `node herramientas/desarrollo/test-rutas.mjs`.
