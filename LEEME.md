# Terraza NY · Podcast VR 2.2 — Terraza en una sola imagen

## Qué cambia
- Una sola fotografía artística panorámica 2:1 incluye ciudad nocturna, cielo, terraza, suelo, plantas, iluminación y barandillas.
- Toda la arquitectura 3D y el tráfico de modelos geométricos se han retirado del código del entorno.
- Únicos objetos 3D del estudio: mesa de nogal, dos sillones, dos micrófonos suspendidos, avatares, botón REC y menús.
- Movimiento ambiental sutil mediante luces animadas superpuestas sobre la imagen de dos calles; NO es un vídeo real de coches.
- Mantiene audio en dos Quest 3 con PeerJS/WebRTC, prueba individual de micrófono, grabación WebM, cámaras, modo director y menú XR.
- Elimina el modo Atardecer para conservar siempre la misma panorámica nocturna.

## Cómo instalar
Sube el CONTENIDO de este ZIP a la raíz del repositorio GitHub Pages, sustituyendo los archivos antiguos. Abre https://lityrmail-arch.github.io/terraza-ny/ y comprueba que diga «2.2». Sube también `terraza-360-v22.jpg` y las texturas.

## Cómo grabar solo
1. En el navegador, pulsa «1 · Activar micrófono (prueba solo)» y acepta el permiso.
2. Entra a VR con «2 · Entrar solo en VR».
3. Usa MENÚ → Grabar audio o el botón rojo sobre la mesa.
4. Detén la grabación, sal de VR y descarga el archivo antes de cerrar la pestaña.

## Limitaciones reales
Esta es una imagen artística plana proyectada dentro de una esfera 360°, no una captura óptica 360° de Nueva York. La imagen ha sido reescalada de 1774x887 a 4096x2048; NO adquiere detalle fotográfico 4K nativo. No existe movimiento físico de coches ni paralaje estereoscópico en el fondo; las luces animadas simulan tráfico distante. Hay una unión entre extremos del panorama disimulada mediante mezcla de bordes. Los avatares son modelos básicos. No se ha podido probar el rendimiento, grabación ni interacción en unas Quest 3 reales; deben validarse en los cascos. La grabación WebM se descarga localmente y puede perderse al cerrar antes de guardar.
