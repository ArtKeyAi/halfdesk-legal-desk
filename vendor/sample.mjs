// Writes suite/samples/sample-nda.docx.b64: the setup's "Triage a sample NDA", a made-up NDA with a few things
// a playbook would flag. Stored as base64 text because a dashboard can only copy text files.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('../suite/', import.meta.url)));
const { markdownToDocx } = await import(new URL('../suite/lib/desk.mjs', import.meta.url).href);
const text = `# MUTUAL NONDISCLOSURE AGREEMENT

This Mutual Nondisclosure Agreement is entered into as of the date of the last signature below by and between Acme Robotics, Inc., a Delaware corporation ("Acme"), and the counterparty named in the signature block (each a "Party").

1. Purpose. The Parties wish to explore a possible supply relationship (the "Purpose").

2. Confidential Information. "Confidential Information" means any information disclosed by a Party, in any form, that is marked confidential or that a reasonable person would understand to be confidential. It does not include information that is or becomes public through no fault of the recipient, or that the recipient already knew.

3. Obligations. The recipient will use Confidential Information only for the Purpose and will protect it with at least reasonable care.

4. Residuals. Either Party may use any information retained in the unaided memory of its personnel for any purpose, including the development of competing products.

5. Term. This Agreement continues for three (3) years, and the obligations survive for five (5) years after it ends.

6. Non-Solicitation. For eighteen (18) months, neither Party will solicit or hire any employee of the other Party.

7. Governing Law. This Agreement is governed by the laws of the State of Delaware.

Acme Robotics, Inc.: ____________________

Counterparty: ____________________`;
writeFileSync('samples/sample-nda.docx.b64', Buffer.from(await markdownToDocx(text, { title: 'Mutual Nondisclosure Agreement' })).toString('base64') + '\n');
writeFileSync('samples/README.md', '# Samples\n\n`sample-nda.docx.b64` is a made-up mutual NDA from "Acme Robotics, Inc." (base64 of a .docx). The setup\'s first result and the Desk\'s "Try a sample NDA" (the `try-sample` workflow) file it and triage it, so you can see a verdict and a redline before using your own contracts.\n');
console.log('sample written');
