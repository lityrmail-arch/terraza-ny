# Terraza NY · Podcast VR 3.2 — edición Brooklyn Bridge Park

**Entrega integrada.** Abre `entrada-3-2.html` después de publicar todos los archivos en la raíz del repositorio.

## Localización real de referencia
Brooklyn Bridge Park / Pier 1 junto al 1 Hotel Brooklyn Bridge, 60 Furman Street, Brooklyn. La terraza de entrevista es ficticia y está inspirada en esa ubicación; no reproduce exactamente el hotel.

## Qué incluye
- **B predeterminado:** mundo 3D con East River, puente hacia la derecha, skyline de Lower Manhattan, edificio de One World Trade Center interpretado, edificios en relieve 3D, calles, ferris, tráfico y peatones a escala desde la azotea.
- Arquitectura realista por materiales (texturas fotográficas originales, emisión selectiva en ventanas y mapas de relieve). No se han ampliado fotos para fingir 4K.
- Coche y peatones animados SOLO en vías y zonas visibles de Brooklyn y Manhattan; puente con tráfico en altura.
- Terraza física: suelo al nivel de las patas y barandilla plana en el mundo 3D.
- Estudio premium de dos personas, micrófonos, REC, cámaras, sala de voz PeerJS, grabaciones, modo público VR y panel de realización.
- **A** sigue accesible como comparación y respaldo, con panorama original 4096 × 2048.
- Arranque protegido: primero abre la interfaz y pulsa **Preparar estudio**; después **Entrar solo en VR**.
- En Quest: **A** grabar/detener audio, **X** abrir menú. La entrada segura es únicamente un visor diagnóstico, no el podcast completo.

## Instalación
Sube TODO el contenido descomprimido a la raíz de `https://github.com/lityrmail-arch/terraza-ny` y abre `https://lityrmail-arch.github.io/terraza-ny/entrada-3-2.html?revision=320`.
Publicación en GitHub Pages y permisos de micrófono requieren HTTPS; los enlaces de invitación funcionan mediante PeerJS.

## Alcance y límites
El mundo es una interpretación artística 3D de una ubicación real; no una captura fotogramétrica georreferenciada. Aunque los edificios tienen materiales fotográficos y paralaje 3D, sus geometrías, automóviles y peatones siguen siendo estilizados. No se afirma equivalencia con Virtual Desktop, ni pruebas de rendimiento en Quest 3.
El modo espectador usa distribución entre pares para un grupo pequeño y **no es un servicio público de streaming a gran escala**.
La referencia visual al hotel no otorga derechos sobre sus fotografías, por lo que no se han incluido.


## Control de calidad de la entrega
- Escenario: prueba de construcción y siete actualizaciones de animación en Node con clases de simulación de Three.js: OK.
- Interfaz: prueba de DOM de navegador Chromium mediante contenido embebido: OK, el menú queda visible si el motor falla.
- Sintaxis: módulos JavaScript comprobados con `node --check`.
- Integridad del archivo: validación ZIP y comprobación de recursos.
- **No realizadas:** prueba WebGL visual de la escena en navegador, pruebas físicas Quest 3, calidad subjetiva del fotorrealismo, FPS, entrevista real entre cascos y espectadores.
