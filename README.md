# WebAR: matrices binarias

**Módulo de Realidad Aumentada para identificación de salones**  
Universidad del Pacífico — Buenaventura, Colombia  
Programa de Ingeniería de Sistemas · Seminario de Actualización II · 2026

---

## ¿Qué es WebAR?

WebAR es una aplicación Android que permite apuntar la cámara hacia un marcador Pattern colocado en la puerta de un salón y visualizar el horario semanal correspondiente sobre la imagen en tiempo real.

La aplicación no utiliza GPS, lectura de QR ni captura de fotografías. El marcador identifica el salón y la aplicación consulta el horario en una API REST conectada a PostgreSQL.

## Características principales

- Detección de quince marcadores Pattern, del salón 101 al 305.
- Overlay Ionic con horario semanal, materia y docente.
- **Horario fijo al perder el marcador** — el overlay permanece visible hasta cerrarlo con ✕.
- **Detalle por materia** — cada fila del horario es tocable y abre el detalle del docente.
- **Salones cercanos** — al detectar un salón aparecen los otros cuatro del mismo pasillo.
- Consulta en tiempo real a Railway/Neon.
- Caché offline del último horario por marcador.
- Botón de flash para clases nocturnas o con poca iluminación.
- Etiquetas AR estables, legibles y sin diacríticos.
- Branding institucional de la Universidad del Pacífico.
- APK release firmado y descarga pública mediante código QR.

## Equipo

| Rol | Nombre | GitHub |
|---|---|---|
| Product Owner + Scrum Master | Harvi Jessy Navarro Gutierrez | hjnavarro12-star |
| Frontend AR | Yeison Stiven Lozano Angulo | lozanoangulo |
| Backend | Darwin Andrés Murillo Torres | dandresmurillo |
| Mobile y QA | Isnildo Equia Pertega | isnildoper20-droid |

## Stack tecnológico

| Capa | Tecnología | Versión |
|---|---|---|
| Framework UI | Angular + Ionic | 22.2.4 + 8 |
| Detección AR | AR.js | 3.4.5 |
| Motor 3D | A-Frame | 1.3.0 |
| Empaquetado Android | Capacitor | 8 |
| Lenguaje | TypeScript | 6.0 strict |
| Backend | Node.js + Express | 4.21 |
| Base de datos | PostgreSQL en Neon | — |
| Despliegue | Railway | Región US East |
| Build Android | Gradle | 8.14.3 |
| Pruebas | Jasmine, Karma, Node Test, Postman | — |

## Arquitectura

```text
Cámara Android
    ↓
Capacitor WebView
    ↓
Angular / Ionic
    ├── ArViewComponent
    ├── ScheduleOverlayComponent
    ├── ArService
    └── FlashlightService
    ↓
A-Frame + AR.js
    ↓
API Express en Railway
    ↓
PostgreSQL en Neon
```

La escena AR se crea fuera de `NgZone`, usa `OnPush` y signals, y libera cámara, render loop y callbacks al destruirse.

## Descarga del APK

**APK final:** `webar-matrices-binarias-v1.1.apk`

- Versión: `1.1` (`versionCode 8`).
- Tamaño: 8 301 977 bytes.
- SHA-256: `3223374a46eae2da3977fc30889da29d6d5fc7f58258d100d25e1d0f59c2d46a`.
- Firma: APK Signature Scheme v2.
- `minSdk`: 24.
- `targetSdk`: 36.

**Descarga directa:**

<https://webar-matrices-binarias-production.up.railway.app/api/downloads/webar-matrices-binarias-v1.1.apk>

**Código QR:**

<https://webar-matrices-binarias-production.up.railway.app/api/downloads/qr>

**Metadatos de entrega:**

<https://webar-matrices-binarias-production.up.railway.app/api/downloads>

El backend calcula el SHA-256 del archivo alojado y lo expone junto a la versión, el tamaño y las rutas de descarga.

## Documento académico

La entrega formal de PBI-18 se encuentra en `informe/`:

- `informe/documento-profesor.md`
- `informe/documento-profesor.pdf`
- `informe/assets/`

Para regenerar el PDF desde el Markdown:

```bash
npm run informe:pdf
```

## Estructura del repositorio

```text
WebAR/
├── src/
│   ├── app/features/ar/
│   │   ├── components/
│   │   ├── services/
│   │   └── models/
│   └── assets/
│       ├── markers/
│       └── vendor/
├── server/
│   ├── src/
│   │   ├── routes/
│   │   ├── migrate.js
│   │   └── seed-rooms.js
│   ├── test/
│   └── public/downloads/
├── android/
├── scripts/
├── dist/
├── README.md
└── CHANGELOG.md
```

## Instalación y desarrollo

### Requisitos

