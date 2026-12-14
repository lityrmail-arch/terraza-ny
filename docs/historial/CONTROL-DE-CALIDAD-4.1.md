# Control de calidad 4.1

- Sintaxis: todos los scripts pasan `node --input-type=module --check`.
- Ensayo instrumentado con API Three simulada: `node --experimental-default-type=module test-scene-41.mjs`. Crea 120 edificios, 28 coches, 32 peatones y dos ferris. Comprueba matrices, índices, sectores y niveles de detalle.
- Predicados de visibilidad simulados: vista total 1748 instancias dinámicas; vista excluida 0; vista parcial 1020 (17 coches y 17 peatones); detalle lejano 776; regreso a vista total 1748. No son FPS, capturas ni resultados de GPU.
- Lotes estáticos: 23 grupos subdivididos en 404 lotes espaciales, celda de 64 m. El efecto neto en draw calls/FPS depende de la vista y requiere medición real.
- 83 imágenes verificadas. Rutas literales locales comprobadas, rutas de texturas construidas dinámicamente comprobadas en simulación.
- No se han descargado modelos fotogramétricos externos por falta de acceso a binarios. Se han mejorado las mallas originales y animación; no se declara fotorrealismo alcanzado.
- No se ha ejecutado un render WebGL real, una sesión Quest 3 ni una grabación de dos participantes. La selección mediante frusta XR/cámara real, rendimiento y aspecto gráfico requieren validación en el visor.
- La optimización recorta dibujo y actualización de instancias; no descarga automáticamente texturas de GPU ni realiza oclusión por edificios.
