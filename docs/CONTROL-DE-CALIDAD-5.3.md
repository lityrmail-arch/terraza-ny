# Control de calidad 5.3 · Fotorrealismo integral

Base: ZIP 5.2 suministrado en esta conversación. Se conservaron la aplicación, los controles, el motor de podcast y las rutas de los recursos; la versión visible y los parámetros de actualización se cambiaron a 5.3/530.

## Pruebas ejecutadas
- Diez scripts Node: arranque, captura, GLB incluidos, iluminación, infraestructura, modelos, reflejos, rutas, escena y visibilidad. Todos finalizaron correctamente. Son pruebas de lógica y API Three simulada, no un render real.
- Sintaxis de todos los módulos JS activos con Node. Escena simulada con 120 lotes de edificios, 28 coches, 32 peatones, dos ferris, 176 tirantes y 296 suspensores.
- Compilación y enlace de GLSL de agua y cielo en Mesa/OpenGL de escritorio, omitiendo chunks de salida de Three.js. Prueba de Canvas 2D correcta; WebGL2 no disponible en el navegador de prueba.
- 16 texturas WebP nuevas decodificadas por Pillow y contrastadas con el catálogo; tamaños 512² y 1024². 12 proceden del paquete de materiales procedurales previo, cuatro son nuevos mapas procedurales de césped y corteza.
- Los siete GLB incluidos conservan los SHA256 de 5.2. Coche, Maya y Sam coinciden con los archivos aportados. Los dos edificios adaptados conservan mallas, accessors y bloques binarios originales; se mantienen los mapas de emisión y ajustes previos.

## Validación pendiente en Quest
- Abrir la URL de Pages con `?revision=530`, preparar el estudio y esperar a que carguen los siete GLB. Verificar los 120 edificios sustituidos, los modelos de personas y coches, y la sonda de materiales.
- Revisar la apariencia de asfalto, ventanas del ferri, agua y reflejos por ojo; vigilar tirones y FPS respecto a la versión anterior. Revisar las copas de árboles a diferentes ángulos.
- Probar entrada VR, controles, micrófono, grabación y acceso A de recuperación. Si aparece un fallo, conservar el ZIP anterior y compartir diagnóstico y captura del escenario.

No se ha renderizado la escena completa en WebGL/WebXR real, ni se han medido FPS en Quest. Las texturas son procedurales y las copas de árboles son planos cruzados; la escena no es una reconstrucción fotogramétrica y no se acredita equivalencia con Virtual Desktop. No se añaden nuevos GLB externos. Las funciones y dependencias anteriores se conservan, pero la ejecución real sigue pendiente.
