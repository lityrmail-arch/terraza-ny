# Control de calidad 4.2

- Prueba de geometría analítica (`test-occlusion-42.mjs`): 13 aserciones, correctas. Cobertura completa, borde parcial, objeto delante, encima o intersectando, unión de cámaras, trayectoria y módulo.
- Prueba de escena con mock de la API Three.js (`test-scene-42.mjs`): 120 edificios opacos, 28 coches, 32 peatones, 404 lotes estáticos; 1.657 instancias dinámicas con vista completa, 724 con vista parcial simulada, 756 con LOD lejano, 0 fuera de campo y 1.657 al restaurar. La interfaz de oclusión recibe las 120 cajas y oculta/restaura los actores en el caso controlado.
- No se ha medido una reducción real de FPS ni renderizado WebGL. Estas pruebas son matemáticas y de construcción simulada, no capturas del producto.
- Oclusión solo de actores dinámicos por edificios opacos de forma conservadora; el resto utiliza frustum. No es streaming de recursos ni oclusión general de arquitectura.
- Los modelos permanecen geométricos. Descarga de recursos externos y Three.js fallida en el entorno (DNS/red); no se incorporaron modelos nuevos externos. El visor necesita acceso al CDN existente.
- Los carriles mantienen separación en tramos rectos individuales; no se simulan semáforos, cruces ni giros completos. Los peatones cambian de sentido al final de su trayecto.
