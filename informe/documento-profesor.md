<div class="cover-page">
  ![Universidad del Pacífico](assets/logo-unipacifico.png)
  <div class="cover-university">UNIVERSIDAD DEL PACÍFICO</div>
  <div class="cover-program">Programa de Ingeniería de Sistemas</div>
  <div class="cover-course">Seminario de Actualización II · 2026</div>
  <h1 class="cover-title">WebAR: matrices binarias para identificar salones</h1>
  <div class="cover-subtitle">Relato técnico del proceso de desarrollo</div>
  <div class="cover-meta">
    <strong>Integrantes</strong><br />
    Harvi Jessy Navarro Gutierrez<br />
    Yeison Stiven Lozano Angulo<br />
    Darwin Andrés Murillo Torres<br />
    Isnildo Equia Pertega<br /><br />
    <strong>Fecha de corte</strong><br />
    29 de noviembre de 2026<br /><br />
    <strong>Versión</strong><br />
    1.0 · PBI-18
  </div>
  <div class="cover-footer">Buenaventura, Colombia<br />Universidad del Pacífico</div>
</div>

<div class="page-break"></div>

## Resumen

WebAR es una aplicación Android que reconoce un marcador impreso en la puerta de un salón y muestra el horario de ese espacio sobre la imagen de la cámara. La idea era sencilla: que el estudiante no tuviera que buscar un aviso, preguntar por el salón o entrar a otra aplicación para saber qué clase está en ese momento.

Durante el proyecto pasamos por varias etapas. Primero buscamos una tecnología AR que funcionara en el navegador y en un celular Android. Después conectamos la detección con una base de datos, construimos la interfaz, hicimos pruebas físicas, corregimos errores de cámara, orientación, iluminación y visualización, y al final compilamos y firmamos un APK para entregarlo.

El resultado es una aplicación versión 1.0 que usa Angular, Ionic, A-Frame, AR.js, Capacitor, Node.js, Express, PostgreSQL, Neon y Railway. El proyecto se organizó en tres sprints y diecisiete PBIs antes de este documento de cierre. La validación final incluyó 33 pruebas Angular, 28 pruebas del backend, instalación en un SM-A015M con Android 12 y verificación de la firma y de la descarga pública del APK.

**Palabras clave:** realidad aumentada, marcadores Pattern, Android, Angular, AR.js, PostgreSQL, Neon, Railway, firma digital.

<div class="page-break"></div>

## 1. Introducción

En la Universidad del Pacífico, saber en qué salón está una clase o qué materia sigue puede ser más demorado de lo que parece. Un horario impreso se daña, una puerta puede estar cerrada y no siempre hay una persona disponible para responder. Con esa situación en mente, propusimos una aplicación que usara la cámara del celular para identificar el salón y mostrar su horario sin pasos adicionales.

La aplicación no usa GPS, no pide tomar una foto y no necesita leer un QR para reconocer el salón. El punto de referencia es un marcador Pattern pegado en la puerta. Cuando la cámara lo reconoce, el sistema consulta el horario en una API y lo presenta en pantalla.

En este documento queremos dejar por escrito cómo llegamos a esa solución. No solamente contamos la versión final, sino también las decisiones que tomamos, los errores que aparecieron y la forma en que los fuimos resolviendo. La idea es que otro estudiante o docente pueda entender el proyecto sin tener que reconstruir todo el proceso desde cero.

## 2. Objetivos

### 2.1. Objetivo general

Desarrollar una aplicación Android de realidad aumentada que identifique salones mediante marcadores Pattern y consulte horarios actualizables desde un backend, con una interfaz clara, estable y apropiada para la Universidad del Pacífico.

### 2.2. Objetivos específicos

1. Escoger una tecnología AR que funcionara tanto en navegador como en Android.
2. Integrar la escena de A-Frame y AR.js en Angular sin afectar la cámara ni el rendimiento.
3. Diseñar quince marcadores y asociarlos a quince salones.
4. Construir una API para consultar y actualizar horarios.
5. Mostrar el horario con estados de carga, error y conexión offline.
6. Ajustar la experiencia para condiciones reales de luz, distancia y movimiento.
7. Compilar, firmar y verificar un APK release.
8. Publicar el APK y un código QR para facilitar su entrega.

## 3. Cómo organizamos el trabajo

