# Módulo AR — `src/app/features/ar/`

Este directorio contiene el módulo de Realidad Aumentada de WebAR: matrices binarias.

## Estructura

```
ar/
├── components/
│   ├── ar-view/           # Componente principal — renderiza la escena A-Frame + AR.js
│   └── schedule-overlay/  # Overlay Ionic con el horario del salón detectado
├── services/
│   └── ar.service.ts      # Escucha eventos markerFound/markerLost, llama a la API
├── models/
│   └── schedule.model.ts  # Interfaces: Room, ScheduleEntry, RoomSchedule, ArState
└── poc/
    └── index.html         # Prueba HTML pura (sin Angular) para validar AR.js en Chrome
```

## Estado de implementación

| Artefacto | PBI | Estado |
|-----------|-----|--------|
| `poc/index.html` | RA-PBI-02 | Pendiente de verificación documentada |
| `ArViewComponent` | RA-PBI-03 | En revisión técnica; validación física y aceptación del PO pendientes |
| `ArService` | RA-PBI-09 | Implementación técnica verificada; aceptación del PO pendiente |
| `ScheduleOverlayComponent` | RA-PBI-10 | Implementación y prueba Serveo confirmadas; PO pendiente |
| Estado y transición AR | RA-PBI-14 | Mensaje y fade de 180 ms verificados; prueba física y PO pendientes |
| Caché offline | RA-PBI-15 | Implementación técnica verificada; PO pendiente |
| Branding institucional | RA-PBI-16 | Logo y colores aplicados; aprobación de Harvi pendiente |

## Cómo empezar (RA-PBI-02)

1. Descargar marcadores SVG: https://github.com/nicolocarpignoli/artoolkit-barcode-markers-collection
2. Imprimir `3x3_HAMMING63/marker-1.svg`, `marker-2.svg`, `marker-3.svg` en papel A4
3. Abrir `poc/index.html` en Chrome (puede requerir servidor local para acceso a cámara)
4. Apuntar cámara al marcador → verificar que aparece texto

## Integración Angular (RA-PBI-03)

**Estado:** implementación técnica disponible para revisión; el PBI no está cerrado.

La estrategia implementada evita HTML dinámico interpolado y reduce la interferencia de Angular:

- A-Frame 1.3.0, AR.js 3.4.5, la fuente Exo2Bold y `camera_para.dat` se empaquetan localmente en `src/assets/vendor/`, sin CDN ni SRI externo.
- La escena y los marcadores se crean imperativamente dentro de `NgZone.runOutsideAngular`.
- El componente usa `OnPush`, `ViewEncapsulation.None` y cambio de detección explícito al actualizar el estado.
- El host, el video, el lienzo y el `body` se dimensionan al viewport; el renderizador usa alfa para mostrar la cámara detrás de las etiquetas.
- Los eventos `camera-init`, `camera-error`, `markerFound` y `markerLost` actualizan un banner accesible en español UTF-8 con tildes.
- Las etiquetas AR usan `Salon` sin diacríticos por compatibilidad de la fuente; se centran sobre el marcador con inclinación de −30°, fuente Exo2Bold y escala 1.8. No se añade contorno duplicado.
- La detección procesa 640×480 a 20 FPS, solicita cámara 1280×960, usa confianza 0.75 y confirma eventos durante 120 ms para reducir falsos positivos.
- El renderizador limita el canvas a 720×1280 y el banner usa 20 px para reducir CPU y mejorar accesibilidad.
- Al destruir el componente se pausa la escena, se detiene el render loop, se libera la cámara y se neutralizan los callbacks de redimensión de AR.js.

### Servicio de horarios (RA-PBI-09)

`ArService` consulta `GET /api/rooms/:marker_id/schedule` en Railway cuando `ArViewComponent` confirma un marcador. Expone `currentSchedule` y `detectedRoom` como `WritableSignal`, y `loading` y `error` como señales de solo lectura.

