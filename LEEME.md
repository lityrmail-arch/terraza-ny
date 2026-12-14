# Terraza NY · Podcast VR 3.0

Esta es la entrega consolidada más reciente.

## Incluye
- Estudio premium con sillones, mesa de nogal y microfonía mejorada
- Ambiente principal B: ciudad 3D con fachadas fotográficas, tráfico y peatones concentrados en zonas visibles
- Ambiente A de respaldo para comparar profundidad y como plan B
- Entrada protegida para evitar pantallas en blanco/negro
- Modo espectador VR silencioso
- Recentrado de asiento y modo solo

Abre `entrada-3-0.html` como punto de entrada recomendado.

---

# Terraza NY · Podcast VR 2.14 (prototipo A/B + público VR)

## Arranque recomendado

1. Publica todos los archivos **en la raíz del repositorio GitHub Pages**, no el ZIP sin extraer.
2. En Quest Browser abre `https://lityrmail-arch.github.io/terraza-ny/entrada-2-14.html?revision=300`.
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


## 2.14 · Mobiliario de estudio basado en la referencia aprobada

- Dos butacas de lino topo con volumen redondeado, respaldo y cojines separados, costuras, brazos y patas ancladas a y=0.
- Mesa circular oscura de nogal y pie metálico; botón rojo REC se mantiene en el centro.
- Brazos articulados de microfonía negra, cápsulas con rejilla y cables discretos, desplazados fuera de la línea visual central.
- Mini lámpara cálida y planta decorativa sobre la mesa.
- Sombras suaves de contacto bajo mesa y butacas (simuladas, no mapa de sombras dinámico).
- Se conservan las ambientaciones A/B, el acceso protegido, las salas, las cámaras y el modo público.

Esta versión mejora la geometría y materiales; no son escaneos 3D de muebles reales ni se garantiza fotorealismo sin comprobación en Quest 3.

Abrir `entrada-2-14.html` desde HTTPS. Pulsar «Preparar estudio» y luego entrar.


## 2.14 · Ciudad B predeterminada y tráfico visible

- B se selecciona al preparar el estudio; el entorno A sigue como respaldo si B falla.
- Se mantiene la retícula correcta de bloques entre calles y se añaden aceras, pasos peatonales y farolas cerca de los asientos.
- El suelo físico de ambas opciones tiene la superficie exactamente en y=0, igual que las patas de mesa y sillones.
- Tráfico 3D limitado a seis corredores relativamente cercanos; ahora son 30 coches con ruedas instanciadas.
- Peatones 3D limitados a zonas próximas: 24, con dos piernas animadas individualmente.
- Nuevas fachadas procedurales a 512x768 por módulo; ninguna foto anterior ha sido reescalada.
- Conserva el arranque protegido, grabación, dos participantes y modo espectador VR.

**No es fotorrealismo cinematográfico todavía**: modelos y fachadas aún son procedimentales.
Es obligatorio probar calidad y FPS físicamente en Quest 3.
La ciudad B usa geometría 3D real, no confundir con el fondo 4K propio de A.


## 3.0 · Fachadas con fotografía original y calles mejoradas

- Ciudad B es la principal, con cuatro materiales fotográficos nuevos capturados en un atlas original generado para el proyecto (4 recortes sin ampliar) sobre edificios 3D de verdad.
- Pavimento de piedra y asfalto con texturas originales 1024² creadas a tamaño de salida; faros y reflejos de tráfico aproximados.
- Coches con silueta redondeada, cabinas trapezoidales y peatones con proporciones más humanas y brazos animados.
- La panorámica A, la sala, el modo espectador VR, grabaciones y menús siguen sin cambios de arquitectura.
- **Importante:** no es fotorrealismo perfecto: la ciudad sigue siendo una maqueta 3D optimizada y no reproduce una filmación de Manhattan. Requiere ensayo en Quest 3.
- Abre `entrada-2-15.html` y selecciona **Preparar estudio**, después **Entrar solo en VR**.