El proyecto se trabajó con Scrum, pero adaptado a la realidad de cuatro estudiantes. Cada PBI tenía un responsable, una meta clara y una forma de comprobar si estaba listo. No avanzábamos solamente porque el código compilara; también revisábamos que la función hiciera sentido en la práctica.

### 3.1. Roles del equipo

| Rol | Integrante | Trabajo principal |
|---|---|---|
| Product Owner y Scrum Master | Harvi Jessy Navarro Gutierrez | Prioridades, revisión, aceptación y documentación |
| Frontend AR | Yeison Stiven Lozano Angulo | Angular, Ionic, A-Frame, AR.js y experiencia de usuario |
| Backend | Darwin Andrés Murillo Torres | API, PostgreSQL, Neon, Railway, JWT y Postman |
| Mobile y QA | Isnildo Equia Pertega | Capacitor, Android, compilación, firma, ADB y pruebas físicas |

### 3.2. Rutina de cada PBI

Normalmente hacíamos lo siguiente:

1. Revisábamos el objetivo y los criterios de aceptación.
2. Implementábamos el cambio en `feature/webar`.
3. Ejecutábamos las pruebas y compilábamos.
4. Probábamos la función en navegador o en el celular.
5. Guardábamos evidencia y actualizábamos SCRUM/Trello.
6. Hacíamos commit y push con la identidad del responsable.
7. Revisábamos con el Product Owner los ajustes pendientes.

### 3.3. Herramientas que usamos

- Git y GitHub para el control de versiones.
- SCRUM plan y Trello para el seguimiento.
- Jasmine y Karma para Angular.
- `node:test` para el backend.
- Postman para probar la API.
- Chrome for Testing con cámara simulada para las pruebas AR.
- Serveo para hacer pruebas HTTPS desde el teléfono.
- ADB para instalar y revisar la app en Android.
- Gradle, `zipalign` y `apksigner` para compilar y firmar.
- Neon y Railway para la base de datos y el despliegue.

## 4. Selección de la tecnología

Al comienzo teníamos varias opciones para hacer AR. Evaluamos herramientas nativas, aplicaciones web con cámara y motores 3D. La decisión final fue trabajar con A-Frame y AR.js sobre una aplicación Angular/Ionic empaquetada con Capacitor. Esta combinación nos permitió reutilizar habilidades web y, al mismo tiempo, generar una APK para Android.

| Capa | Tecnología | Por qué la escogimos |
|---|---|---|
| Interfaz | Angular 22 + Ionic 8 | Componentes, signals y adaptación a pantallas móviles |
| Motor 3D | A-Frame 1.3.0 | Manejo sencillo de escenas sobre Three.js |
| Realidad aumentada | AR.js 3.4.5 | Detección de marcadores impresos con la cámara |
| Android | Capacitor 8 | WebView, cámara y acceso a plugins nativos |
| Backend | Node.js + Express | API ligera y fácil de desplegar |
| Base de datos | PostgreSQL en Neon | Transacciones, integridad y conexión SSL |
| Despliegue | Railway | Dominio HTTPS y región US East |
| Compilación | Gradle 8.14.3 | Build reproducible de Android |

### 4.1. El primer intento con Barcode

La primera prueba la hicimos con marcadores Barcode `3x3_HAMMING63` y `4x4_BCH_13_9_3`. En ese momento parecía una buena opción porque el marcador era pequeño y fácil de imprimir. Sin embargo, en la práctica la cámara sí se activaba, pero el sistema nunca mostraba el evento `markerFound`.

Revisamos la configuración y encontramos `markersAreaEnabled=false`. También cambiamos `labelingMode` a `white_region`, pero el resultado seguía siendo el mismo. No era un problema del permiso de cámara ni de la resolución. La incompatibilidad estaba entre el tipo de marcador, la configuración y la forma en que AR.js estaba buscando la detección.

Después de varias pruebas, decidimos no seguir forzando esa estrategia. Era mejor cambiar de marcador que pasar el resto del proyecto sobre una base que no estaba funcionando.

### 4.2. El cambio a Pattern

Con la ayuda de Hira revisamos el marcador Pattern como alternativa. Esta vez controlábamos la imagen interna del marcador y podíamos asociar cada archivo `.patt` con un salón. Hicimos quince marcadores, del 101 al 305, y comprobamos que cada uno activara solamente su salón.

Ese cambio fue clave. A partir de ahí fue más fácil depurar la cámara, preparar las impresiones y hacer pruebas físicas sin ambiguity entre un salón y otro.

