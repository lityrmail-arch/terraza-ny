# Modelos opcionales de Brooklyn

- `coches/sedan.glb`: sedán texturizado.
- `personas/sam.glb`: peatón animado.

Los binarios externos no pudieron descargarse en el entorno de desarrollo y no están incluidos. El motor intenta cargar primero el archivo local, después la fuente remota de 4.4; si falla, conserva la geometría original. Ver `../../../docs/ASSETS-Y-LICENCIAS.md`.

Desde la versión 4.6 se puede probar un GLB en la sesión actual desde el menú de diagnóstico, sin publicarlo. Debe ser autocontenido, glTF 2.0, con texturas embebidas y sin compresiones que exijan decodificadores no incluidos.
