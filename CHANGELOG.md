# Changelog — WebAR: matrices binarias

Todos los cambios notables del proyecto se documentan en este archivo.

Formato basado en [Keep a Changelog](https://keepachangelog.com/es/1.0.0/).
Versionado semántico: `vMAYOR.MENOR.PARCHE`.

---

## [1.1.0] — 2026-12-14

### Agregado

- Horario fijo al perder el marcador PBI-20: el overlay permanece visible aunque la cámara deje de apuntar al marcador, con badge "📌 Fijado" y botón ✕ para cerrar manualmente.
- Detalle del docente por materia PBI-21: cada fila de la tabla de horario es tocable y abre un panel con docente, correo, grupo y créditos.
- Columnas `teacher_email`, `group_name` y `credits` en la tabla `schedules` de Neon (migración `002_schedule_detail`).
- Seed actualizado con datos de prueba para los nuevos campos.
- Salones cercanos por pasillo PBI-22: sección "También en este pasillo:" con chips tocables para los cuatro salones adyacentes del mismo piso.
- Endpoint `GET /api/rooms/:marker_id/nearby` con topología estática de los tres pisos del Bloque 16.
- APK release v1.1 (`versionCode 8`), firmado, verificado e instalable sobre la v1.0.
- Descarga pública actualizada a `webar-matrices-binarias-v1.1.apk`.

### Corregido

- Los salones cercanos permanecen visibles cuando el horario queda fijado.
- `dismissSchedule()` limpia el pin y los salones cercanos en un solo gesto.

---

## [1.0.0] — 2026-11-29

### Agregado

- Integración de `ArViewComponent` con A-Frame 1.3.0 y AR.js 3.4.5.
- Quince marcadores Pattern para los salones 101–305.
- Permiso de cámara y empaquetado Android con Capacitor 8.
- Migración PostgreSQL PBI-07 con `pattern_marker_id`, seed idempotente, SSL/pool para Neon y verificador.
- API PBI-08 de horarios por Pattern o barcode legacy, con respuestas 200/400/404/500.
- Despliegue de la API en Railway y colección Postman.
- Seed PBI-11 con 45 horarios de prueba para quince salones.
- Endpoint PBI-12 `PUT /api/rooms/:id/schedule` con JWT de administrador, validación, transacción y pruebas Postman.
- Paquete PBI-13 con quince marcadores principales, quince respaldos, etiquetas y PDFs de impresión a 15×15 cm.
- Estado PBI-14 con mensaje guía armonizado y fade de entrada/salida de 180 ms.
- Caché PBI-15 por marcador, reutilización sin conexión, aviso offline y limpieza al destruir el servicio.
- Branding PBI-16 con logo oficial de la Universidad del Pacífico y colores institucionales.
- Botón de flash PBI-16 con `torch` del WebView, respaldo nativo Android y aviso temporal bajo el estado de detección.
- APK release PBI-17 versión 1.0, firmado con keystore externo, verificado con `apksigner` e instalado en SM-A015M.
- Descarga pública del APK y generación de código QR en el backend PBI-18.
- Documento técnico y académico final PBI-18 con arquitectura, recorrido, evidencia y referencias.
- A-Frame, AR.js, la fuente Exo2Bold y la calibración de cámara empaquetados localmente para evitar fallos de CDN.

### Corregido

- Banner de Angular en español con tildes Unicode y metaetiqueta UTF-8.
- Etiquetas AR sin diacríticos, fuente Exo2Bold, escala 1.8 y banner de 20 px para mejorar la lectura.
- Etiquetas AR convertidas en billboard para mantener la orientación aunque AR.js rote la pose del marcador.
- Retiro del contorno negro duplicado que producía interferencia visual.
- Color coral `#ff7a59` para las etiquetas 301–305.
- Margen de 76 px entre el estado de detección y el icono de flash.
- Bloque institucional actualizado a `Bloque 16` en seed, pruebas y Neon.
- Detección 640×480 a 20 FPS, cámara ideal 1280×960, confianza 0.75 y confirmación de eventos para reducir falsos positivos.
- Renderizador limitado a 720×1280 para reducir consumo de CPU.
- Dimensionamiento fullscreen del video, lienzo y contenedor en viewport móvil.
- Liberación de cámara, render loop y callbacks de redimensión de AR.js al destruir la vista.
- Uso de `torch` del WebView antes del plugin nativo cuando la cámara está en uso.

### Seguridad

- Credenciales de firma y keystore fuera del repositorio.
- `.gitignore` actualizado para excluir `*.jks`, `*.keystore` y `webar-release.properties`.
- `JWT_SECRET` externo para el endpoint administrativo.
- Verificación de integridad del APK mediante SHA-256.

### Pendiente de evidencia complementaria

- Registrar una segunda validación física en otro dispositivo Android.
- Sustituir los horarios de prueba por datos institucionales definitivos.
- Completar impresión, laminado, colocación y validación en campus de los marcadores físicos.