## 5. Arquitectura del sistema

La aplicación tiene una parte visual en Android/WebView, una parte de realidad aumentada, una capa de servicios en Angular, una API REST y una base de datos PostgreSQL.

![Figura 1. Arquitectura general del sistema](assets/arquitectura.svg)

### 5.1. Qué pasa cuando apuntamos a un marcador

1. La persona abre la APK y concede el permiso de cámara.
2. Capacitor muestra la aplicación Angular/Ionic dentro del WebView.
3. A-Frame crea la escena y AR.js procesa la imagen de la cámara.
4. Cuando aparece un marcador, `ArViewComponent` espera 120 ms antes de confirmar la detección.
5. `ArService` forma el identificador `pattern-XXX` y consulta la API.
6. Express busca el horario en PostgreSQL.
7. El horario se muestra en `ScheduleOverlayComponent`.
8. Si no hay conexión, se usa el último horario guardado en memoria.
9. El botón de flash permite activar la linterna cuando hay poca luz.

### 5.2. Cómo conectamos Angular con AR

La escena se crea por código, fuera de `NgZone`, para que A-Frame y AR.js puedan trabajar sin que Angular esté revisando cada fotograma. Los componentes usan `OnPush` y signals. Cuando se destruye la vista, se detienen la cámara, el render loop y los callbacks que AR.js deja registrados.

## 6. Recorrido por sprints y PBIs

### 6.1. Sprint RA-1: primeras pruebas y Android

#### PBI-01: estructura del proyecto

Harvi creó la rama `feature/webar`, la carpeta del módulo AR y el modelo inicial de horarios. Ese PBI no era muy visible para el usuario final, pero dejó las bases para organizar el código y la documentación.

**Resultado:** estructura base, README del módulo y componente inicial.
**Estado:** aceptado.

#### PBI-02: prueba de A-Frame y AR.js

Yeison e Isnildo hicieron un HTML independiente para comprobar A-Frame 1.3.0 y AR.js 3.4.5. La cámara solamente funciona con HTTPS o localhost, así que usamos Serveo para hacer pruebas desde el celular.

El intento con Barcode no funcionó. Después de revisar el motor, adoptamos los marcadores Pattern. En esa etapa hicimos pruebas en Android 12 y Android 15, aunque las capturas iniciales no quedaron adjuntas al reporte.

**Commits de referencia:** `0286b27`, `3e3e1bf`.
**Estado:** aceptado con evidencia física declarada por el responsable.

#### PBI-03: integración en Angular

Yeison integró la escena en `ArViewComponent` e Isnildo apoyó la validación. Descartamos `DomSanitizer` y `CUSTOM_ELEMENTS_SCHEMA` porque no eran necesarios en la implementación final.

Dejamos configurados quince marcadores, etiquetas sin tildes para la fuente, detección 640×480 a 20 FPS, cámara ideal 1280×960, confianza 0.75 y confirmación de eventos durante 120 ms. También limitamos el render a 720×1280 y aseguramos la limpieza de recursos.

**Validación:** 5/5 pruebas Jasmine/Karma, builds exitosos y detección sintética.
**Commits de referencia:** `6bca89`, `e9793de`.
**Estado:** aceptado.

#### PBI-04: permiso de cámara en Capacitor

Isnildo agregó el permiso `CAMERA` antes de crear la escena. No solicitamos `RECORD_AUDIO` porque no necesitábamos el micrófono.

El primer build Android falló por la confianza TLS mientras Gradle descargaba dependencias. La solución fue usar Gradle 8.14.3 local y configurar la confianza en el almacén de certificados de Windows.

**Validación:** SM-A015M con Android 12, cámara trasera 960×1280 a 30 FPS y 7/7 pruebas.
**Commit:** `3573891`.
**Estado:** aceptado.

#### PBI-05: APK y marcador 101 para prueba

Isnildo preparó una APK versionada, el atributo `data-salon`, un script reproducible, manifiesto y checksums. Con ese paquete el equipo pudo hacer una prueba controlada del marcador 101.

**Validación:** 7/7 pruebas, build exitoso y APK con Pattern 101.
**Commit:** `01f101b`.
**Estado:** aceptado administrativamente; la evidencia física completa quedó a cargo del equipo.

#### PBI-06: distinguir 101, 201 y 301

