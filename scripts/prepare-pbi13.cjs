const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const PDFDocument = require('pdfkit');

const root = path.resolve(__dirname, '..');
const sourceDir = path.join(root, 'src', 'app', 'features', 'ar', 'poc', 'markers', 'print');
const outputDir = path.join(root, 'dist', 'pbi13');
const salones = [
  '101', '102', '103', '104', '105',
  '201', '202', '203', '204', '205',
  '301', '302', '303', '304', '305',
];
const MM = 72 / 25.4;
const pageWidth = 210 * MM;
const pageHeight = 297 * MM;

function pngDimensions(file) {
  const data = fs.readFileSync(file);
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (!data.subarray(0, 8).equals(signature) || data.toString('ascii', 12, 16) !== 'IHDR') {
    throw new Error(`PNG inválido: ${file}`);
  }
  return { width: data.readUInt32BE(16), height: data.readUInt32BE(20) };
}

function sha256(file) {
  return createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function countPdfPages(file) {
  const content = fs.readFileSync(file, 'latin1');
  return (content.match(/\/Type\s*\/Page\b/g) || []).length;
}

function writePdf(doc, file) {
  return new Promise((resolve, reject) => {
    const stream = fs.createWriteStream(file);
    stream.on('finish', resolve);
    stream.on('error', reject);
    doc.pipe(stream);
    doc.end();
  });
}

async function createMarkersPdf(copy, copyDir) {
  const file = path.join(outputDir, `marcadores-${copy}.pdf`);
  const doc = new PDFDocument({ size: 'A4', margin: 10 * MM });

  for (const [index, salon] of salones.entries()) {
    if (index > 0) doc.addPage();
    const markerSize = 150 * MM;
    const markerX = (pageWidth - markerSize) / 2;
    const markerY = 62;

    doc.fillColor('#111111');
    doc.font('Helvetica-Bold').fontSize(15);
    doc.text(`RA-PBI-13 · ${copy} · Salón ${salon}`, 0, 32, {
      width: pageWidth,
      align: 'center',
    });
    doc.image(path.join(copyDir, `marker-${salon}.png`), markerX, markerY, {
      width: markerSize,
      height: markerSize,
    });

    const labelY = markerY + markerSize + 14;
    doc.lineWidth(2).strokeColor('#111111');
    doc.rect(markerX, labelY, markerSize, 48).stroke();
    doc.font('Helvetica-Bold').fontSize(19);
    doc.text(`Salón ${salon}`, markerX + 12, labelY + 10);
    doc.font('Helvetica').fontSize(10);
    doc.text(`Pattern-${salon} · 15 × 15 cm`, markerX + 12, labelY + 31);

    const calibrationSize = 50 * MM;
    const calibrationX = (pageWidth - calibrationSize) / 2;
    const calibrationY = labelY + 66;
    doc.lineWidth(1).rect(calibrationX, calibrationY, calibrationSize, calibrationSize).stroke();
    doc.font('Helvetica').fontSize(9);
    doc.text('50 mm', 0, calibrationY + calibrationSize / 2 - 5, {
      width: pageWidth,
      align: 'center',
    });

    doc.font('Helvetica-Bold').fontSize(9);
    doc.text('Imprimir al 100 % · tamaño real · no ajustar a la página', 0, 768, {
      width: pageWidth,
      align: 'center',
    });
  }

  await writePdf(doc, file);
  return file;
}

async function createLabelsPdf() {
  const file = path.join(outputDir, 'etiquetas.pdf');
  const doc = new PDFDocument({ size: 'A4' });
  const chunks = [salones.slice(0, 8), salones.slice(8)];
  const margin = 12 * MM;
  const gap = 8 * MM;
  const cellWidth = (pageWidth - margin * 2 - gap) / 2;
  const cellHeight = (pageHeight - margin * 2 - gap * 3) / 4;

  for (const [pageIndex, chunk] of chunks.entries()) {
    if (pageIndex > 0) doc.addPage();
    for (const [index, salon] of chunk.entries()) {
      const column = index % 2;
      const row = Math.floor(index / 2);
      const x = margin + column * (cellWidth + gap);
      const y = margin + row * (cellHeight + gap);
      doc.lineWidth(2).strokeColor('#111111');
      doc.rect(x, y, cellWidth, cellHeight).stroke();
      doc.fillColor('#111111');
      doc.font('Helvetica-Bold').fontSize(22);
      doc.text(`Salón ${salon}`, x, y + cellHeight / 2 - 38, {
        width: cellWidth,
        align: 'center',
      });
      doc.font('Helvetica').fontSize(13);
      doc.text(`Pattern-${salon}`, x, y + cellHeight / 2 - 5, {
        width: cellWidth,
        align: 'center',
      });
      doc.font('Helvetica').fontSize(9);
      doc.text('Marcador 15 × 15 cm', x, y + cellHeight / 2 + 19, {
        width: cellWidth,
        align: 'center',
      });
    }
  }

  await writePdf(doc, file);
  return file;
}

async function createInstructionsPdf() {
  const file = path.join(outputDir, 'instrucciones.pdf');
  const doc = new PDFDocument({ size: 'A4', margin: 14 * MM });
  doc.fillColor('#111111');
  doc.font('Helvetica-Bold').fontSize(20);
  doc.text('RA-PBI-13 · Marcadores físicos', 14 * MM, 14 * MM);

  doc.lineWidth(1).strokeColor('#111111');
  doc.rect(14 * MM, 54 * MM, pageWidth - 28 * MM, 15 * MM).stroke();
  doc.font('Helvetica-Bold').fontSize(9);
  doc.text('Imprimir al 100 % o escala real. Desactivar ajustar a página y escala automática.', 17 * MM, 59 * MM, {
    width: pageWidth - 34 * MM,
  });

  doc.font('Helvetica-Bold').fontSize(12);
  doc.text('Paquete', 14 * MM, 74 * MM);
  const steps = [
    '1. Imprimir marcadores-principales.pdf: 15 páginas, una por salón.',
    '2. Imprimir marcadores-respaldos.pdf: 15 páginas de respaldo.',
    '3. Imprimir etiquetas.pdf: 15 etiquetas visibles para las puertas.',
    '4. Verificar el cuadrado de calibración de 50 mm antes del lote completo.',
    '5. Recortar, laminar principales y respaldos, y colocarlos en las puertas 101–305.',
  ];
  doc.font('Helvetica').fontSize(9);
  steps.forEach((step, index) => {
    doc.text(step, 14 * MM, (82 + index * 7) * MM, { width: pageWidth - 28 * MM });
  });

  doc.font('Helvetica-Bold').fontSize(12);
  doc.text('Verificación física posterior', 14 * MM, 124 * MM);
  doc.font('Helvetica').fontSize(9);
  doc.text(
    'La APK debe detectar cada marcador y mostrar el salón correspondiente. Registrar tester, dispositivo, Android, navegador/APK, fecha y evidencia identificable. No cerrar el PBI solo por existir el paquete digital.',
    14 * MM,
    132 * MM,
    { width: pageWidth - 28 * MM },
  );

  const tableTop = 160 * MM;
  const rowHeight = 7 * MM;
  const columns = [14 * MM, 48 * MM, 104 * MM, pageWidth - 14 * MM];
  doc.font('Helvetica-Bold').fontSize(8);
  doc.text('Salón', columns[0] + 4, tableTop + 4);
  doc.text('Pattern', columns[1] + 4, tableTop + 4);
  doc.text('PNG', columns[2] + 4, tableTop + 4);
  doc.font('Helvetica').fontSize(8);
  for (const [index, salon] of salones.entries()) {
    const y = tableTop + (index + 1) * rowHeight;
    doc.text(salon, columns[0] + 4, y + 3);
    doc.text(`pattern-${salon}`, columns[1] + 4, y + 3);
    doc.text(`marker-${salon}.png`, columns[2] + 4, y + 3);
  }
  doc.lineWidth(0.5).strokeColor('#777777');
  for (let row = 0; row <= salones.length + 1; row++) {
    const y = tableTop + row * rowHeight;
    doc.moveTo(columns[0], y).lineTo(columns[3], y).stroke();
  }
  for (const x of columns) {
    doc.moveTo(x, tableTop).lineTo(x, tableTop + (salones.length + 1) * rowHeight).stroke();
  }

  await writePdf(doc, file);
  return file;
}

async function main() {
  fs.rmSync(outputDir, { recursive: true, force: true });
  fs.mkdirSync(path.join(outputDir, 'principales'), { recursive: true });
  fs.mkdirSync(path.join(outputDir, 'respaldos'), { recursive: true });

  const markers = [];
  for (const salon of salones) {
    const source = path.join(sourceDir, `marker-${salon}.png`);
    const dimensions = pngDimensions(source);
    if (dimensions.width !== 2048 || dimensions.height !== 2048) {
      throw new Error(`El marcador ${salon} no mide 2048×2048.`);
    }
    for (const copy of ['principales', 'respaldos']) {
      fs.copyFileSync(source, path.join(outputDir, copy, `marker-${salon}.png`));
    }
    markers.push({ salon, pattern: `pattern-${salon}`, source: path.relative(root, source), width: dimensions.width, height: dimensions.height });
  }

  const pdfs = {
    principals: await createMarkersPdf('principales', path.join(outputDir, 'principales')),
    backups: await createMarkersPdf('respaldos', path.join(outputDir, 'respaldos')),
    labels: await createLabelsPdf(),
    instructions: await createInstructionsPdf(),
  };
  const expectedPages = { principals: 15, backups: 15, labels: 2, instructions: 1 };
  for (const [key, file] of Object.entries(pdfs)) {
    const pages = countPdfPages(file);
    if (pages !== expectedPages[key]) {
      throw new Error(`${path.basename(file)} tiene ${pages} páginas; se esperaban ${expectedPages[key]}.`);
    }
  }

  const commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
  const manifest = {
    pbi: 'RA-PBI-13',
    generatedAt: new Date().toISOString(),
    commit,
    printScale: '100% / tamaño real',
    markerSizeCm: { width: 15, height: 15 },
    calibrationMm: 50,
    markers,
    pdfs: Object.fromEntries(Object.entries(pdfs).map(([key, file]) => [key, {
      file: path.relative(outputDir, file).split(path.sep).join('/'),
      pages: expectedPages[key],
    }])),
    physicalPending: ['impresión', 'laminado', 'colocación', 'detección en campus'],
  };
  fs.writeFileSync(path.join(outputDir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);

  const files = [];
  function collect(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) collect(file);
      else files.push(path.relative(outputDir, file).split(path.sep).join('/'));
    }
  }
  collect(outputDir);
  const checksums = files.sort().map(file => `${sha256(path.join(outputDir, file))}  ${file}`).join('\n');
  fs.writeFileSync(path.join(outputDir, 'SHA256SUMS.txt'), `${checksums}\n`);
  console.log(`Paquete PBI-13 listo en ${outputDir}`);
  console.log('15 principales + 15 respaldos + 15 etiquetas');
}

main().catch(error => {
  console.error(error.stack || error.message);
  process.exitCode = 1;
});
