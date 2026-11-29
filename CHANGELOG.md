# Changelog — WebAR: matrices binarias

Todos los cambios notables de este proyecto se documentan en este archivo.

Formato basado en [Keep a Changelog](https://keepachangelog.com/es/1.0.0/).
Versionado semántico: `vMAYOR.MENOR.PARCHE`

---

## [Sin lanzar]

### Agregado
- Integración técnica de `ArViewComponent` con A-Frame 1.3.0 y AR.js 3.4.5, lista para revisión de RA-PBI-03.
- Suite Jasmine/Karma con cinco casos para estados de cámara, marcadores, UTF-8 y limpieza de recursos.
- Configuración `ChromeHeadlessNoSandbox` para ejecutar pruebas en Windows.
- Auditoría CVE local y hashes SRI SHA-384 para A-Frame y AR.js.
- Paquete PBI-05 con APK `1.0-pbi05`, marcador 101, checksum y script de preparación.
- Migración PostgreSQL PBI-07 con `pattern_marker_id`, seed idempotente, `DATABASE_URL` y verificador.
- Endpoint PBI-08 de horarios por Pattern o barcode legacy, con respuestas 200/400/404/500 y pruebas de contrato.
- API desplegada en Railway y colección Postman para health, Pattern, 404 y 400.
- Seed PBI-11 con 45 horarios de prueba para quince salones, idempotente y verificado dos veces en Neon.
- Endpoint PBI-12 `PUT /api/rooms/:id/schedule` con JWT de administrador, validación, transacción y pruebas Postman; desplegado en Railway y APK `1.0-pbi12` compilada.
- Paquete PBI-13 con quince marcadores principales, quince respaldos, etiquetas y PDFs de impresión a 15×15 cm.
- Estado PBI-14 con mensaje guía armonizado y fade de entrada/salida de 180 ms para el overlay.
- Caché PBI-15 por marcador, reutilización sin conexión, aviso offline y limpieza al destruir el servicio.
- Branding PBI-16 con logo oficial de la Universidad del Pacífico y colores institucionales en el overlay.
- Botón de flash PBI-16 con `torch` del WebView, respaldo nativo Android, aviso temporal bajo el estado de detección y APK release compilada.
- APK release PBI-17 versión 1.0, firmado con keystore externo, verificado con `apksigner` e instalado en SM-A015M.
- A-Frame, AR.js, la fuente Exo2Bold y la calibración de cámara se empaquetan localmente para evitar fallos de CDN en Serveo y otros dispositivos.

### Corregido
- Banner de Angular en español con tildes Unicode y metaetiqueta UTF-8 existente.
- Etiquetas AR sin diacríticos, fuente Exo2Bold, escala 1.8 y banner de 20 px para mejorar la lectura.
- Etiquetas AR convertidas en billboard para mantener la orientación de lectura aunque AR.js rote la pose del marcador.
- Color coral para las etiquetas 301–305, margen reservado para el icono de flash y bloque institucional actualizado a `Bloque 16`.
- Detección 640×480 a 20 FPS, cámara ideal 1280×960, confianza 0.75 y confirmación de eventos para reducir falsos positivos.
- Renderizador limitado a 720×1280 para reducir consumo de CPU.
- Dimensionamiento fullscreen del video, lienzo y contenedor en viewport móvil.
- Liberación de cámara, render loop y callbacks de redimensión de AR.js al destruir la vista.

### Pendiente
- Validar AC-1 a AC-6 con cámara real, marcadores impresos, HTTPS y Android físico.
- Registrar evidencia, tester, versión de APK y aceptación del Product Owner antes de cerrar RA-PBI-03.
- Crear endpoint `GET /api/rooms/:barcode/schedule`.
- Compilar APK de prueba de concepto.

---

<!-- Ejemplo de entrada futura:

## [1.0.0] — 2026-12-10

### Agregado
- APK firmado listo para instalación
- Marcadores Barcode laminados en 5 salones del campus
- Overlay institucional con colores UnPa

### Modificado
- ...

### Corregido
- ...

-->
