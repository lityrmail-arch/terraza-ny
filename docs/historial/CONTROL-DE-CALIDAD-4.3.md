# Control de calidad 4.3
- Sintaxis: scripts JS y MJS verificados con Node 22.
- Pruebas analíticas: 13 casos heredados de oclusión/rutas, 4 casos de histéresis LOD, movimiento de pie de apoyo, y 96 + 864 poses de cinemática inversa de piernas (longitudes y alcance). 
- Simulación de escena: 120 edificios, 28 coches, 32 peatones, 404 lotes estáticos. Instancias dinámicas: 1465 vista completa, 653 vista parcial, 812 detalle lejano, 0 fuera de campo, 1465 tras restaurar la vista; oclusión controlada correcta. La simulación no es medición gráfica.
- Se verificaron 83 imágenes y referencias locales de entrada y motor activos. SHA-256 por archivo.
- No se incorporaron modelos GLB externos: fallaron DNS y descarga de recurso. Los coches/peatones siguen siendo modelos procedurales. No se verificaron shaders ni apariencia o FPS en WebGL/Quest 3, ni se realizó una sesión WebRTC real. El movimiento de los pies se valida matemáticamente, no visualmente; puede haber deslizamiento en los cambios de sentido. Las sombras son aproximaciones de contacto, no sombras físicas. La oclusión de 4.2 conserva sus límites.
