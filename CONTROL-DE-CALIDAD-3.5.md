# Terraza NY 3.5 · comprobaciones y alcance

## Comprobaciones automáticas superadas
- Sintaxis de `main.js`, `city-world-v35.js` y `layered-world.js`.
- Declaración de todos los controles HTML que usa el motor.
- Manifiesto PWA válido.
- Construcción del mundo 3D mediante un simulador de clases Three.js.
- Actualización de posiciones de 28 coches, 18 peatones y dos ferris sin excepciones.
- Agrupación estática: el simulador registra 377 mallas estáticas consolidadas (14 lotes).
- No quedan referencias a `city-world-v34.js` en la entrada principal.
- Verificación de integridad de todos los archivos del paquete.

## Lo que NO demuestra esta batería
- No son pruebas con Quest 3 ni benchmark de FPS reales.
- El simulador de Three.js no es un renderizador WebGL; no acredita calidad visual.
- No hay prueba de audio/PeerJS entre dos cascos, ni de grabación larga real.
- Los modelos de personas y coches siguen siendo simplificados, con texturas y
  geometría propias; no son escaneos de humanos ni vehículos reales.
- Las vistas son interpretaciones artísticas geográficas, no modelos oficiales.

## Plan de prueba de aceptación para casco
1. Abrir `entrada-3-5.html`, preparar y entrar solo en VR.
2. Mirar el suelo y los muebles; ejecutar Recentrar asiento del menú derecho.
3. Observar ciudad, río, puente, ferris, peatones y vehículos de noche.
4. Evaluar FPS/estabilidad y cambiar A/B solo si B falla.
5. Activar micrófono, grabar audio desde el botón A y guardar el archivo.
6. Repetir con invitado; probar el enlace de espectador silencioso.
