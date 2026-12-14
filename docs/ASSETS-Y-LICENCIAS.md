# Procedencia de recursos · 3.9

- Fotos de base de las fachadas `fachada-*-34.webp`, sus máscaras emisivas y de rugosidad: **recursos originales del proyecto**, generados anteriormente, no capturas de edificios reales.
- 12 nuevas `fachada-*-38-[a,b].webp` y 12 mapas emisivos: modificaciones originales a **621×621**, igual al tamaño de las imágenes fuente. Se modifica tono/exposición y patrón de luz; **no se afirma mayor resolución ni adquisición fotográfica real**. Roughness reutiliza archivos originales de 3.4.
- `arbol-ribera-hojas-38.webp`: textura de 1024×1024 con canal alfa dibujada mediante algoritmo propio (hojas, ramas y sombras). No es una fotografía ni un escaneo botánico.
- Los materiales de agua, asfalto, cielo, ferris, coches y peatones heredan recursos originales de entregas anteriores y modificaciones propias de shader.
- Las figuras, edificios, árboles, comercios y puente son geometría 3D creada por código.
- No se han descargado ni incluido assets de Google Maps/Street View ni de Virtual Desktop. Tampoco se han añadido librerías 3D ajenas nuevas.
- Three.js r160 se carga desde CDN: su licencia MIT corresponde a la librería original.

## Nuevos recursos 3.9

- `paseo-brooklyn-piedra-39.webp` y `muelle-brooklyn-hormigon-39.webp`, con sus mapas `-normal` y `-rugosidad`: obras originales procedurales de 2048×2048 píxeles, confeccionadas con ruido multiescala y juntas sintéticas. No se ha aumentado por interpolación la resolución de una fotografía antigua. No se deben describir como capturas de materiales reales ni fotografías.
- La geometría del paisaje, ferris, vehículos, peatones y sus rutinas de movimiento son código del proyecto. Sin imágenes extraídas de Google Maps, Google Street View ni Virtual Desktop.
- Para materiales externos de dominio público futuro, consultar ambientCG o Poly Haven (ambos publican recursos CC0). **No se incluyeron descargas externas en esta versión.**

## Recursos añadidos en 4.0

- No se incorporan texturas de terceros. Los árboles, la piedra, el vidrio, los metales y las imágenes de base son los recursos originales incluidos desde versiones anteriores.
- La arquitectura trasera, los elementos de ferri, la carrocería, el abrigo de peatones y las variaciones de shader son geometrías/código originales.
- Se investigó la biblioteca CC0 de Poly Haven, pero **no se descargaron ni se atribuyen nuevos modelos escaneados** en esta entrega.

## Recursos añadidos en 4.1

- `ropa-tejido-41.webp`: recorte a escala original del lino de `sillon-lino.jpg`, neutralizado para teñir las prendas por instancia. No es una captura de una persona.
- Carrocería de sección variable y articulaciones humanas: geometría original del código. No se incorporan modelos GLB de terceros; el entorno de ejecución no pudo descargar archivos binarios externos.

## 4.2
No se incorporaron recursos gráficos de terceros. Se conservan los materiales anteriores; las mejoras son de código y movimiento.


## 4.3
Marcha con cinemática inversa, sombras de contacto de actores, cabina curva con techo pintado y umbrales LOD con histéresis. Todos los elementos nuevos son originales procedurales; no se descargaron GLB externos. Entrada: `entrada-4-3.html?revision=430`.

## 4.4 · Recursos opcionales (no empaquetados)
- Silver Sedan Car, Mint, CC0: https://mint.gg/free-3d-models/silver-sedan-car — 19.736 triángulos, mapas integrados, estático. URL de modelo publicada en el código de inserción de la ficha.
- Relaxed walk – Sam, Innerscene, basado en MakeHuman CC0: https://www.innerscene.com/tools/library/3d-parts/relaxed-walk-sam-3d-person-animated-732f1206 — marcha en el sitio de 2 s, velocidad equivalente 1,3 m/s. URL de descarga de la ficha.
- No se descargaron ni se verificaron los binarios. Carga opcional en navegador o local. La orientación +Z supuesta de los modelos requiere verificación visual. No se han usado imágenes de Google ni de Virtual Desktop.

