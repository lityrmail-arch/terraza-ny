# Terraza NY · Podcast VR 2.6 — dos ambientes para comparar

Aplicación WebXR completa, preparada para subir a GitHub Pages. **No es una copia ni una modificación de Virtual Desktop**: es el mismo estudio de podcast con dos fondos de prueba.

## Elegir ambiente

- **Híbrido (A)**: fotografía 360 de la terraza, tráfico lejano como luces animadas, y set de podcast 3D. Más natural en la arquitectura, menos paralaje real en la ciudad.
- **Ciudad 3D (C)**: geometría 3D para terraza, barandillas, edificios, carreteras, 64 coches y 58 peatones animados. Más profundidad al girar la cabeza, pero la estética es una recreación estilizada, no fotorrealismo.

El selector está en la pantalla principal, también en **MENÚ VR → Cambiar a Ciudad 3D / Híbrido**. Se mantiene la grabación, audio entre dos Quest, selector de cámaras, modo de realización y controles A=REC, X=MENÚ.

La **cámara general** ha sido situada para incluir a los dos participantes con la ciudad al fondo.

Para comparar: primero prueba la terraza Híbrida en Quest 3; cambia a Ciudad 3D desde el menú; revisa FPS en «Diagnóstico y versión». Si aparece una bajada importante, vuelve al modo híbrido. Cada casco no debe superar un gasto térmico o de GPU excesivo.

## Publicación

Sube **todos** los archivos del ZIP a la raíz del repositorio GitHub Pages, incluido `city-world.js` y las dos imágenes `terraza-360-v24.webp` (4K) y `terraza-360-v25.webp` (8K reescalada). La web selecciona automáticamente la textura compatible con el máximo de la GPU.

La foto 8K procede de ampliación de la imagen 4K: tiene más píxeles pero **no contiene detalle óptico nuevo**. La modalidad Ciudad 3D tampoco pretende reproducir a escala exacta Manhattan. Ambas son pruebas visuales con rendimiento por confirmar en Quest 3.

## Verificación

Se verifica sintaxis de los módulos, presencia de recursos, estructura y apertura del ZIP. No se puede afirmar que la experiencia haya sido validada en dos Quest 3 sin prueba real.
