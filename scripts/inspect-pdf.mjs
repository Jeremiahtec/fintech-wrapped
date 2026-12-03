// inspect-pdf.mjs
// Run: npm init -y && npm i pdfjs-dist && node inspect-pdf.mjs ./statement.pdf [optionalPassword]
import fs from 'fs';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';

const [, , filePath, password] = process.argv;
const data = new Uint8Array(fs.readFileSync(filePath));

const doc = await pdfjsLib.getDocument({ data, password }).promise;
console.log(`Pages: ${doc.numPages}`);

const scrub = (s) => s.replace(/\d{6,}/g, '[NUM]');

for (let p = 1; p <= Math.min(2, doc.numPages); p++) {
  const page = await doc.getPage(p);
  const content = await page.getTextContent();
  const rows = new Map();

  for (const item of content.items) {
    if (!item.str.trim()) continue;
    const x = Math.round(item.transform[4]);
    const y = Math.round(item.transform[5] / 3) * 3; // 3pt vertical tolerance
    if (!rows.has(y)) rows.set(y, []);
    rows.get(y).push({ x, text: scrub(item.str.trim()) });
  }

  console.log(`\n--- PAGE ${p} ---`);
  [...rows.entries()]
    .sort((a, b) => b[0] - a[0]) // top-to-bottom
    .slice(0, 45)
    .forEach(([y, cells]) => {
      const line = cells
        .sort((a, b) => a.x - b.x)
        .map((c) => `[x:${c.x}] ${c.text}`)
        .join('  |  ');
      console.log(`y:${y} :: ${line}`);
    });
}
