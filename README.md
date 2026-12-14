# Terraza NY 4.9 · Podcast VR

Paquete completo, con raíz limpia y ambiente Brooklyn 3D por defecto. El acceso permanente ya no cambia con la versión.

## Publicación

1. Guarda una copia de seguridad del repositorio `terraza-ny` y de tus grabaciones.
2. Sustituye **el contenido publicado completo**, eliminando los archivos antiguos que no están en este paquete. Conserva la configuración de GitHub y la carpeta oculta `.git` si trabajas con Git local. No mezcles las versiones ni subas el ZIP sin descomprimir.
3. Sube los cuatro archivos de raíz y las cinco carpetas manteniendo su estructura. Publica en la misma rama/carpeta de GitHub Pages que utilizabas antes.
4. Abre https://lityrmail-arch.github.io/terraza-ny/ (o `index.html?revision=490`). Pulsa **Preparar estudio**, después entra en VR o crea una sala.

## Organización

- `index.html`: entrada permanente del podcast, incluida la realización y el público VR mediante parámetros de URL.
- `404.html`: recuperación y redirecciones de direcciones antiguas de GitHub Pages. Preserva la consulta (sala, modo) y el hash cuando procede.
- `manifest.webmanifest`: configuración PWA e iconos.
- `app/`: motor del podcast y visibilidad compartida.
- `ambientes/brooklyn/`: ciudad 3D, catálogo de recursos, imágenes por tipo y directorios de modelos de coches y personas.
- `ambientes/panoramico/`: panorama original de respaldo A y su escena.
- `recursos/`: iconos y materiales del estudio compartidos.
- `herramientas/`: recuperación, modo seguro, diagnóstico y pruebas; scripts de desarrollo separados.
- `docs/`: licencias, informe actual, historial de documentación y sumas SHA-256.

Solo existe una entrada al estudio. No hay copias antiguas del motor ni páginas `entrada-...` y `recuperar-...` repetidas. Las direcciones antiguas se redirigen mediante el 404 personalizado cuando el alojamiento lo sirve. No es una redirección HTTP del servidor; requiere JavaScript. Para acceso directo a recuperación: `herramientas/recuperar.html`.

## Modelos 3D y visibilidad

Conserva la visibilidad por sectores, ambos ojos, cámara de grabación, oclusión y LOD. Los modelos opcionales GLB ahora se asignan por cercanía y visibilidad, con un máximo de ocho instancias reutilizables por categoría y margen de estabilidad. Los turismos elegibles y peatones cercanos compiten por esos recursos. Los modelos lejanos o ausentes mantienen el respaldo geométrico. El cargador valida GLB 2.0 autocontenido y vuelve a probar la fuente remota si el archivo local falla incluso al interpretar sus datos.

Los binarios externos no están incluidos: las dos descargas fallaron por resolución DNS. Si se obtienen desde sus páginas de origen, las rutas locales son `ambientes/brooklyn/modelos/coches/sedan.glb` y `ambientes/brooklyn/modelos/personas/sam.glb`. No hace falta incorporarlos para usar la escena base. El navegador intenta cargar estos recursos localmente y luego desde las fuentes remotas. Su aspecto, orientación y animación siguen sin verificarse en WebGL real.

## Pruebas y limitaciones

Consulta `docs/CONTROL-DE-CALIDAD-4.9.md` y `docs/CONTROL-DE-CALIDAD-4.8.md` y `docs/ASSETS-Y-LICENCIAS.md`. Los documentos del historial conservan las rutas y las afirmaciones de sus versiones originales, no son instrucciones de instalación actuales. El navegador de ensayo bloqueó la navegación local; no se validó el renderizado gráfico, FPS, grabación o WebRTC extremo a extremo en Quest 3. La escena no se presenta como fotorrealismo equivalente a Virtual Desktop.

## Importación local de modelos (4.8)

En **Preparar estudio → Diagnóstico y recuperación → Importar modelos GLB locales** puedes elegir un archivo GLB autocontenido para un coche y otro para una persona con animación de marcha. Elige la dirección frontal del coche o persona (+Z, -Z, +X, -X); la longitud del coche se escala según ese eje. La dirección supuesta es +Z. Usa glTF 2.0 sin Draco/KTX2 ni dependencias externas (no se incluyen decodificadores adicionales). Por defecto se utiliza solo en esta sesión, sin subir el archivo a GitHub o a otro servidor. Si marcas «Recordar los modelos», se guarda en IndexedDB y se intenta restaurar antes de las descargas en futuras sesiones del mismo navegador y dirección. Puedes borrar esa copia desde el mismo menú; el modelo actual permanece hasta recargar. La orientación frontal se elige antes de importar. El navegador puede eliminar datos almacenados o rechazar el guardado por falta de espacio. Si quieres que todos los participantes utilicen los modelos, publica los archivos en las carpetas de modelos descritas arriba, previa verificación de sus licencias.

El agua usa un atlas de 2048 × 512 con las formas y las texturas de color y emisión de las fachadas, ventanas y farolas; incluye las secciones de las dos torres emblemáticas. El atlas se reconstruye después de que se decodifiquen las texturas. Los rayos reflejados de cada ojo se aproximan sobre la ribera y las líneas de iluminación del puente. Las estelas en V nacen por detrás de los dos ferris según su sentido de navegación. El término Fresnel utiliza un coeficiente F0 de 0,0204. No es una reflexión planar exacta ni trazado de rayos. El shader se ha compilado y enlazado en Mesa de escritorio sin los dos fragmentos de salida propios de Three.js; su apariencia final en WebXR no está validada.

La imagen de iluminación ambiental se conserva como fuente común para el motor y la grabación, evitando compartir un destino de render de una GPU con otro contexto WebGL.

## Captura real de la escena (4.8)

Fuera de VR, después de **Preparar estudio**, abre **Diagnóstico y recuperación → Guardar captura real del escenario (PNG)**. Puedes girar la vista arrastrando sobre el lienzo antes de capturar. Se guarda el fotograma que realmente ha dibujado el motor a su resolución de escritorio, sin el menú HTML; no es una recreación generada. Durante una sesión inmersiva utiliza la captura nativa del visor. Si el motor o la ciudad fallan, el botón no debe fingir una captura válida. La codificación PNG se ha probado en Canvas 2D real y el contrato se ha probado con un lienzo simulado, pero no el fotograma WebGL de la aplicación.

## Arranque protegido (4.9)
Si se muestra «Failed to fetch dynamically imported module», verifica que `app/main.js`, `app/visibilidad.js` y `app/captura.js` estén publicados en la carpeta `app/` del repositorio (no dentro de otra carpeta ZIP). El inicio ahora verifica las respuestas HTTP y MIME de los módulos del ambiente seleccionado y prueba tres proveedores de Three.js r160. Los modelos GLB opcionales aún dependen de su propia conexión externa. Si el motor falla después de iniciar, recarga antes de reintentar. La entrada segura continúa disponible.
