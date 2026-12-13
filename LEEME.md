# Terraza NY · Podcast VR 2.4 (candidata a prueba integral)

Una aplicación WebXR para dos participantes en Meta Quest 3, con panorámica nocturna integrada de la terraza de Nueva York, mesa y dos asientos 3D, brazos de micrófono, comunicación PeerJS, grabación de audio en WebM y grabación de vídeo WebM desde cámara virtual. Incluye realización desde ordenador.

## Mejoras sobre 2.3

- Se corrige el visor de la panorámica de la pantalla inicial: ahora muestra **la imagen real incluida** (`terraza-360-v24.webp`). La misma imagen está integrada dentro de `main.js` como fuente principal, incluso sin ese archivo. Se pinta en una esfera invertida para conservar el giro 360° en Three.js 0.160 (el fondo rotatorio de la API es posterior).
- Se corrige el envío de pose: durante VR se toma la cámara XR y se convierte a coordenadas locales del asiento, en vez de transmitir la cámara de escritorio estática. No se ha validado en dos Quest físicas.
- Plano de cámara de anfitrión, invitado y general reajustados al centro de cada asiento.
- Grabación de audio más defensiva: comprueba la pista del micrófono, solicita los últimos datos al detener y no publica un archivo vacío.
- Descargas identificadas por tamaño y advertencia para conservarlas antes de cerrar la pestaña.
- Panel HTML y botón de menú desplazados a la derecha; el menú inmersivo también permanece a la derecha.
- Informe técnico con motor, estado de panorama, micrófono, mandos detectados y FPS aproximados.
- Botón **Actualizar aplicación y limpiar caché**. Conserva los datos `?sala=...` al recargar; los archivos grabados en memoria se pierden al cerrar, así que deben guardarse antes.
- Cache-busting de `main.js?v=24`; marcador visible de versión **2.4**.

## Publicación

Subir **el contenido del ZIP** a la raíz del repositorio GitHub Pages `lityrmail-arch/terraza-ny` (sin meterlo dentro de una carpeta adicional). La URL es `https://lityrmail-arch.github.io/terraza-ny/?revision=24`.

Si la app sigue mostrando 2.3, o más vieja, no se ha publicado la versión correcta. Verificar GitHub Actions / Pages y usar la opción de limpiar caché del menú **Diagnóstico y versión**.

## Cómo probar en Quest 3

1. Abre la URL HTTPS en Meta Quest Browser; comprueba la versión 2.4 y que indique **Foto de terraza 360° activa**.
2. Pulsa **Activar micrófono** antes de entrar al modo VR.
3. Entra solo para la primera prueba. **A (derecha)** inicia/detiene grabación sin puntería; **X (izquierda)** abre el menú lateral. El gatillo selecciona el botón REC de la mesa cuando se apunta a él.
4. Detén, sal de VR y descarga el audio en la sección **Descargas**.
5. Crea una sala en unas Quest e introduce el código en las otras. Comprueba comunicación de voz, poses y grabación compartida.
6. Con la sala abierta, entra en **Realización en ordenador** desde su enlace para probar planos, vídeo y la cámara automática.

## Comprobaciones y límites

- Se verifica sintaxis, empaquetado, marcadores de versión e imagen; **sin ensayo real en Quest ni verificación de rendimiento allí**.
- Panorama fotográfico recreado (no captura 360 estereoscópica real). Movimiento nocturno mediante pequeños destellos superpuestos, **no vídeo real de tráfico**.
- Los avatares son geométricos y su aspecto sigue siendo experimental; la integración con manos depende de WebXR/Quest y no ha sido validada físicamente.
- PeerJS utiliza servidores de terceros y requiere conexión a Internet. No es infraestructura garantizada para una producción comercial.
- Las grabaciones se mantienen en la memoria del navegador hasta descargarlas. No cierres la pestaña antes de guardar cada archivo.
- La compilación APK está documentada, **no se incluye APK compilada** ni se garantiza que una TWA en Quest conserve el mismo soporte WebXR.

## Licencia y servicios

Contiene referencias externas a Three.js 0.160.0 por CDN y PeerJS 1.5.4. El servicio PeerJS no es un servidor propio. No contiene voz grabada ni datos personales de los participantes.
