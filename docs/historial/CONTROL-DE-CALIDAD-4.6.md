# Control de calidad 4.6

- Base: ZIP organizado 4.5, extraído sin archivos residuales; cuatro archivos y cinco carpetas en la raíz.
- Cambio: importación local de GLB por sesión, límite de 95 MiB por recurso, validación de estructura, mallas, dimensiones y animación, sustitución atómica y protección frente a cargas simultáneas. El cargador limita los bytes recibidos por streaming. No se añaden modelos externos descargados; DNS falló.
- Agua: la dirección de los reflejos aproximados se calcula en relación con el observador. No se ha compilado el shader en una GPU real.
- Pruebas Node: sintaxis de módulos; rutas y conservación de sala y modo; visibilidad, LOD, 960 poses IK; simulación de ciudad y sustitución de modelos; pruebas de importación con GLTFLoader simulado (válido, inválido, ausencia de animación, tamaño y carrera de cargas). No equivalen a una ejecución real de WebGL.
- Se conserva el escenario base, las funciones de podcast y su dirección permanente. WebXR, WebRTC, FPS, grabación, orientación y apariencia de los GLB y calidad visual aún no verificados en Quest 3.
