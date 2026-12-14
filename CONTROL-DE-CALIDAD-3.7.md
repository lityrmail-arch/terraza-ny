# Control de calidad Terraza NY 3.7

## Comprobaciones realizadas

- Sintaxis `node --check`: motor principal, ciudad B, opción A, entrada segura.
- Simulación del motor Three.js: 117 edificios 3D, 28 vehículos, 18 peatones, dos ferris, 82 farolas, 1.056 ventanas; actualización de todos los objetos móviles en siete instantes, sin excepciones.
- Optimización por instancias: ahorro estimado por la simulación de 461 objetos estáticos, repartidos en 16 grupos. No equivale a una medición de llamadas de dibujo en GPU real.
- Imágenes y mapas del ZIP: verificadas con Pillow y rutas relativas en los códigos JS.
- Interfaz probada en Chromium mediante contenido local: selector B activo, botones y panel visibles, recuperación cuando falla el motor, título y acceso VR seguro.
- Controles de estado y entradas anteriores redirigidos a la versión 3.7; revisión y ruta del módulo actualizadas.
- ZIP cerrado con manifiesto SHA256 de recursos, integridad comprobada.

## Pruebas no realizadas

- No se ha podido crear un contexto WebGL en el navegador de ensayo; el shader de cielo y el shader de agua no cuentan con una compilación real en GPU o captura gráfica validada.
- Sin medición de FPS en Meta Quest 3, sin prueba inmersiva y sin conversación de dos cascos con PeerJS.
- El acabado aún no es una reconstrucción foto-realista completa ni una equivalencia demostrada con el ambiente de Virtual Desktop.

## Dependencias externas

- Three.js 0.160 desde jsDelivr CDN para el entorno principal; pueden aparecer fallos de carga si se bloquea esa conexión. El entorno seguro no depende del motor externo.
