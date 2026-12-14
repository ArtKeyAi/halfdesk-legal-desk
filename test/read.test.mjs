// Reading a DOCX the way "Add contract" does (suite/lib/desk.mjs readDocument), and the quick read's governing law,
// on the sample NDA and on a made-up supply agreement. Run with `npm test`. Synthetic data only.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { markdownToDocx, readDocument } from '../suite/lib/desk.mjs';
import { governingLaw, quickTerms } from '../suite/lib/terms.mjs';

const scratch = mkdtempSync(join(tmpdir(), 'legal-desk-read-'));

async function read(name, bytes) {
  const path = join(scratch, name);
  writeFileSync(path, bytes);
  return readDocument(path);
}

/** A typed label written twice in the Markdown, such as "7. 7." or "(a) (a)". */
const doubled = /^(?:\s*- )?(\S+(?: \d[\d.]*)?) \1 /m;

test('the sample NDA: governing law is Delaware alone, and each clause number shows once', async () => {
  const sample = Buffer.from(readFileSync(new URL('../suite/samples/sample-nda.docx.b64', import.meta.url), 'utf8'), 'base64');
  const doc = await read('sample-nda.docx', sample);
  assert.equal(quickTerms(doc.paragraphs, { ours: 'Northwind Test Co' }).governingLaw, 'Delaware');
  assert.doesNotMatch(doc.markdown, doubled);
  assert.match(doc.markdown, /^7\. Governing Law\. This Agreement is governed by the laws of the State of Delaware\.$/m);
  assert.match(doc.markdown, /^1\. Purpose\./m);
});

test('typed labels of other shapes show once, and a governing law with no full stop ends at its paragraph', async () => {
  const text = [
    '# SUPPLY AGREEMENT',
    'Section 2.1 Payment. Invoices are due in thirty days.',
    '(a) The Supplier delivers each order within ten days.',
    '3) Notices. Notices go by email.',
    '12.4 Governing Law. This Agreement shall be governed by and construed in accordance with the laws of England and Wales',
    'NORTHWIND TEST CO LIMITED',
  ].join('\n\n');
  const doc = await read('supply.docx', await markdownToDocx(text));
  assert.doesNotMatch(doc.markdown, doubled);
  for (const line of ['Section 2.1 Payment.', '(a) The Supplier', '3) Notices.', '12.4 Governing Law.']) assert.ok(doc.markdown.includes(`\n${line}`), line);
  assert.equal(governingLaw(doc.paragraphs), 'England and Wales');
});

test('governing law: the place alone, whatever follows it', () => {
  assert.equal(governingLaw(['This Agreement is governed by the laws of the State of New York, without regard to its conflict of laws rules.']), 'New York');
  assert.equal(governingLaw(['This Agreement is governed by the laws of the District of Columbia.']), 'District of Columbia');
  assert.equal(governingLaw(['It is governed by the laws of the Province of Ontario and the federal laws of Canada applicable there.']), 'Ontario');
  assert.equal(governingLaw(['Payment is due in 30 days. This Agreement is governed by the laws of the State of Delaware. Acme Robotics, Inc. signs below.']), 'Delaware');
  assert.equal(governingLaw(['This Agreement has no choice of law.']), undefined);
});
