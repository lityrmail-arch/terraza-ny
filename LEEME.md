# Terraza NY · Podcast VR 2.9 — Reparación de arranque

## Por qué la 2.8 mostraba negro y decía «videoRec»
Al iniciar, `main.js` llamaba a `refreshMenu()` ANTES de declarar `let videoRec`. Eso lanza un `ReferenceError` y **corta la inicialización del motor**, así que las acciones de VR nunca terminan de activarse. No era un fallo de la imagen panorámica.

## Correcciones de esta versión
- `videoRec` ahora se declara ANTES de la primera llamada a `refreshMenu()`.
- Se ha añadido una comprobación estática de regresión para evitar repetir el error.
- Si fallan animaciones, seguimiento o componentes secundarios, el bucle intenta seguir dibujando la terraza, sin ocultar el canvas ni finalizar automáticamente la sesión VR.
- Versión 2.9, caché nueva, enlaces al código actualizados. Conserva los dos escenarios, audio, vídeo, menú derecho y botón REC.

## Instalación
Sube TODO el contenido del ZIP a la RAÍZ del repositorio GitHub Pages. Espera a que termine la publicación y abre `https://lityrmail-arch.github.io/terraza-ny/?revision=29`.

Debe aparecer «VERSIÓN 2.9». El estado debería indicar «Motor 2.9 iniciado correctamente». Si aparece otro error, guarda el texto literal para diagnóstico. Puedes comprobar primero «Entrar solo en VR» sin activar micrófono. Las grabaciones sí requieren permiso de micrófono.

## Verificado
- `node --check` en `main.js`, `city-world.js` y `solo-seguro.js`.
- Prueba estática específica del error de orden de inicialización.
- Integridad del ZIP y recursos incluidos.

## Sin verificar
- Inicio inmersivo y rendimiento real en dos Quest 3; no se dispone de ellas en este entorno.
- Compatibilidad de las grabaciones en cada configuración de Quest Browser.