- Node.js LTS.
- npm.
- Java 21.
- Android SDK con `compileSdk 36`.
- Gradle 8.14.3.
- Chromium o Chrome para las pruebas Angular.

### Frontend

```bash
npm install
npm start
```

La aplicación queda disponible en `http://localhost:4200`.

### Build web

```bash
npm run build:dev
npm run build
```

### Android debug

```bash
npm run build
npx cap sync android
android/gradle-dist/gradle-8.14.3/bin/gradle.bat -p android assembleDebug
```

La copia local de Gradle se guarda en `android/gradle-dist/`, está ignorada por Git y evita depender de la carpeta temporal del sistema.

### Android release firmado

Gradle busca las credenciales en `~/.android/webar-release.properties` o en la ruta indicada por `WEBAR_KEYSTORE_PROPERTIES`.

El archivo debe contener:

```properties
storeFile=C:/ruta/al/keystore.jks
storePassword=...
keyAlias=webar-release
keyPassword=...
```

Nunca se deben subir el keystore ni las contraseñas al repositorio.

```bash
npm run build
npx cap sync android
android/gradle-dist/gradle-8.14.3/bin/gradle.bat -p android assembleRelease
```

El APK se genera en `android/app/build/outputs/apk/release/app-release.apk`.

## Backend

```bash
cd server
npm install
```

Configurar `.env` con:

- `DATABASE_URL` o parámetros `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`.
- `DB_SSL=true` para Neon.
- `JWT_SECRET` para habilitar el `PUT`.
- `PUBLIC_BASE_URL` opcional; por defecto se usa el dominio de Railway.

Comandos:

```bash
npm run migrate
npm run db:seed
npm run db:verify
npm test
npm start
```

La API queda disponible en `http://localhost:3001`.

## API

### Health

```http
GET /api/health
```

### Horario por marcador

```http
GET /api/rooms/pattern-101/schedule
```

Respuesta:

```json
{
  "room": {
    "id": 1,
    "name": "Salón 101",
    "pattern_marker_id": "pattern-101",
    "block": "Bloque 16",
    "capacity": null
  },
  "schedule": [
    {
      "day": "lunes",
      "start_time": "07:00",
      "end_time": "09:00",
      "subject": "Cálculo I",
      "teacher": "Prof. García"
    }
  ]
}
```

También se acepta un barcode legacy entre 1 y 64.

Los campos `teacher_email`, `group_name` y `credits` son opcionales y pueden ser `null`.

### Salones cercanos

```http
GET /api/rooms/pattern-103/nearby
```

Devuelve el pasillo completo del piso y los cuatro salones adyacentes al consultado.

### Actualizar horario

```http
PUT /api/rooms/1/schedule
Authorization: Bearer <JWT con role admin>
Content-Type: application/json
```

```json
{
  "schedule": [
    {
      "day": "lunes",
      "start_time": "07:00",
      "end_time": "09:00",
      "subject": "Cálculo I",
      "teacher": "Prof. García"
    }
  ]
}
```

El reemplazo es transaccional, valida los campos y responde `200 { "updated": true }`.

### Descarga del APK

```http
GET /api/downloads
GET /api/downloads/webar-matrices-binarias-v1.1.apk
GET /api/downloads/qr
```

## Marcadores físicos

```bash
npm run pbi13:prepare
```

Genera `dist/pbi13/` con quince marcadores principales, quince respaldos, etiquetas, PDFs a 15×15 cm, instrucciones, manifiesto y checksums.

Recomendaciones:

- Imprimir a 15×15 cm como mínimo.
- No recortar el borde negro exterior.
- Usar laminado mate y montaje rígido.
- Evitar contraluz y reflejos.
- Mantener una zona blanca amplia alrededor del marcador.

## Pruebas

```bash
npm test
cd server && npm test
```

La configuración `karma.conf.js` utiliza `ChromeHeadlessNoSandbox`. En equipos sin Chrome instalado, defina `CHROME_BIN` con la ruta de un navegador Chromium.

## Estado actual

- PBI-01 a PBI-22: implementación técnica y trazabilidad registradas.
- Release Android 1.1: firmado, verificado e instalado en SM-A015M.
- Novedades v1.1: horario fijo al perder el marcador, detalle del docente por materia y sección de salones cercanos por pasillo.
- Backend: desplegado en Railway y conectado a Neon.
- Descarga y QR del APK: públicos y verificados.
- Pendiente de evidencia complementaria: segunda validación física en otro dispositivo Android y reemplazo de horarios de prueba por datos institucionales definitivos.

## Licencia

Proyecto académico de la Universidad del Pacífico — ver [LICENSE](LICENSE) para términos completos.  
Uso no comercial libre con atribución. Uso comercial requiere autorización escrita.
