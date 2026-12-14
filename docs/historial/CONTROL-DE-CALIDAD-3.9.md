# Control de calidad — Terraza NY 3.9

## Realmente comprobado

- Sintaxis correcta: `node --check` para `main.js`, `city-world-v39.js`, `layered-world.js` y `solo-seguro.js`.
- Simulación con dobles de Three.js: ciudad construida y animada sin excepciones, con 120 edificios, 26 fachadas, 38 árboles, 8 escaparates, 28 coches, 32 peatones, 2 ferris, 82 farolas y 933 ventanas asociadas a fachadas.
- Agrupación estática de geometrías: 466 dibujos redundantes consolidados en 20 grupos según el ensayo, no es una medición de llamadas reales a GPU.
- Materiales nuevos: dos conjuntos PBR 2048×2048, cada uno compuesto por color, mapa normal y rugosidad; decodificación y dimensiones verificadas.
- Inventario: rutas directas de imágenes y archivos sin recursos ausentes; no existen archivos de tamaño cero.
- Comprobación de entrada: `entrada-3-9.html` contiene la selección B (ciudad 3D) y `main.js` importa `city-world-v39.js?v=390`. Entradas antiguas redirigen a la nueva.

## Intentado pero no verificado

- Navegador Chromium con Playwright instalado: `file://` y anteriormente `http://127.0.0.1` bloqueados por la política del navegador de este contenedor (`ERR_BLOCKED_BY_ADMINISTRATOR`). No se ejecutó el motor completo en un navegador disponible.
- No se compiló el shader de agua sobre una GPU WebGL real; la revisión de código y los tests de objeto no validan un shader en Quest.
- No se han medido FPS, memoria GPU ni calidad perceptual sobre Quest 3; las nuevas texturas PBR requieren más memoria que los materiales planos.
- No se ha probado una sala entre dos cascos ni la grabación de una sesión completa. Se mantienen las funciones existentes, pero eso no constituye una validación funcional en dispositivos.

## Objetivo visual pendiente

La escena **no iguala todavía la calidad fotorrealista de Virtual Desktop**; vehículos, peatones y barcos siguen siendo geometrías relativamente simples. Los mapas nuevos de piedra son sintéticos originales, no escaneos de la ribera real. La distribución de Brooklyn y Manhattan sigue siendo una interpretación. Se requiere una inspección real de Quest y, para un salto decisivo, modelos/escaneos 3D con materiales fotográficos de mayor fidelidad.