Isnildo y el equipo imprimieron tres marcadores y los probaron en el corredor. Cada marcador mostró su salón sin activaciones cruzadas. El Product Owner estuvo conforme con la prueba.

**Estado:** aceptado. No se generó un reporte técnico individual.

### 6.2. Sprint RA-2: backend, horarios y overlay

#### PBI-07: migración de PostgreSQL

Darwin implementó una migración transaccional e idempotente con advisory lock, `schema_migrations`, conexión SSL y pool para Neon. Se agregó `pattern_marker_id` y se mantuvo `barcode_value` como campo legacy nullable.

**Validación:** 5/5 pruebas y Neon con quince identificadores únicos.
**Commit:** `ab59a2e`.
**Estado:** migración verificada.

#### PBI-08: endpoint de horarios y Railway

Darwin creó `GET /api/rooms/:marker_id/schedule`. La API acepta Pattern y barcode legacy, y devuelve errores 400, 404 y 500 cuando corresponde. Después la desplegamos en Railway.

**Validación:** 11/11 pruebas del servidor y Postman 30/30. Luego del precalentamiento, la latencia se mantuvo entre 280 y 296 ms.
**Commits de referencia:** `4b91362`, `e4e80e7`.
**Estado:** desplegado y verificado.

#### PBI-09: `ArService`

Yeison incorporó `ArService` con `HttpClient`, signals, `switchMap`, cancelación de consultas antiguas, caché en memoria y mensajes amigables.

**Validación:** 23/23 pruebas y respuesta 200 para `pattern-101`.
**Commit:** `0a8339b`.
**Estado:** integración verificada.

#### PBI-10: overlay de Ionic

Yeison construyó una tarjeta semitransparente con la tabla semanal, estados de carga, error, horario vacío y caché. El overlay se oculta cuando se pierde el marcador.

**Validación:** 23/23 pruebas, 153 ms con caché, 472 ms sin caché, viewports 360×640 y 393×786, y prueba Serveo confirmada por el responsable.
**Commit:** `6d02d8d`.
**Estado:** funcionalidad verificada.

#### PBI-11: seed de quince salones

Darwin creó un seed idempotente, transaccional y parametrizado con 45 horarios de prueba, tres por salón. La segunda ejecución no insertó duplicados.

**Validación:** 17/17 pruebas del servidor y quince Pattern con respuesta 200.
**Commit:** `13a7ea9`.
**Estado:** verificado. Los horarios son de prueba, no datos institucionales definitivos.

#### PBI-12: actualizar horarios con JWT

Darwin implementó `PUT /api/rooms/:id/schedule` con JWT de administrador, validación de campos, `SELECT FOR UPDATE`, transacción y rollback. `JWT_SECRET` se configuró fuera del repositorio.

**Validación:** 27/27 pruebas del servidor, Postman local y público 17/17, persistencia y restauración verificadas.
**Commit:** `8099d7f`.
**Estado:** desplegado en Railway.

### 6.3. Sprint RA-3: experiencia y entrega

#### PBI-13: marcadores físicos

Isnildo y el equipo generaron quince marcadores principales, quince respaldos, etiquetas, PDFs a 15×15 cm, instrucciones, manifiesto y checksums. Los PNG se produjeron a 2048×2048.

En la prueba física, 201 y 202 detectaban bien. El salón 203 presentó problemas por ángulo, oclusión y contraluz. A partir de eso escribimos recomendaciones de impresión, laminado mate y montaje rígido.

**Commit:** `347e6ed`.
**Estado:** paquete digital listo; el trabajo físico en campus quedó a cargo del equipo.

#### PBI-14: estado guía, transición y contraste

Yeison agregó el mensaje `Apunta al marcador del salón`, un fade de 180 ms y la fuente Exo2Bold local. En las pruebas Serveo aparecieron fallos de CDN con `responseStatus 0`. La solución fue empaquetar A-Frame, AR.js, la fuente y `camera_para.dat` como recursos locales.

El contorno negro se evaluó y luego se retiró porque, al convertir la etiqueta en billboard, producía una superposición visual.

**Validación:** 24/24 pruebas, contraste mínimo 6.40:1 y detección simulada del marcador 101.
**Commit:** `dea7f89`.
**Estado:** técnicamente verificado.

#### PBI-15: caché offline

Yeison y Darwin agregaron un `Map` por marcador en `ArService`. Si la red falla, el último horario válido aparece de inmediato con el aviso `Sin conexión — datos del último acceso`. La caché se limpia al destruir el servicio.

