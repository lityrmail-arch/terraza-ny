# Control de calidad Terraza NY 3.6

## Comprobaciones superadas

- `node --check` sobre `main.js`, `city-world-v36.js` y `layered-world.js`.
- Ensayo de construcción y animación 3D con objetos Three.js simulados (**117 edificios**, **28 coches**, **18 peatones**, **2 ferris**).
- **82 farolas** instanciadas; **1056 ventanas iluminadas** registradas en fachadas; no son luces volumétricas.
- **377 cajas estáticas agrupadas** en 14 grupos en el simulador (continuidad de v3.5).
- Geometrías de edificios pasan a **dos grupos materiales** (pared y cubierta) en vez de seis.
- Interfaz HTML cargada en Chromium: título, selector B, panel visible/ocultable y botón Preparar activos.
- 41 referencias de ID del motor verificadas contra el HTML, sin referencias faltantes.
- Archivos nuevos de piedra 2048×2048 presentes, correctamente dimensionados.
- Redirección de enlaces de versiones anteriores a `entrada-3-6.html`.
- ZIP sin entradas dañadas y con índices SHA256 de todos sus archivos.

## Comprobaciones NO realizadas

- El navegador de pruebas no permite iniciar WebGL, por lo que no se pudo compilar un shader en GPU ni observar la escena 3D renderizada.
- No se han medido fotogramas por segundo en Meta Quest 3.
- Sin prueba física de grabación en dos cascos, PeerJS, cámaras ni audio de red.
- El escenario sigue siendo un modelo 3D propio con materiales y humanos simplificados, no un escaneo urbano fotorrealista ni una réplica de Virtual Desktop.
