// Writes a plain contract PDF from Markdown-ish text (headings and paragraphs), for the demo data and tests.
// Usage as a module: await contractPdf(markdown) → Uint8Array. CLI: node pdf.mjs <in.md> <out.pdf>
import { readFileSync, writeFileSync } from 'node:fs';
import { PDFDocument, StandardFonts } from 'pdf-lib';

export async function contractPdf(markdown) {
  const pdf = await PDFDocument.create();
  const regular = await pdf.embedFont(StandardFonts.TimesRoman);
  const bold = await pdf.embedFont(StandardFonts.TimesRomanBold);
  const width = 612;
  const height = 792;
  const margin = 72;
  let page = pdf.addPage([width, height]);
  let y = height - margin;
  const ascii = (text) => text.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/[^\x20-\x7E]/g, '');
  const write = (text, font, size, gapAfter) => {
    const words = ascii(text).split(/\s+/).filter(Boolean);
    let line = '';
    const lines = [];
    for (const word of words) {
      const next = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(next, size) > width - margin * 2) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    if (line) lines.push(line);
    for (const item of lines) {
      if (y < margin + size) {
        page = pdf.addPage([width, height]);
        y = height - margin;
      }
      page.drawText(item, { x: margin, y, size, font });
      y -= size * 1.35;
    }
    y -= gapAfter;
  };
  const body = markdown.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '');
  for (const chunk of body.split(/\r?\n\s*\r?\n/)) {
    const text = chunk.trim();
    if (!text || text.startsWith('>')) continue;
    const heading = text.match(/^(#{1,3})\s+(.*)$/);
    if (heading) write(heading[2].replace(/\*\*/g, ''), bold, heading[1].length === 1 ? 14 : 11, 6);
    else write(text.replace(/\*\*/g, '').replace(/^[-*]\s+/gm, '- '), regular, 10.5, 8);
  }
  return pdf.save();
}

if (process.argv[1] && process.argv[1].endsWith('pdf.mjs') && process.argv[2]) {
  writeFileSync(process.argv[3], await contractPdf(readFileSync(process.argv[2], 'utf8')));
}
