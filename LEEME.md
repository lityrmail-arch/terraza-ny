# Terraza NY 2.11 — altura del asiento y nueva vista nocturna

## Instalación

Sustituir **todos** los archivos del repositorio GitHub Pages con el contenido del ZIP; no subir el ZIP cerrado. Abrir `entrada-2-11.html?revision=211`. Pulsar **1 · Preparar estudio**, después **2 · Entrar solo en VR**.

## Correcciones

- Se mantiene el arranque protegido de 2.10 (HTML primero, motor después).
- Calibración XR automática al recibir la primera posición de la cabeza: altura visual **1,24 metros** respecto al suelo virtual; centra la mirada hacia el otro asiento.
- **Recentrar asiento** en el menú VR de la derecha; sirve si el casco se desplazó o se inició con otra postura.
- Se corrige el envío de cabeza y manos en coordenadas relativas al asiento, no al origen `local` del casco.
- Panel VR anclado al asiento, no al rig calibrado, para que no quede por encima de la cabeza.
- Panorama nocturno nuevo, generado para este proyecto: 4096×2048 como opción estable y 8192×4096 como prueba opcional. Ambas son interpolaciones de una imagen fuente inferior a 4K; **no son captura 8K real ni vídeo 360°**.
- Luces lejanas de tráfico animadas. La ciudad 3D sigue disponible en modo experimental sin bloquear la sala.
- Cámara general ligeramente reajustada para mostrar ambos participantes y la ciudad.

## Estado

Revisar en las Quest la posición de ojos respecto al asiento, cambios del menú, rendimiento, grabaciones y conexión de dos usuarios. No se han ejecutado pruebas físicas. La panorámica es una recreación artística, no un entorno real capturado de Nueva York.
