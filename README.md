# Terraza NY 5.3 · Podcast VR — Fotorrealismo integral

La base inmediata es la 5.2, que deriva de la 5.1, que conserva los cinco modelos GLB aportados por el usuario y la infraestructura reconstruida. La 5.2 mejora la iluminación nocturna, los reflejos de materiales, el cielo y el agua. La última versión confirmada en Quest por el usuario es la 4.9. Se incluyen siete GLB locales (cinco recursos y dos LOD humanos); no se necesita descargar los modelos desde sus bibliotecas.

## Cambios de la 5.3

- 16 mapas WebP nuevos (512² o 1024²) para hormigón, madera, acero, cubierta antideslizante, césped y corteza. Color en sRGB; normal y rugosidad en espacio lineal. Procedurales, no fotografías ni fotogrametría. Se reutilizan texturas entre materiales compatibles.
- Asfalto menos brillante, escala de normales y rugosidad ajustada; hormigón y madera con relieve, granito en cornisas, tablero del puente con textura, placas y pernos instanciados.
- Ferris con material de cubierta, casco pintado, ventanas de extremo con huecos verdaderos, defensas y cornamusas. Se mantienen las rutas, cascos y dimensiones.
- Agua con perturbación de reflejo dependiente de Fresnel y estelas con variación de fase, cielo con brillo urbano orientado hacia Manhattan. Se mantienen reflejos planares experimentales y atlas de respaldo.
- Árboles con corteza, césped con relieve y copas de tres planos de recorte alfa; no son árboles volumétricos escaneados. Nogal del estudio con relieve sutil.
- Los siete GLB de la 5.2 se mantienen byte por byte; filtrado anisotrópico de sus texturas en el cargador. Los dos edificios adaptados conservan los bloques binarios originales verificados contra los archivos nuevamente aportados. No se añaden modelos externos.
- No se cambian controles, rutas, grabación, salas ni el entorno alternativo A. Se conservan dependencias CDN y presupuestos de actores. Los cambios pueden tener coste adicional de memoria y GPU; no se han medido en Quest.

## Publicación (GitHub Pages)

1. Guarda una copia de tu 4.9. Extrae el ZIP. No subas el ZIP como archivo ni crees otra carpeta envolvente.
2. Sube desde la raíz del repositorio conservando las subcarpetas. Primero `ambientes/` (divídela por `brooklyn/imagenes/`, `brooklyn/modelos/`, archivos JS y `panoramico/`; conserva las rutas). Después `app/`, `recursos/`, `herramientas/`, `docs/` y finalmente los cuatro archivos de raíz. No superes los 100 archivos por subida web ni 25 MiB por archivo. Si usas GitHub Desktop puedes hacerlo en un solo commit. Verifica que la rama y `/(root)` de Pages sean correctos.
3. Abre https://lityrmail-arch.github.io/terraza-ny/?revision=530 y comprueba la versión 5.3. Pulsa Preparar estudio; consulta Diagnóstico y recuperación. Espera a que terminen las cargas de GLB antes de pulsar Entrar en VR. Si un GLB falta, el diagnóstico indica la incidencia; no confundas los modelos de respaldo con los nuevos.
4. Comprueba que Coche, Persona, Maya, los dos LOD y ambos Edificios indiquen «disponible (incluido en aplicación)». El contador de edificios GLB debe alcanzar 120; coches y peatones varían según la mirada. La geometría base se mantiene como protección de errores. La opción A sigue disponible.

## Raíz limpia

`index.html`, `404.html`, `manifest.webmanifest`, `README.md`; carpetas `app/`, `ambientes/`, `recursos/`, `herramientas/`, `docs/`. Brooklyn tiene imágenes clasificadas y `modelos/coches/`, `modelos/personas/`, `modelos/edificios/`. La opción A está separada en `ambientes/panoramico/`. No se introducen entradas o recuperaciones numeradas. La entrada permanente conserva parámetros de sala y modo.

## Recursos y motor