## 4.5 · Reorganización
Se conservaron los 83 archivos de imagen, sin modificar sus bytes. Sus rutas cambiaron a `ambientes/brooklyn/imagenes/`, `ambientes/panoramico/imagenes/` y `recursos/`. No se incorporaron binarios GLB: las dos descargas volvieron a fallar por DNS. Las rutas locales vigentes son `ambientes/brooklyn/modelos/coches/sedan.glb` y `ambientes/brooklyn/modelos/personas/sam.glb`. Las rutas anteriores en el historial corresponden a paquetes retirados.

### 4.6
No se incorporaron recursos externos nuevos: el intento de descarga del sedán volvió a fallar por DNS. La importación local no concede derechos sobre los archivos elegidos; solo permite usarlos en la sesión. Se mantienen los recursos gráficos anteriores sin modificación de sus bytes.

## 4.7
No se añadieron recursos gráficos de terceros: los dos servidores de modelos siguen inaccesibles desde el entorno de trabajo. El atlas de reflejos se construye al iniciar a partir de geometría y luces originales de la ciudad. La importación GLB guardada localmente es voluntaria; no modifica las licencias de los recursos ni los publica. Se conservan las imágenes del ZIP anterior.

## 4.8
No se incorporaron nuevos recursos externos. Se reutilizan las imágenes de fachada y emisión existentes en el atlas del río; el oleaje, reflejo del puente y estelas son cálculos originales. Las capturas PNG son exportaciones del fotograma generado por la aplicación, no imágenes de referencia.

## 5.0 · Modelos aportados por el usuario
Por primera vez se incluyen físicamente los cinco archivos GLB suministrados por el usuario. Procedencia declarada en la conversación previa: Mint (Silver Sedan Car, New York City Building, Glass Office Building) e Innerscene (Relaxed Walk Sam y Maya, personajes basados en MakeHuman). Sus fichas se identificaron como CC0 en la investigación anterior; no se ha podido verificar nuevamente cada texto de licencia ni recuperar metadatos externos por falta de conexión. Se conservan los metadatos glTF de los archivos. Verificar las condiciones concretas antes de una redistribución comercial si hubiera discrepancias.
- Sedán, Sam y Maya originales: bytes y SHA256 idénticos a las entregas del usuario.
- Histórico y oficina: geometría y texturas originales, mapas emisivos derivados de su color y posición de UV y ajuste de metalicidad.
- Sam/Maya LOD: reducción por agrupación de vértices preservando UV, hueso dominante, pesos y clips; texturas de distancia de hasta 1024 píxeles. No son escaneos nuevos.
- Cuatro variantes de color de la carrocería, a la resolución original del atlas del sedán. Los recursos de calles, puente, barcos, cielo y agua proceden del proyecto anterior. No se han extraído imágenes de Street View ni recursos de Virtual Desktop.


## 5.1 · Infraestructura
- `infraestructura.js`: modelado original de torres, cables, celosías y catamaranes. Referencia arquitectónica: NYC DOT, https://www.nyc.gov/html/dot/html/bridges/brooklyn_bridge.shtml . No se reutilizan sus fotografías.
- Granito 2K (color, normal, rugosidad), acero pintado del casco 2K y pintura vial 512: materiales sintéticos originales.
- `asfalto-ciudad-51.webp`: mosaico 2K compuesto con cuatro regiones de la textura original de 1024 × 1024 y variación tonal; no es una nueva fotografía 2K.
- Los siete GLB y las texturas existentes se conservan. No se han descargado fotografías o modelos externos nuevos.

## 5.2 · Iluminación
- Se conservan los siete GLB sin modificar sus bytes. Seis WebP de emisión derivadas de sus mapas nocturnos de la 5.1, sin cambiar las UV ni su resolución.
- Irradiancia calculada analíticamente a 1024 × 1024; madera de la pérgola derivada de `mesa-nogal.jpg` a su tamaño original. La sonda cúbica se genera en el navegador a partir de la escena, no es una nueva fotografía.
- No se incorporan nuevos modelos, fotografías externas ni contenido de Virtual Desktop o Google Maps.

## 5.3 · Materiales y detalle
- 12 mapas derivados del paquete procedural `VR_materiales_PBR_preliminares.zip` entregado en el proyecto: hormigón, acero cepillado, madera y cubierta antideslizante (color, normal y ORM). Cuatro mapas de césped y corteza generados con ruido periódico. No se incorporan escaneos ni recursos de Virtual Desktop.
- Los siete GLB incluidos son idénticos a 5.2; tres coinciden exactamente con los originales aportados y los dos edificios conservan geometría y bloques binarios originales con adaptaciones emisivas previas.
