const assert = require('node:assert/strict');
const { once } = require('node:events');
const express = require('express');
const { test } = require('node:test');

const nearbyRouter = require('../src/routes/nearby');

async function request(path) {
  const app = express();
  app.use('/api/rooms', nearbyRouter);
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');

  try {
    const { port } = server.address();
    const response = await fetch(`http://127.0.0.1:${port}${path}`);
    return {
      status: response.status,
      body: await response.json(),
    };
  } finally {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
}

test('devuelve piso 1 y pasillo completo para pattern-103, nearby excluye al actual', async () => {
  const result = await request('/api/rooms/pattern-103/nearby');

  assert.equal(result.status, 200);
  assert.equal(result.body.current, 'pattern-103');
  assert.equal(result.body.floor, 1);
  assert.equal(result.body.corridor.length, 5);
  assert.deepEqual(result.body.corridor, [
    { pattern_marker_id: 'pattern-101', name: 'Salón 101', position: 1 },
    { pattern_marker_id: 'pattern-102', name: 'Salón 102', position: 2 },
    { pattern_marker_id: 'pattern-103', name: 'Salón 103', position: 3 },
    { pattern_marker_id: 'pattern-104', name: 'Salón 104', position: 4 },
    { pattern_marker_id: 'pattern-105', name: 'Salón 105', position: 5 },
  ]);
  assert.equal(result.body.nearby.length, 4);
  assert.equal(result.body.nearby.some(r => r.pattern_marker_id === 'pattern-103'), false);
});

test('devuelve piso 3 y pasillo correcto para pattern-301', async () => {
  const result = await request('/api/rooms/pattern-301/nearby');

  assert.equal(result.status, 200);
  assert.equal(result.body.current, 'pattern-301');
  assert.equal(result.body.floor, 3);
  assert.equal(result.body.corridor.length, 5);
  assert.deepEqual(result.body.corridor, [
    { pattern_marker_id: 'pattern-301', name: 'Salón 301', position: 1 },
    { pattern_marker_id: 'pattern-302', name: 'Salón 302', position: 2 },
    { pattern_marker_id: 'pattern-303', name: 'Salón 303', position: 3 },
    { pattern_marker_id: 'pattern-304', name: 'Salón 304', position: 4 },
    { pattern_marker_id: 'pattern-305', name: 'Salón 305', position: 5 },
  ]);
});

test('nearby de pattern-205 no incluye a pattern-205, floor es 2', async () => {
  const result = await request('/api/rooms/pattern-205/nearby');

  assert.equal(result.status, 200);
  assert.equal(result.body.floor, 2);
  assert.equal(result.body.nearby.some(r => r.pattern_marker_id === 'pattern-205'), false);
  assert.equal(result.body.nearby.length, 4);
});

test('devuelve 404 para pattern-999 que no existe en la topología', async () => {
  const result = await request('/api/rooms/pattern-999/nearby');

  assert.equal(result.status, 404);
  assert.match(result.body.error, /no encontrado/);
});

test('devuelve 400 para identificador con formato inválido', async () => {
  const result = await request('/api/rooms/barcode-invalid/nearby');

  assert.equal(result.status, 400);
  assert.match(result.body.error, /Identificador inválido/);
});
