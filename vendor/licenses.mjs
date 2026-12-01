// Collects the licence texts of everything Legal Desk copies or bundles: third_party/<name>/ (kept at the project's
// top, as SUITE-RULES asks) and suite/THIRD_PARTY_LICENSES.md (one file that ships inside the suite with the bundles).
// Run from the project folder after `npm install --ignore-scripts` in vendor/: node vendor/licenses.mjs
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const modules = 'vendor/node_modules';
const sources = '../_sources/legal-desk';
const entries = [
  // [name, what, licence, [files]]
  ['knowledge-work-plugins', "Anthropic's legal plugin skills (suite/skills/, adapted)", 'Apache-2.0', [`${sources}/knowledge-work-plugins/LICENSE`]],
  ['docx-core', '@usejunior/docx-core 0.26.1 (in scripts/lib/docx.mjs)', 'Apache-2.0', [`${modules}/@usejunior/docx-core/LICENSE`, `${modules}/@usejunior/docx-core/NOTICE`]],
  ['docx-compare', '@usejunior/docx-compare 0.26.1 (in scripts/lib/docx.mjs)', 'Apache-2.0', [`${modules}/@usejunior/docx-core/LICENSE`, `${modules}/@usejunior/docx-compare/NOTICE`]],
  ['xmldom', '@xmldom/xmldom 0.9.12 (in scripts/lib/docx.mjs)', 'MIT', [`${modules}/@xmldom/xmldom/LICENSE`]],
  ['jszip', 'jszip 3.10.2, used under MIT (in scripts/lib/docx.mjs)', 'MIT (dual MIT or GPL-3.0; MIT elected)', [`${modules}/jszip/LICENSE.markdown`]],
  ['pako', 'pako 1.0.11 (in scripts/lib/docx.mjs)', 'MIT and Zlib', [`${modules}/pako/LICENSE`]],
  ['lie', 'lie 3.3.0 (in scripts/lib/docx.mjs)', 'MIT', [`${modules}/lie/license.md`]],
  ['immediate', 'immediate 3.0.6 (in scripts/lib/docx.mjs)', 'MIT', [`${modules}/immediate/LICENSE.txt`]],
  ['readable-stream', 'readable-stream 2.3.8 (in scripts/lib/docx.mjs)', 'MIT', [`${modules}/readable-stream/LICENSE`]],
  ['setimmediate', 'setimmediate 1.0.5 (in scripts/lib/docx.mjs)', 'MIT', [`${modules}/setimmediate/LICENSE.txt`]],
  ['core-util-is', 'core-util-is 1.0.3 (in scripts/lib/docx.mjs)', 'MIT', [`${modules}/core-util-is/LICENSE`]],
  ['inherits', 'inherits 2.0.4 (in scripts/lib/docx.mjs)', 'ISC', [`${modules}/inherits/LICENSE`]],
  ['process-nextick-args', 'process-nextick-args 2.0.1 (in scripts/lib/docx.mjs)', 'MIT', [`${modules}/process-nextick-args/license.md`]],
  ['safe-buffer', 'safe-buffer 5.1.2 (in scripts/lib/docx.mjs)', 'MIT', [`${modules}/safe-buffer/LICENSE`]],
  ['string_decoder', 'string_decoder 1.1.1 (in scripts/lib/docx.mjs)', 'MIT', [`${modules}/string_decoder/LICENSE`]],
  ['util-deprecate', 'util-deprecate 1.0.2 (in scripts/lib/docx.mjs)', 'MIT', [`${modules}/util-deprecate/LICENSE`]],
  ['unpdf', 'unpdf 2.2.3 (in scripts/lib/pdf.mjs)', 'MIT', [`${modules}/unpdf/LICENSE`]],
  ['pdfjs', "Mozilla's pdf.js inside unpdf, with its JBIG2 and OpenJPEG decoders (in scripts/lib/pdf.mjs)", 'Apache-2.0; BSD-3-Clause (PDFium JBIG2); BSD-2-Clause (OpenJPEG)', ['LICENSE_PDFJS', 'LICENSE_PDFJS_JBIG2', 'LICENSE_PDFJS_OPENJPEG', 'LICENSE_JBIG2', 'LICENSE_OPENJPEG'].map((name) => `${modules}/unpdf/dist/licenses/${name}`)],
  ['nodemailer', 'nodemailer 10.6.2 (in scripts/lib/mail.mjs)', 'MIT-0', [`${modules}/nodemailer/LICENSE`]],
  ['balanced-employee-ip-agreement', "GitHub's Balanced Employee IP Agreement (templates/employee-ip-agreement.md)", 'CC0-1.0', [`${sources}/balanced-employee-ip-agreement/LICENSE.md`]],
  ['bonterms', 'Bonterms Mutual NDA cover page, via open-agreements (templates/bonterms-mutual-nda.md)', 'CC0-1.0', [`${sources}/balanced-employee-ip-agreement/LICENSE.md`]],
];

const ISARRAY = `MIT License

Copyright (c) 2013 Julian Gruber <julian@juliangruber.com>

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
documentation files (the "Software"), to deal in the Software without restriction, including without limitation the
rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit
persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the
Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE
WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
`;

const parts = [
  '# Third-party licences\n\nLegal Desk (Apache-2.0) bundles or adapts the following. Each section is the licence text as its project ships it. Details of what was copied and changed: THIRD_PARTY.md in the project.\n',
];
for (const [name, what, licence, files] of entries) {
  const dir = `third_party/${name}`;
  mkdirSync(dir, { recursive: true });
  const texts = [];
  for (const file of files) {
    if (!existsSync(file)) throw new Error(`Missing ${file}`);
    const base = file.split('/').pop();
    copyFileSync(file, join(dir, base));
    texts.push(`### ${base}\n\n\`\`\`text\n${readFileSync(file, 'utf8').trim()}\n\`\`\``);
  }
  parts.push(`## ${name}\n\n${what}. Licence: ${licence}.\n\n${texts.join('\n\n')}\n`);
}
mkdirSync('third_party/isarray', { recursive: true });
writeFileSync('third_party/isarray/LICENSE', ISARRAY);
parts.push(`## isarray\n\nisarray 1.0.0 (in scripts/lib/docx.mjs). Licence: MIT (the package has no licence file; this text is from its README and package.json).\n\n\`\`\`text\n${ISARRAY.trim()}\n\`\`\`\n`);
writeFileSync('suite/THIRD_PARTY_LICENSES.md', parts.join('\n'));
console.log(`${entries.length + 1} licences collected`);