**Validación:** 26/26 pruebas y navegador sin red conservando tres horarios.
**Commit:** `8d8cafd`.
**Estado:** verificado.

#### PBI-16: branding y flash

Yeison y Harvi incorporaron el logo oficial de la Universidad del Pacífico, los colores `#0a709c` y `#e8c843`, y un botón de flash accesible de 48×48 px. El servicio intenta primero `torch` sobre la pista del WebView y usa el plugin nativo Android como respaldo.

El logo se aplana sobre fondo blanco y se fija a 140×38 px para evitar artejos. Los errores del flash se muestran bajo el estado de detección y desaparecen a los cuatro segundos.

**Validación:** 33/33 pruebas Angular, responsive sin desbordamiento y flash físicamente probado.
**Commit:** `dbc2885`.
**Estado:** cerrado y aprobado.

#### PBI-17: APK release firmado

Isnildo configuró `signingConfigs.release` con credenciales externas, generó un keystore RSA de 2048 bits y estableció la versión 7 / `1.0`. El APK se verificó con `zipalign` y `apksigner`.

En la revisión física aparecieron cinco ajustes:

1. Las etiquetas podían invertirse cuando AR.js rotaba la pose. Implementamos un billboard para mantener la orientación de lectura.
2. El contorno negro duplicado producía interferencia visual y se retiró.
3. Las etiquetas 301–305 usaban blanco, poco visible sobre algunas superficies; las cambiamos a coral `#ff7a59`.
4. El mensaje de estado invadía el espacio del icono de flash; reservamos un margen de 76 px.
5. El bloque institucional se actualizó a `Bloque 16` en seed, pruebas y Neon.

**Validación:** firma v2 válida, sin `DEBUGGABLE`, instalación en SM-A015M con Android 12, 33/33 pruebas Angular, 27/27 pruebas del backend y desviación de orientación de 0° al rotar el marcador 180°.

**Commits:** `755829b`, `687f0f2`.
**Estado:** cerrado.

#### PBI-18: documento final y QR

Harvi y el equipo consolidaron este documento. Además, el backend publica el APK final y genera un código QR que apunta a la descarga pública.

Los entregables de este PBI son:

- Documento Markdown institucional.
- PDF final con figuras y referencias.
- README y CHANGELOG actualizados.
- APK alojado en el backend.
- Endpoint de descarga y endpoint de QR.
- Verificación pública de integridad y trazabilidad.

## 7. Errores que tuvimos y cómo los resolvimos

### 7.1. Barcode sin detección

**Lo que pasaba:** la cámara funcionaba, pero no se emitía `markerFound`.
**Qué encontramos:** `markersAreaEnabled=false`, incompatibilidad de `labelingMode` y ausencia de eventos.
**Qué hicimos:** cambiamos de Barcode a Pattern.
**Resultado:** quince marcadores estables y una relación clara entre marcador y salón.

### 7.2. Dependencias que fallaban por CDN

**Lo que pasaba:** A-Frame, AR.js y la fuente fallaban con `responseStatus 0` durante Serveo.
**Qué hicimos:** empaquetamos las librerías, la fuente y `camera_para.dat` como recursos locales.
**Resultado:** la app dejó de depender de un CDN en tiempo de ejecución.

### 7.3. Etiquetas que se invertían

**Lo que pasaba:** la etiqueta se veía bien durante unos segundos y luego aparecía invertida.
**La causa:** la etiqueta heredaba la rotación del marcador.
**La solución:** calculamos el cuaternio local a partir de la cámara y lo reaplicamos en `onBeforeRender`.
**La prueba:** rotamos el marcador 180° y la desviación quedó en 0°.

![Figura 2. Etiqueta invertida antes de la corrección](assets/figura-01-inversion-etiquetas-203.png)

![Figura 3. Un caso similar en el salón 101](assets/figura-02-inversion-etiquetas-101.png)

### 7.4. Flash nativo rechazado por Android

**Lo que pasaba:** `CameraManager.setTorchMode` devolvía `torch mode of camera 0 is not available because camera is in use`.
**La solución:** priorizar `torch` sobre la pista de video del WebView y dejar el plugin nativo como respaldo.
**Resultado:** el flash quedó operativo en la APK release.

![Figura 4. Error inicial del flash en la APK](assets/figura-03-error-flash-webview.png)

