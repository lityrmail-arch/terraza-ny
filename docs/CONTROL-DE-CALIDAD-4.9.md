# Terraza NY 4.9 · Arranque protegido

Incidencia comunicada: `Failed to fetch dynamically imported module` al preparar el estudio 4.8. El ZIP 4.8 contiene app/main.js, app/visibilidad.js y app/captura.js; no se pudo verificar el alojamiento publicado por bloqueo de acceso y resolución DNS. No se ha establecido la causa exacta.

Cambios: comprobación HTTP y MIME de los módulos esenciales y del ambiente elegido antes de cargar el motor; mensajes con las rutas concretas que fallan; carga secuencial de Three.js r160 desde jsDelivr, unpkg y esm.sh; sincronización de retirada de caché antigua y recarga si existe un service worker controlador; validación de versión; recarga si falla una importación tras comenzar la inicialización. Los cargadores GLB opcionales conservan sus dependencias externas originales.

Pruebas ejecutadas: test-arranque.mjs (respuestas simuladas 404, HTML en lugar de JS, MIME, vacío, varias rutas fallidas, CDN alternativa y fallo total); test-captura.mjs; test-modelos.mjs; test-reflejos.mjs; test-rutas.mjs; test-scene.mjs; test-visibilidad.mjs. Sintaxis de módulos e index comprobada. Imágenes verificadas con Pillow.

Límite: no se ha descargado Three.js de ninguna CDN en este entorno, ni abierto la publicación real. Las pruebas de red son simuladas; no certifican el arranque en Quest 3. La escena y funciones anteriores se conservan sin introducir cambios visuales.
