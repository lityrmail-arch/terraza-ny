# Control de calidad — Terraza NY 3.8

- `node --check`: main.js, city-world-v38.js, layered-world.js, solo-seguro.js, OK.
- Prueba de construcción simulada de geometría y actualización de elementos animados, OK (ver comandos del desarrollador).
- Recuento probado: 120 edificios, 26 materiales de fachada, 38 árboles, 8 escaparates, 28 coches, 18 peatones, dos ferris, 82 farolas, 933 ventanas adheridas a edificios. El recuento depende de la semilla determinista de la ciudad.
- Entradas v3.1 a v3.7 redirigen a v3.8; la portada, `entrada-3-8.html` y los archivos de recuperación se actualizaron.
- Inventario de referencias estáticas de imágenes y ZIP comprobado.
- Prueba adicional de apertura mediante navegador automatizado intentada, pero el contenedor bloquea la navegación a `http://127.0.0.1` y `file://` con `ERR_BLOCKED_BY_ADMINISTRATOR`; por ello no existe captura ni comprobación gráfica de esta entrega.
- **No comprobado en hardware:** compilación y captura visual real con GPU WebGL/Quest 3, FPS, sincronización de dos Quest ni pruebas de grabación de una sesión en vivo.
- **No verificado:** que alcance nivel fotorrealista comparable a Virtual Desktop; esta entrega es una mejora de materiales y complejidad de escena, no un producto certificado.
