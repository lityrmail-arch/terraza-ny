# Control de calidad 4.4
- Se conserva el escenario de 4.3: 120 edificios, 28 vehículos, 32 peatones.
- Node: prueba de construcción simulada, oclusión, LOD, vuelta a la vista, y contrato de sustitución GLB con proveedor ficticio: cerca, lejos, fuera de vista y retorno al respaldo. La prueba no ejecuta GLTFLoader, materiales ni WebGL.
- Los dos GLB externos no están en el ZIP. No se verificaron descarga en navegador, CORS, orientación de modelos, clips ni calidad visual. La descarga externa falló en el entorno. Se conserva el modo base incluso si falla el complemento.
- No se probó Quest 3, FPS, grabación ni WebRTC extremo a extremo.
