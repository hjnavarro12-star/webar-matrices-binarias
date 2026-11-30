const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { once } = require('node:events');
const test = require('node:test');
const express = require('express');

const downloadsRouter = require('../src/routes/downloads');

test('publica metadata, QR y APK final con integridad', async () => {
  const app = express();
  app.use('/api/downloads', downloadsRouter);
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');

  try {
    const baseUrl = `http://127.0.0.1:${server.address().port}`;
    const metadataResponse = await fetch(`${baseUrl}/api/downloads`);
    assert.equal(metadataResponse.status, 200);
    const metadata = await metadataResponse.json();
    assert.equal(metadata.versionName, '1.0');
    assert.equal(metadata.versionCode, 7);
    assert.equal(metadata.apk, '/api/downloads/webar-matrices-binarias-v1.0.apk');
    assert.equal(metadata.sha256, '3474b8490b4366fc203244b7da0e2f522cbc2d18209fa2471d9646e5d3d1616e');
    assert.equal(metadata.size, 8300309);

    const qrResponse = await fetch(`${baseUrl}/api/downloads/qr`);
    assert.equal(qrResponse.status, 200);
    assert.match(qrResponse.headers.get('content-type'), /image\/png/);
    const qr = Buffer.from(await qrResponse.arrayBuffer());
    assert.deepEqual([...qr.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
    assert.ok(qr.length > 1000);

    const apkResponse = await fetch(`${baseUrl}/api/downloads/webar-matrices-binarias-v1.0.apk`);
    assert.equal(apkResponse.status, 200);
    assert.match(apkResponse.headers.get('content-type'), /application\/vnd\.android\.package-archive/);
    const apk = Buffer.from(await apkResponse.arrayBuffer());
    assert.equal(apk.length, metadata.size);
    assert.equal(crypto.createHash('sha256').update(apk).digest('hex'), metadata.sha256);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});
