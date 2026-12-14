# Control de calidad · Terraza NY 4.0

**Fecha:** 14 diciembre 2026. **Base:** Terraza NY 3.9 completa, sin reescribir la lógica de salas, WebXR ni grabación.

## Comprobaciones completadas

- `node --check`: sin errores en `main.js`, `city-world-v40.js`, motor anterior, mundo alternativo y entrada segura.
- 22 scripts embebidos de HTML comprobados con parser JavaScript.
- 82 archivos gráficos verificados mediante apertura y decodificación de sus encabezados.
- Rutas locales `script`, `link`, `img` y `href` de HTML existentes.
- Pantalla `entrada-4-0.html`: opción B seleccionada, versión de importación `main.js?v=400` y recuperación con revisión 400.
- Prueba **simulada de construcción/animación JavaScript** con dobles del motor Three: 120 edificios, 28 vehículos, 32 peatones, 2 ferris; más de 240 actualizaciones; instancias de modelos con índices dentro de rango. Confirmada presencia del nuevo pabellón y del puente. Esta es una prueba del flujo lógico, **no de renderizado**.
- Prueba de creación detectó inicialmente un material de jardineras utilizado antes de inicializarse. Se corrigió y se volvió a ejecutar toda la simulación correctamente.
- Versiones 3.1–3.9 redirigen a 4.0 conservando parámetros `sala` y `modo` de la URL; `diagnostico.html` y `solo-seguro.html` vuelven a 4.0.
- Integridad del ZIP y recuento final comprobados tras empaquetar.

## Pendiente de validar en Quest 3

- El navegador automatizado de este entorno bloqueó incluso `http://127.0.0.1` con `ERR_BLOCKED_BY_ADMINISTRATOR`. No se pudo ejecutar Three.js ni compilar los shaders de agua sobre la GPU.
- No se verificó visualmente la escena estereoscópica ni FPS, temperatura, consumo de memoria y calidad de texturas en Meta Quest 3.
- No se realizó sesión real de podcast entre dos cascos; no se afirma que se haya verificado la grabación con dos participantes.
- Las variaciones de modelos (barcos, coches, personas) son geometría original. **No equivalen a fotogrametría ni a fotorrealismo certificado.**
- Three.js r160 continúa cargándose desde CDN al preparar estudio; conexión inicial a Internet necesaria. El acceso VR independiente `solo-seguro.html` no depende de esa biblioteca.
