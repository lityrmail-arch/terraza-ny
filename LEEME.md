# Terraza NY · Podcast VR 2.13 (prototipo A/B + público VR)

## Arranque recomendado

1. Publica todos los archivos **en la raíz del repositorio GitHub Pages**, no el ZIP sin extraer.
2. En Quest Browser abre `https://lityrmail-arch.github.io/terraza-ny/entrada-2-13.html?revision=213`.
3. Pulsa **Preparar estudio**; espera confirmación. Prueba primero **Entrar solo en VR**.
4. Elige **A · Profundidad por capas** o **B · Ciudad 3D completa**. El menú VR está a la derecha.

## Modo de público en VR

1. El anfitrión prepara el estudio y pulsa **Crear sala**; espera al invitado.
2. Comparte el campo **Enlace de público VR**, que termina en `?sala=XXXXXXXX&modo=espectador`.
3. El espectador abre ese enlace en su Quest o navegador y pulsa **Preparar estudio → Conectar al directo**.
4. Ya puede pulsar **Entrar como espectador VR**, sin dar permiso a ningún micrófono. Puede cambiar de A a B desde su menú o el selector de su casco.
5. Recibe posiciones de host/invitado y audio de ambos mezclados por WebRTC **cuando los dos participantes estén conectados y sus streams disponibles**.

**Límite de esta prueba**: máximo cuatro espectadores P2P directos. No es un servicio de streaming masivo, no incluye grabación individual de espectadores, ni audio cuando solo hay anfitrión. Requiere navegador compatible con WebXR, acceso a Internet y conexión PeerJS. El anfitrión debe permanecer conectado.

## El fondo y el realismo

- `ciudad-4k-nativa.webp`: **4096 × 2048**, imagen **procedimental original generada directamente a esa resolución**, sin ampliar fotografías. El código reproducible está en `generar-fondo-4k.py`.
- Es un experimento **estilizado**, NO una fotografía 360° nativa capturada en Manhattan y NO es fotorrealismo final. Los elementos próximos son geometría real. Se conserva el objetivo de realismo mayor para una fase posterior.
- A: fondo 4K, suelo y cristal planos en 3D, edificios distribuidos a 3 distancias y vehículos animados. El movimiento lateral de cabeza da paralaje.
- B: terraza, edificios, vehículos y peatones renderizados todos como geometría 3D (el archivo 4K no es visible en este modo).
- Mesa, dos sillas, micrófonos, voces y cámaras del podcast se conservan en ambos modos.

## Rendimiento y seguridad

- Three.js 0.160 se carga desde jsDelivr; PeerJS 1.5.4 desde unpkg. Necesitas Internet.
- La interfaz se muestra antes de inicializar WebGL. Las escenas 3D se cargan de forma independiente para que una no bloquee entrar solo.
- Botón A del mando derecho: REC del anfitrión/invitado; X izquierdo: menú; público: controles de grabación deshabilitados.
- Diagnóstico: estado de carga y FPS. No se han medido FPS reales de Meta Quest 3 en este entorno.
- No cierres la pestaña sin guardar el archivo de grabación.

## Licencias

El fondo procedimental y su generador son originales de este proyecto. La nueva imagen conceptual generada durante la conversación no se utiliza ni se amplía en la textura 4K. Los servicios externos y sus respectivas licencias siguen siendo independientes.


## 2.13 · Mobiliario de estudio basado en la referencia aprobada

- Dos butacas de lino topo con volumen redondeado, respaldo y cojines separados, costuras, brazos y patas ancladas a y=0.
- Mesa circular oscura de nogal y pie metálico; botón rojo REC se mantiene en el centro.
- Brazos articulados de microfonía negra, cápsulas con rejilla y cables discretos, desplazados fuera de la línea visual central.
- Mini lámpara cálida y planta decorativa sobre la mesa.
- Sombras suaves de contacto bajo mesa y butacas (simuladas, no mapa de sombras dinámico).
- Se conservan las ambientaciones A/B, el acceso protegido, las salas, las cámaras y el modo público.

Esta versión mejora la geometría y materiales; no son escaneos 3D de muebles reales ni se garantiza fotorealismo sin comprobación en Quest 3.

Abrir `entrada-2-13.html` desde HTTPS. Pulsar «Preparar estudio» y luego entrar.
