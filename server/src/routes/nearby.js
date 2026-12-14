const express = require('express');

const router = express.Router();

// Topología estática del Bloque 16 — 3 pisos, 1 pasillo por piso, 5 salones por pasillo
// Posición 1 (derecha) → posición 5 (izquierda)
const TOPOLOGY = [
  {
    floor: 1,
    corridor: [
      { pattern_marker_id: 'pattern-101', name: 'Salón 101', position: 1 },
      { pattern_marker_id: 'pattern-102', name: 'Salón 102', position: 2 },
      { pattern_marker_id: 'pattern-103', name: 'Salón 103', position: 3 },
      { pattern_marker_id: 'pattern-104', name: 'Salón 104', position: 4 },
      { pattern_marker_id: 'pattern-105', name: 'Salón 105', position: 5 },
    ],
  },
  {
    floor: 2,
    corridor: [
      { pattern_marker_id: 'pattern-201', name: 'Salón 201', position: 1 },
      { pattern_marker_id: 'pattern-202', name: 'Salón 202', position: 2 },
      { pattern_marker_id: 'pattern-203', name: 'Salón 203', position: 3 },
      { pattern_marker_id: 'pattern-204', name: 'Salón 204', position: 4 },
      { pattern_marker_id: 'pattern-205', name: 'Salón 205', position: 5 },
    ],
  },
  {
    floor: 3,
    corridor: [
      { pattern_marker_id: 'pattern-301', name: 'Salón 301', position: 1 },
      { pattern_marker_id: 'pattern-302', name: 'Salón 302', position: 2 },
      { pattern_marker_id: 'pattern-303', name: 'Salón 303', position: 3 },
      { pattern_marker_id: 'pattern-304', name: 'Salón 304', position: 4 },
      { pattern_marker_id: 'pattern-305', name: 'Salón 305', position: 5 },
    ],
  },
];

router.get('/:marker_id/nearby', (req, res) => {
  const { marker_id } = req.params;

  // Validar formato pattern-NNN (exactamente 3 dígitos)
  if (!/^pattern-\d{3}$/.test(marker_id)) {
    return res.status(400).json({ error: 'Identificador inválido. Usa el formato pattern-NNN.' });
  }

  // Buscar el pasillo que contiene el marker_id
  const floor_entry = TOPOLOGY.find(entry =>
    entry.corridor.some(room => room.pattern_marker_id === marker_id)
  );

  if (!floor_entry) {
    return res.status(404).json({ error: 'Salón no encontrado en la topología.' });
  }

  const nearby = floor_entry.corridor.filter(room => room.pattern_marker_id !== marker_id);

  return res.json({
    current: marker_id,
    floor: floor_entry.floor,
    corridor: floor_entry.corridor,
    nearby,
  });
});

module.exports = router;
