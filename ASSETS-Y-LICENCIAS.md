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
