# Terraza NY · Podcast VR (2 × Meta Quest 3)

Archivos: `index.html`, `main.js`, `manifest.webmanifest`, `sw.js`, iconos y la carpeta `apk/`. La web no necesita compilar; el APK se genera con `apk/compilar-apk.sh`.

## 1. Publicarlo (hace falta HTTPS para VR y micrófono)
Arrastra esta carpeta a https://app.netlify.com/drop → te da un enlace https. (También sirve GitHub Pages.)

## 2. Usarlo
Primero puedes pulsar «Probar terraza sin compañero» y luego el botón VR (puede aparecer en inglés). No requiere micrófono ni sala. Siéntate y mira alrededor. Sal de VR para ajustar el panorama.
1. **Anfitrión:** abre el enlace en las gafas → «Crear sala» → acepta el micrófono.
   Aparece un **enlace de invitación** (…?sala=ABCD): cópialo o compártelo.
2. **Invitado:** abre ese enlace en sus gafas → «Unirme a la sesión» → acepta el micrófono.
3. Cuando ponga «Conectados», cada uno pulsa **Entrar en VR** y se sienta en una silla real.
4. **La grabación empieza sola** al conectaros. Una mesa muestra «● GRABANDO 00:12».
5. Para acabar: quitad el modo VR y pulsad **Terminar y guardar** (o se guarda sola si el otro se desconecta).
   Se descarga **un solo archivo** `podcast-FECHA.webm` con las dos voces. Cada persona se lleva el suyo.
   No cerréis la pestaña antes de guardar.

## 3. Fondo real de noche (vídeo o imagen)
Pon junto a `index.html` UNO de estos archivos (equirectangular 360°, proporción 2:1):
- `fondo-noche.mp4`: vídeo en bucle, mudo. Recomendado H.264, 1920×960 o 2560×1280. Más de 4K no lo mueve bien la Quest.
- `panorama-noche.jpg`: imagen fija (se usa si no hay vídeo).
Al detectarlo, el ambiente pasa solo a «Noche · Nueva York real». Los botones ↺ ↻ giran el fondo para los dos
hasta que el skyline quede detrás de una persona. Sin ninguno de los dos, se usa el skyline dibujado por código.
Esta versión incluye un panorama animado de 30 segundos, derivado de un fotograma del clip original, con movimiento localizado de nubes y vapor. No es una filmación real ni se ha verificado la proyección en Quest. Resolución 2560×1280 reescalada.

## 4. Sobre «una de las gafas como servidor»
Un navegador no puede abrir un servidor al que otros se conecten. Lo más cercano es esto:
las gafas del anfitrión **abren la sala y mandan en ella** (el invitado entra por su enlace) y,
una vez conectados, la voz y los datos van directos entre las dos gafas, sin pasar por ningún servidor.
Solo se usa el servicio gratuito de PeerJS durante un segundo para que las gafas se encuentren.

## 5. Consejos
- Usad auriculares (los altavoces de las Quest se cuelan en el micrófono).
- En redes muy restrictivas puede no conectar (haría falta un servidor TURN).

## 6. Convertirlo en APK para la Quest (en tu PC)
Una app web con WebXR no se puede meter en un APK «normal» (Capacitor/Cordova): su WebView no tiene WebXR.
La vía oficial de Meta es empaquetar la web como TWA con Bubblewrap; el APK abre tu web dentro de la Quest.
1. Publica esta carpeta en HTTPS (Netlify Drop o GitHub Pages) y anota la URL.
2. Necesitas: Node 18+, adb (Android Platform Tools) y la Quest en modo desarrollador.
3. Ejecuta: `./apk/compilar-apk.sh https://TU-SITIO.netlify.app`
   (instala `@meta-quest/bubblewrap-cli`, hace `bubblewrap init --metaquest` y `bubblewrap build`).
   Elige modo de app **2D**: la web tiene su menú propio y el botón «Entrar en VR».
4. Sube `assetlinks.json` a `/.well-known/assetlinks.json` de tu web (el script te dice cómo sacar el SHA-256),
   o la app mostrará una barra de navegador.
5. `adb install app-release-signed.apk` → en la Quest, Biblioteca → Orígenes desconocidos.
Guarda el keystore y las contraseñas: sin ellos no podrás actualizar la app.
Referencia: https://developers.meta.com/horizon/documentation/web/pwa-packaging/