- 28 actores de tráfico usan el sedán GLB original, con materiales y variantes de pintura de su atlas de color. Se conservan luces y trayectorias. El sedán es una malla estática: sus ruedas no tienen un rig separado.
- 32 actores peatonales alternan Sam y Maya. Los originales se conservan; las versiones de distancia derivan de su malla, UV, pesos y animación `Walk_Relaxed`, con 26.297 y 29.112 triángulos. Se reservan cuatro puestos de geometría completa para actores próximos visibles; los demás usan sus LOD. Las animaciones y texturas son propias de los GLB aportados, no un recorte 2D.
- Dos edificios de malla texturizada se instancian en 120 lotes. Se adaptan a los tamaños y se añaden mapas de emisión nocturna derivados de las UV y el color de sus fachadas. Los edificios distantes usan geometría reducida y materiales compartidos. Los hitos específicos (One World Trade Center y Woolworth) siguen siendo interpretaciones procedurales. La distribución es artística, no un levantamiento GIS.
- Puente: dos torres con huecos góticos extruidos, arquivoltas, granito con mapas 2K de color, normal y rugosidad, cuatro cables principales, 176 tirantes, 296 suspensores, celosías, paseo central y dos carriles (escena comprimida). Calles: mosaico del asfalto original, marcas desgastadas, bordillos, cruces y drenajes; las superficies se separan en las intersecciones. Ferris: dos catamaranes de 24,7 m de plataforma, cascos curvos cerrados, interiores, luces y estelas coherentes. Las rutas de navegación evitan las pilas. Son recursos modelados originales, no escaneos ni reproducciones métricas exactas.
- Agua: nuevo pase experimental de reflexión planar de la escena, por cámara/ojo, en un destino de resolución limitada; normales animadas, Fresnel y estelas en V. El atlas anterior permanece como respaldo. Puede fallar o reducir rendimiento en Quest; no se presenta como trazado de rayos ni reflejo perfecto.
- Visibilidad: sectores, frustum de ambos ojos y de la cámara de grabación; oclusión conservadora de actores mediante el volumen interior de los edificios; geometría de distancia. No se cargan ni descargan texturas cada vez que se mueve la cabeza.
- Se conserva el motor de podcast, salas, grabación, espectadores y recuperación de 4.9. Importación GLB manual opcional: Diagnóstico y recuperación; si eliges guardar un modelo, persiste en este navegador. Se prioriza una copia guardada explícitamente por el usuario. Si se desea restaurar los modelos de serie, borra esa copia y recarga.

## Iluminación y materiales 5.2

- Seis mapas de emisión de 2048 × 2048 derivados de los mapas nocturnos de ambos GLB. Cuatro patrones por tipo, incluyendo el original, asignados por sector sin multiplicar las instancias. No se incorporan edificios externos nuevos.
- Irradiancia lineal de 1024 × 1024 calculada para la azotea desde las tiras perimetrales y luminarias de la pérgola; el pavimento y la madera reutilizan materiales originales. Se añaden iluminación local, destellos de farolas más pequeños y una luna de tamaño angular aproximado. No son escaneos nuevos ni una simulación completa de iluminación global.
- Sonda de reflexión cúbica experimental: seis caras de 128 píxeles capturadas una vez desde el estudio, después de cargar los GLB, fuera de VR. El río y el mobiliario del estudio se ocultan temporalmente durante esa captura. La sonda solo se usa para iluminar/reflejar materiales en B, no como fondo visible. Si falla o todavía no se ha capturado, se mantiene la textura de ambiente anterior. La grabación por un segundo contexto WebGL conserva esa textura anterior. Antes de entrar, consulta en Diagnóstico si indica «Sonda de materiales: capturada». No se ha podido ejecutar esa captura con Three.js real aquí.
- El reflejo planar del agua se atenúa en ángulo vertical y en bordes del mapa. En XR se limita a una actualización de ojo por fotograma, manteniendo buffers independientes y espaciando la frecuencia si bajan los FPS estimados. No se garantiza un aumento de FPS sin medición en el visor.

## Captura y pruebas

Fuera de VR, después de terminar las cargas, utiliza Diagnóstico y recuperación → Guardar captura real del escenario (PNG). Durante VR, utiliza la captura nativa de Quest. La verificación visual de esta versión completa y la medición de FPS requieren la ejecución WebGL/WebXR real. Las pruebas realizadas están detalladas en `docs/CONTROL-DE-CALIDAD-5.3.md`. No se afirma equivalencia visual con Virtual Desktop.

Three.js r160 y sus cargadores continúan siendo dependencias CDN. Los siete archivos GLB y sus texturas embebidas sí están incluidos localmente. No se han usado recursos de Google Maps ni de Virtual Desktop. Consulta las procedencias en `docs/ASSETS-Y-LICENCIAS.md`.
