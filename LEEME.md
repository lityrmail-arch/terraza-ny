# Terraza NY 2.7 — Corrección de pantalla negra / entrada individual

Esta versión responde al fallo confirmado de la 2.6: las escenas quedaban negras y el acceso individual dejó de funcionar.

## Cambios
- La Ciudad 3D ya no es una dependencia obligatoria de arranque. Arranca siempre en Híbrido y se importa 3D solamente al seleccionarlo.
- Si el archivo `city-world.js` falta o la ciudad falla al cargar, se conserva Híbrido y el botón individual permanece operativo.
- Arranque por defecto con imagen 4K para bajar el uso inicial de memoria gráfica en Quest. Alta 8K disponible en opciones, de forma experimental.
- Mientras carga la panorámica se ve cielo de reserva en lugar de una pantalla negra.
- Las animaciones de ciudad 3D tienen aislamiento de fallos y pueden devolver al escenario híbrido.
- El cambio de ambiente, los menús, micrófonos, mesa, avatares, grabaciones y realización se mantienen.

## Instalación
Sube **todo** el contenido del ZIP a la raíz del repositorio GitHub Pages, incluido `city-world.js`, ambos `.webp`, `main.js`, `index.html`, `sw.js`.
Abre la aplicación con `?revision=27`, comprueba **2.7**, elige **Híbrido**, entra con el botón **2 · Entrar solo en VR**. El 3D se puede seleccionar después.

## Estado
Comprobaciones de sintaxis y paquete realizadas. No se ha podido realizar una prueba en las gafas Meta Quest 3 desde este entorno.