### 7.5. Contorno duplicado

**Lo que pasaba:** al implementar el billboard, la capa negra y el texto principal se superponían.
**La solución:** quitar el contorno y conservar Exo2Bold.
**Resultado:** una lectura limpia, sin texto duplicado.

### 7.6. Visibilidad de 301–305 y espacio del flash

**Lo que pasaba:** el blanco tenía poco contraste y el mensaje `Apunta al marcador del salón` rozaba el icono de flash.
**La solución:** usar coral `#ff7a59` y reservar 76 px a la derecha.
**Resultado:** separación visual estable en 360×640 y 393×786.

![Figura 5. Overlay del salón 302 antes del ajuste final](assets/figura-04-overlay-salon-302.png)

![Figura 6. Overlay corregido del salón 302](assets/figura-05-overlay-salon-302-corregido.png)

![Figura 7. Estado sin marcador con espacio reservado para el flash](assets/figura-06-estado-sin-marcador.png)

### 7.7. Bloque institucional

**Lo que pasaba:** el seed y la base de datos mostraban `Bloque A`.
**La corrección:** actualizamos a `Bloque 16` mediante el seed idempotente y revisamos la API pública.
**Resultado:** `GET /api/rooms/pattern-302/schedule` devuelve `block: "Bloque 16"`.

## 8. Pruebas y herramientas

### 8.1. Pruebas automatizadas

| Componente | Herramienta | Resultado final |
|---|---|---|
| Angular | Jasmine + Karma | 33/33 |
| Backend | Node Test | 28/28 |
| API | Postman | Consultas, errores, JWT y persistencia verificados |
| Android | ADB + `dumpsys package` | Versión 7 / 1.0 y permiso de cámara confirmados |
| APK | `zipalign` + `apksigner` | Alineación y firma v2 válidas |

### 8.2. Pruebas de cámara y AR

- Chrome for Testing con cámara simulada.
- Vídeos Y4M con resolución 1280×960.
- Detección del marcador 101.
- Rotación forzada de 180° para comprobar el billboard.
- Pruebas físicas en SM-A015M con Android 12.
- Serveo para revisar la aplicación desde el teléfono antes del release.

### 8.3. Compilación y firma

- Gradle 8.14.3 local.
- `assembleDebug` durante el desarrollo.
- `assembleRelease` para el entregable.
- Keystore externo y propiedades fuera del repositorio.
- `zipalign -c -v 4`.
- `apksigner verify --verbose --print-certs`.

### 8.4. Backend y despliegue

- PostgreSQL local y Neon.
- `pg` con pool y SSL.
- Migraciones con advisory lock.
- Railway en región US East.
- Postman con precalentamiento para medir latencia.
- Descarga pública del APK y generación de QR con `qrcode`.

## 9. Resultados

Al cerrar esta etapa quedaron los siguientes entregables:

1. Aplicación Android release versión 1.0.
2. Quince marcadores Pattern y quince salones configurados.
3. API REST desplegada en Railway.
4. Base de datos Neon con 45 horarios de prueba.
5. Actualización de horarios mediante JWT.
6. Caché offline por marcador.
7. Branding institucional y flash.
8. Etiquetas AR estables, legibles y sin contorno duplicado.
9. APK firmado y checksum público.
10. Código QR de descarga alojado en el backend.

### 9.1. Métricas finales

| Indicador | Valor |
|---|---:|
| Salones configurados | 15 |
| Horarios de prueba | 45 |
| Pruebas Angular | 33/33 |
| Pruebas backend | 28/28 |
| Versión Android | 7 / 1.0 |
| Tamaño del APK | 8 300 309 bytes |
| Firma | APK Signature Scheme v2 |
| Región Railway | US East |
| Latencia API con precalentamiento | 280–296 ms |

## 10. Descarga del APK y código QR

El APK está alojado en el backend para que el equipo pueda descargarlo sin depender de una máquina local.

**Descarga directa:**

<https://webar-matrices-binarias-production.up.railway.app/api/downloads/webar-matrices-binarias-v1.0.apk>

**Metadatos de entrega:**

<https://webar-matrices-binarias-production.up.railway.app/api/downloads>

**Código QR:**

<https://webar-matrices-binarias-production.up.railway.app/api/downloads/qr>

![Figura 8. Código QR de descarga del APK final](assets/webar-apk-qr.png)

**Integridad del archivo:**

