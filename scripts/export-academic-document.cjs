const fs = require('fs');
const path = require('path');
const { marked } = require('marked');
const puppeteer = require('puppeteer-core');

const root = path.resolve(__dirname, '..');
const source = path.join(root, 'informe', 'documento-profesor.md');
const output = path.join(root, 'informe', 'documento-profesor.pdf');

function findChrome() {
  const candidates = [
    process.env.CHROME_BIN,
    path.join(root, '.cache', 'chrome-for-testing', 'chrome-win64', 'chrome.exe'),
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  ].filter(Boolean);
  return candidates.find((candidate) => fs.existsSync(candidate));
}

function prepareMarkdown(markdown) {
  return markdown.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (match, alt, src) => {
    if (/^https?:\/\//i.test(src)) return match;
    const absolute = path.resolve(path.dirname(source), src);
    const extension = path.extname(absolute).slice(1).toLowerCase();
    const mime = extension === 'svg' ? 'image/svg+xml' : `image/${extension}`;
    const url = `data:${mime};base64,${fs.readFileSync(absolute).toString('base64')}`;
    if (alt === 'Universidad del Pacífico') {
      return `<img class="cover-logo" src="${url}" alt="${alt}" />`;
    }
    return `<figure><img src="${url}" alt="${alt}" /><figcaption>${alt}</figcaption></figure>`;
  });
}

const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<title>WebAR: matrices binarias — Documento técnico y académico</title>
<style>
  @page { size: A4; margin: 18mm 16mm 18mm 16mm; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    color: #243746;
    font-family: Arial, Helvetica, sans-serif;
    font-size: 10.5pt;
    line-height: 1.45;
  }
  h1, h2, h3, h4 {
    color: #0a709c;
    line-height: 1.2;
    break-after: avoid;
  }
  h1 { font-size: 21pt; margin: 0 0 8mm; }
  h2 { font-size: 15pt; margin: 8mm 0 3mm; border-bottom: 1px solid #e8c843; padding-bottom: 1.5mm; }
  h3 { font-size: 12.5pt; margin: 6mm 0 2mm; }
  h4 { font-size: 11pt; margin: 4mm 0 2mm; }
  p { margin: 0 0 3mm; text-align: justify; }
  ul, ol { margin: 0 0 3mm 5mm; padding-left: 4mm; }
  li { margin-bottom: 1.2mm; }
  strong { color: #123f54; }
  a { color: #0a709c; text-decoration: none; overflow-wrap: anywhere; }
  table {
    width: 100%;
    border-collapse: collapse;
    margin: 3mm 0 5mm;
    font-size: 8.8pt;
    break-inside: auto;
  }
  th {
    background: #0a709c;
    color: #fff;
    text-align: left;
    padding: 2.2mm;
    border: 1px solid #0a709c;
  }
  td {
    padding: 2mm 2.2mm;
    border: 1px solid #cbd5dc;
    vertical-align: top;
  }
  tr:nth-child(even) td { background: #f3f8fa; }
  tr { break-inside: avoid; }
  pre {
    background: #f3f6f8;
    border: 1px solid #cbd5dc;
    border-left: 4px solid #0a709c;
    padding: 3mm;
    font-size: 8.2pt;
    line-height: 1.35;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    break-inside: avoid;
  }
  code { font-family: Consolas, "Courier New", monospace; font-size: 0.92em; }
  figure { margin: 4mm auto 6mm; text-align: center; break-inside: avoid; }
  figure img { max-width: 100%; max-height: 205mm; height: auto; border: 1px solid #d7e1e7; border-radius: 3mm; }
  figcaption { margin-top: 2mm; color: #4b6472; font-size: 9pt; font-style: italic; }
  .page-break { break-before: page; }
  .cover-page {
    min-height: 252mm;
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    break-after: page;
    padding: 8mm 4mm 0;
  }
  .cover-logo { width: 230px; height: auto; margin-bottom: 10mm; }
  .cover-university { color: #0a709c; font-size: 19pt; font-weight: 700; letter-spacing: 1.2px; }
  .cover-program { margin-top: 2mm; color: #38515f; font-size: 13pt; }
  .cover-course { margin-top: 1.5mm; color: #38515f; font-size: 11pt; }
  .cover-title { margin-top: 20mm; font-size: 25pt; max-width: 165mm; }
  .cover-subtitle { margin-top: 5mm; color: #e8c843; font-size: 14pt; font-weight: 700; }
  .cover-meta { margin-top: 16mm; color: #243746; font-size: 10.5pt; line-height: 1.55; }
  .cover-footer { margin-top: auto; padding-top: 10mm; color: #4b6472; font-size: 10pt; }
</style>
</head>
<body>
${marked.parse(prepareMarkdown(fs.readFileSync(source, 'utf8')), { gfm: true })}
</body>
</html>`;

(async () => {
  const executablePath = findChrome();
  if (!executablePath) {
    throw new Error('No se encontró Chrome, Chromium ni Edge para exportar el PDF.');
  }

  fs.mkdirSync(path.dirname(output), { recursive: true });
  const browser = await puppeteer.launch({
    executablePath,
    headless: true,
    args: ['--no-sandbox', '--disable-gpu', '--allow-file-access-from-files'],
  });

  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.evaluate(async () => {
      const imagesReady = Promise.all(Array.from(document.images).map((image) => {
        if (image.complete) return Promise.resolve();
        return new Promise((resolve) => {
          image.addEventListener('load', resolve, { once: true });
          image.addEventListener('error', resolve, { once: true });
        });
      }));
      await Promise.race([imagesReady, new Promise((resolve) => setTimeout(resolve, 15000))]);
    });
    await page.pdf({
      path: output,
      format: 'A4',
      printBackground: true,
      displayHeaderFooter: true,
      headerTemplate: '<div></div>',
      footerTemplate: `<div style="width:100%;font-family:Arial,sans-serif;font-size:8pt;color:#5b7280;padding:0 16mm;display:flex;justify-content:space-between;">
        <span>Universidad del Pacífico · WebAR · PBI-18</span>
        <span>Página <span class="pageNumber"></span> de <span class="totalPages"></span></span>
      </div>`,
      margin: { top: '18mm', bottom: '20mm', left: '16mm', right: '16mm' },
    });
    console.log(output);
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
