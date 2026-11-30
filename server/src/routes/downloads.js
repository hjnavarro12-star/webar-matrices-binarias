const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const express = require('express');
const QRCode = require('qrcode');

const router = express.Router();
const APK_FILE = path.join(__dirname, '..', '..', 'public', 'downloads', 'webar-matrices-binarias-v1.0.apk');
const APK_ROUTE = '/api/downloads/webar-matrices-binarias-v1.0.apk';
const PUBLIC_BASE_URL = (process.env.PUBLIC_BASE_URL || 'https://webar-matrices-binarias-production.up.railway.app')
  .replace(/\/$/, '');
const DOWNLOAD_URL = `${PUBLIC_BASE_URL}${APK_ROUTE}`;
const SHA256 = fs.existsSync(APK_FILE)
  ? crypto.createHash('sha256').update(fs.readFileSync(APK_FILE)).digest('hex')
  : null;

router.get('/', (req, res) => {
  res.json({
    name: 'WebAR: matrices binarias',
    versionName: '1.0',
    versionCode: 7,
    apk: APK_ROUTE,
    downloadUrl: DOWNLOAD_URL,
    qr: '/api/downloads/qr',
    sha256: SHA256,
    size: fs.existsSync(APK_FILE) ? fs.statSync(APK_FILE).size : null,
  });
});

router.get('/qr', async (req, res) => {
  if (!fs.existsSync(APK_FILE)) {
    return res.status(404).json({ error: 'El APK no está disponible.' });
  }

  try {
    const qr = await QRCode.toBuffer(DOWNLOAD_URL, {
      type: 'png',
      width: 512,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0a709c',
        light: '#ffffff',
      },
    });
    res.set('Cache-Control', 'public, max-age=86400');
    return res.type('png').send(qr);
  } catch (error) {
    console.error('[downloads] Error al generar el QR:', error.message);
    return res.status(500).json({ error: 'No se pudo generar el QR.' });
  }
});

router.get('/webar-matrices-binarias-v1.0.apk', (req, res) => {
  if (!fs.existsSync(APK_FILE)) {
    return res.status(404).json({ error: 'El APK no está disponible.' });
  }

  res.set('Cache-Control', 'public, max-age=3600');
  return res.download(APK_FILE, 'webar-matrices-binarias-v1.0.apk');
});

module.exports = router;