- Nombre: `webar-matrices-binarias-v1.0.apk`.
- Tamaño: 8 300 309 bytes.
- SHA-256: `3474b8490b4366fc203244b7da0e2f522cbc2d18209fa2471d9646e5d3d1616e`.

Para comprobar la entrega, descargamos el APK desde Railway y recalculamos el SHA-256. El resultado coincidió con el archivo firmado localmente.

## 11. Conclusiones

Después de todo el proceso, quedó claro que el mayor trabajo no fue solamente dibujar el horario sobre la cámara. Lo más importante fue lograr que la detección fuera estable, que la app no se cayera al cambiar de salón y que la información se mantuviera disponible cuando la red fallaba.

La combinación de Angular, Ionic, A-Frame, AR.js y Capacitor nos permitió separar la interfaz de la escena AR y controlar mejor el ciclo de vida de la cámara. El cambio de Barcode a Pattern fue una de las decisiones más importantes, porque nos sacó de un problema que no se estaba resolviendo y nos dio una base estable para imprimir y probar.

La API y PostgreSQL en Neon también fueron claves. Gracias a eso, los horarios se pueden actualizar sin volver a compilar la aplicación. En la práctica, eso significa que el proyecto puede seguir creciendo sin depender de una APK nueva cada vez que cambia un horario.

Los errores de orientación, flash, contraste, espaciado y bloque institucional se corrigieron con evidencia y pruebas, no solamente con revisión visual. La firma del APK y la publicación de su descarga y QR completan el ciclo de entrega.

Como próximos pasos recomendamos cambiar los horarios de prueba por datos institucionales definitivos, registrar una segunda validación física en otro Android y terminar la impresión, laminado y colocación de los marcadores en el bloque 16.

## 12. Referencias

1. A-Frame. *Documentación oficial*. <https://aframe.io/docs/>
2. AR.js. *Documentación oficial*. <https://ar-js-org.github.io/AR.js-Docs/>
3. Angular. *Documentación oficial*. <https://angular.dev/>
4. Ionic. *Documentación oficial*. <https://ionicframework.com/docs>
5. Capacitor. *Documentación oficial*. <https://capacitorjs.com/docs>
6. PostgreSQL. *Documentación oficial*. <https://www.postgresql.org/docs/>
7. Neon. *Documentación oficial*. <https://neon.com/docs>
8. Railway. *Documentación oficial*. <https://docs.railway.com/>
9. Android Developers. *Firma de aplicaciones*. <https://developer.android.com/studio/publish/app-signing>
10. Jasmine. *Documentación oficial*. <https://jasmine.github.io/>
11. Karma. *Documentación oficial*. <https://karma-runner.github.io/>
12. Postman. *Documentación de aprendizaje*. <https://learning.postman.com/docs/>
13. Serveo. *Servicio de túnel SSH*. <https://serveo.net/>
14. Universidad del Pacífico. *Sitio institucional*. <https://www.unipacifico.edu.co/>

## Anexo A. Commits principales

| PBI | Commit o evidencia principal |
|---|---|
| PBI-02 | `0286b27`, `3e3e1bf` |
| PBI-03 | `6bca89`, `e9793de` |
| PBI-04 | `3573891` |
| PBI-05 | `01f101b` |
| PBI-07 | `ab59a2e` |
| PBI-08 | `4b91362`, `e4e80e7` |
| PBI-09 | `0a8339b` |
| PBI-10 | `6d02d8d` |
| PBI-11 | `13a7ea9` |
| PBI-12 | `8099d7f` |
| PBI-13 | `347e6ed` |
| PBI-14 | `dea7f89` |
| PBI-15 | `8d8cafd` |
| PBI-16 | `dbc2885` |
| PBI-17 | `755829b`, `687f0f2` |

## Anexo B. Estructura de la entrega

```text
WebAR/
├── src/                         # Aplicación Angular + Ionic + AR
├── server/                      # API Express + PostgreSQL
│   └── public/downloads/        # APK público de entrega
├── android/                     # Proyecto Capacitor Android
├── dist/pbi17/                  # APK firmado y checksum local
├── informe/                     # Documento académico final
│   ├── documento-profesor.md
│   ├── documento-profesor.pdf
│   └── assets/                  # Figuras, arquitectura y QR
├── scripts/                     # Herramientas de preparación
├── README.md                    # Guía vigente del proyecto
└── CHANGELOG.md                 # Historial de cambios
```
