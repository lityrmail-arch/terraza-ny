# Terraza NY 4.4 · Brooklyn nocturno · paquete acumulativo

## Instalación en GitHub Pages

1. Extrae el ZIP y **sustituye todos los archivos** del repositorio `terraza-ny` (no mezclar carpetas anteriores).
2. Abre `https://lityrmail-arch.github.io/terraza-ny/entrada-4-4.html?revision=440` una vez publicado.
3. Pulsa **Preparar estudio**, después **Entrar solo en VR** o crea una sala. Se mantiene **B · Ciudad 3D** como ambiente principal y A como respaldo.

## Cambios heredados de 4.2

- Oclusión conservadora de vehículos y peatones: 120 cajas opacas de edificios; se omite un actor únicamente si todo su volumen ampliado queda cubierto por el mismo bloque opaco para cada cámara activa. No se ocultan por oclusión los edificios ni se descargan texturas. El frustum por sectores sigue activo.
- Peatones de ida y vuelta, ropa y piel coherentes en extremidades; los vehículos usan carriles separados por sentido, velocidad común y separación uniforme por carril. Los reflejos de barcos mantienen su trayectoria después de sesiones largas.
- Diagnóstico muestra cantidad de actores ocultos por edificios. No se descargaron modelos externos: no hay fotogrametría nueva. No se verificó el aspecto en Quest.

## Cambios heredados de 4.1

- Visibilidad por cámara: se compactan las listas de coches y personas antes de dibujar; se omiten las piezas de actores fuera del campo visual. Las rutas siguen dependiendo del reloj global, sin reiniciar cuando vuelven a verse.
- Estereoscopía: unión del campo visual de ambos ojos usando la pose XR actual; margen conservador alrededor de la vista y respaldo de todos los actores si no se dispone de pose. Si se graba vídeo, se añade su cámara al conjunto visible.
- Arquitectura: lotes estáticos de ventanas, farolas, árboles y marcas subdivididos en celdas de 64 m. Los edificios individuales y los lotes usan la comprobación de frustum del motor. Esto no es carga bajo demanda de las texturas ni oclusión geométrica detrás de edificios.
- LOD: tres niveles según distancia (coches 110/220 m, peatones 75/150 m); los detalles pequeños se omiten a distancia, conservando luces y siluetas principales. No se afirma un ahorro de FPS hasta medirlo en Quest.
- Coches: nueva carrocería original de superficie continua y sección variable en vez de una caja extruida. Peatones: tejidos procedentes del material de lino original, cabeza elipsoidal y extremidades con articulación de rodillas y codos.
- El panel de diagnóstico muestra los coches y peatones seleccionados para las cámaras activas. Se conserva la opción B por defecto y toda la funcionalidad del podcast.

## Cambios heredados de 4.0

- Nuevo espacio arquitectónico en la parte posterior de la terraza: salón nocturno acristalado, cubierta de listones, perfiles de cobre, iluminación indirecta y cuatro conjuntos de jardineras con hojas texturizadas. Incluye losa y soporte arquitectónico reales bajo el pabellón.
- Ferris con puente de mando acristalado, montantes, escotillas, defensas y salvavidas tridimensionales. Siguen las rutas animadas del East River.
- 28 coches con más piezas visibles (cristales laterales, pilares, luces de posición y barras en techo para SUV/furgonetas). Los detalles comparten geometrías instanciadas para no multiplicar llamadas de dibujo.
- Abrigos de peatones con hombros, cintura y faldón en una sola malla instanciada en lugar de una cápsula uniforme.
- Agua nocturna con tres escalas de normales y mayor fragmentación del reflejo, sin sustituir el río 3D por una foto plana.
- Corrige **tres inconsistencias de versiones previas**: `index.html` invocaba `main.js?v=380`, el reset usaba `revision=370`, y enlaces de diagnóstico/entrada segura apuntaban a la 3.6. Ahora todos apuntan a la entrada activa 4.3.
- Conserva PeerJS, WebXR, modo director, grabación de audio/vídeo, invitaciones y público VR.

## Calidad y límites reales

- Los modelos de coches, peatones y ferris son **originales geométricos** más detallados, NO fotogrametría ni modelos escaneados. Las texturas proceden de los recursos originales de la aplicación. No se ha empleado contenido de Google Maps/Street View ni de Virtual Desktop.
- La escena es una **interpretación artística**, no un gemelo digital de Brooklyn.
- Las pruebas automáticas de JavaScript, enlaces y recursos no sustituyen una prueba gráfica WebGL ni la medición de FPS en Quest 3. No se garantiza equivalencia visual con Virtual Desktop.
- Three.js r160 sigue necesitando acceso a `cdn.jsdelivr.net` al pulsar **Preparar estudio**; la página de arranque y la entrada VR independiente se mantienen utilizables sin esta dependencia.

Ver `CONTROL-DE-CALIDAD-4.3.md` para pruebas y `ASSETS-Y-LICENCIAS.md` para origen de recursos.


## 4.3
Marcha con cinemática inversa, sombras de contacto de actores, cabina curva con techo pintado y umbrales LOD con histéresis. Todos los elementos nuevos son originales procedurales; no se descargaron GLB externos. Entrada: `entrada-4-4.html?revision=440`.

## 4.4 · Carga opcional de modelos GLB texturizados

El escenario base se abre sin esperar a recursos adicionales. Después se intenta cargar un sedán (Mint, CC0) y un peatón de marcha animada (Innerscene/MakeHuman, CC0) de forma secuencial. Solo se utilizan en determinados actores cercanos visibles, respetando la oclusión y la cámara de grabación. No se envían datos de sala al proveedor. El navegador realiza peticiones de archivos a los proveedores; la conexión, los permisos CORS y el formato pueden impedir que se carguen. El diagnóstico muestra los estados y el número de sustituciones visibles.

Los GLB no están incluidos en este ZIP, por bloqueo de descarga en el entorno de desarrollo. No se pudo validar su orientación, materiales o animación en el motor real. Si se necesitan archivos locales para evitar CORS, se pueden descargar desde las páginas de origen y colocar como `modelos/sedan.glb` y `modelos/sam.glb` en el repositorio (no es necesario para el modo base). El motor intenta primero las rutas locales. No usar el sistema como prueba de fotorrealismo alcanzado.