- Los eventos se procesan fuera de `NgZone` y conservan el debounce de 120 ms del componente.
- `warmup()` prepara TLS y Neon al abrir la vista y deja el salón 101 en caché.
- `switchMap` cancela la consulta anterior al cambiar de salón o perder el marcador.
- Los resultados válidos se guardan en memoria por Pattern; si falla la red, se reutiliza el último horario del mismo salón.
- Los errores 400, 404 y de red muestran mensajes amigables sin filtrar detalles de la API.

### Overlay de horario (RA-PBI-10)

`ScheduleOverlayComponent` usa componentes Ionic y las señales de `ArService` para mostrar carga, error, horario semanal o un aviso de datos cacheados. La tarjeta es semitransparente, se coloca sobre el área inferior y se oculta cuando `markerLost` limpia la detección.

- La tabla usa 15 px, encabezados fijos y desplazamiento interno para conservar la legibilidad.
- El diseño se verificó en viewports de 360×640 y 393×786 sin desbordamiento.
- Con eventos simulados y la API precalentada, el salón 101 apareció en 153 ms y el salón 201 en 472 ms.
- La validación funcional con Serveo en el teléfono fue confirmada por el responsable; quedan el PO y los metadatos formales de evidencia.

### Estado y transición (RA-PBI-14)

- El mensaje sin marcador es `Apunta al marcador del salón`.
- El overlay usa animaciones Angular de entrada y salida de 180 ms.
- `provideAnimations()` quedó habilitado en la configuración de la aplicación.
- El contraste mínimo calculado sobre cámara blanca o negra es 6.40:1.
- La confirmación física sobre cámara y la aceptación del PO quedan pendientes.

### Caché offline (RA-PBI-15)

- `ArService` mantiene un `Map` con el último horario válido de cada Pattern.
- La caché se muestra de inmediato y se conserva si falla la red o el servidor.
- El overlay muestra `Sin conexión — datos del último acceso` sin ocultar la tabla.
- La caché se limpia en `ngOnDestroy`, al cerrar la aplicación o destruir el inyector raíz.
- La validación con Chrome sin red conservó los tres horarios del salón 101.

### Branding institucional (RA-PBI-16)

- El overlay muestra el logo oficial en `src/assets/images/unipacifico-logo.png`.
- Los colores institucionales `#0a709c` y `#e8c843` se aplican al borde, encabezados y elementos de foco.
- El logo se aloja localmente y incluye texto alternativo.
- El diseño se verificó en 360×640 y 393×786 sin desbordamiento.
- PBI-16 cerrado con commit `dbc2885` y aprobaciones registradas.

### Flash para baja iluminación (RA-PBI-16)

- El botón flotante es un círculo de 48×48 px en la esquina superior derecha y muestra solo el icono de flash.
- Activa o desactiva el flash sin ocultar el overlay de horarios.
- Se intenta primero `torch` sobre la pista de video del WebView; el plugin nativo `Flashlight` actúa como respaldo.
- El estado usa `aria-pressed` y las etiquetas `Activar flash` / `Desactivar flash`.
- El aviso de error se muestra bajo el mensaje de detección y desaparece automáticamente a los cuatro segundos.
- El plugin nativo apaga la linterna al destruirse.

### Orientación de etiquetas AR

- Las etiquetas se comportan como billboard: miran a la cámara y conservan la inclinación de lectura.
- Las etiquetas 101–105 usan azul, 201–205 dorado y 301–305 coral `#ff7a59` para mejorar su visibilidad.
- El estado de detección reserva un margen derecho de 76 px para no invadir el icono de flash.

### Pruebas automatizadas

```bash
npm test
npm run build:dev
npm run build
```

En equipos sin Chrome instalado, defina `CHROME_BIN` con la ruta de un ejecutable Chromium o Chrome. La configuración `karma.conf.js` utiliza `ChromeHeadlessNoSandbox` para facilitar la ejecución en Windows.

### Validación pendiente

Los criterios AC-1 a AC-6 requieren HTTPS, cámara real, marcadores impresos y dispositivo Android físico. La evidencia, el tester, la versión de APK y la aceptación del Product Owner deben registrarse antes de cerrar RA-PBI-03.
