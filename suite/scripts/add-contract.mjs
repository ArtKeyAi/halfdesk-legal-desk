// Add contract: `node scripts/add-contract.mjs --file inbox/<name> [--contract <id>]`.
// Files a DOCX, PDF, Markdown or text file from inbox/ into contracts/<id>/ (the original as source.<ext> and in
// versions/), writes its text (text.md) and the quick read of its terms (terms.md), and upserts the contract's row.
// A file the dashboard dropped arrives as inbox/<name>.b64 (base64 text) and is decoded first. The bundled sample
// (samples/sample-nda.docx.b64, for "Try a sample NDA") is filed from samples/ and stays there.
// With --contract, the file becomes that contract's next version. No network, no agent.
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { args, change, companyName, done, fail, frontmatter, inside, kindOf, listFiles, profile, readDocument, records, slug, today, unique, writeText } from '../lib/desk.mjs';
import { quickTerms } from '../lib/terms.mjs';

const MAX_BYTES = 25_000_000;
const { file, contract, id: wantedId } = args();
if (!file) fail('Give the file to add, such as --file inbox/acme-nda.docx.');

const sample = /^samples\/[^/]+$/.test(String(file).replace(/\\/g, '/'));
let source;
try {
  source = inside(file, { under: sample ? 'samples' : 'inbox' });
} catch (error) {
  fail(`${error.message} Put the file in the inbox folder first.`);
}
if (!existsSync(source)) fail(`There's no ${file}. Put the file in the inbox folder, then add it.`);

// A dropped file: base64 text, decoded beside itself.
let name = basename(source);
let bytes;
if (name.toLowerCase().endsWith('.b64')) {
  name = name.slice(0, -4);
  try {
    bytes = Buffer.from(readFileSync(source, 'utf8').replace(/^data:[^,]*,/, '').trim(), 'base64');
  } catch {
    fail(`${file} isn't a readable upload. Drop the file again.`);
  }
} else {
  bytes = readFileSync(source);
}
const kind = kindOf(name);
if (!kind) fail(`${name} isn't a DOCX, PDF, Markdown or text file. Save it as one of those, then add it.`);
if (bytes.length === 0) fail(`${name} is empty.`);
if (bytes.length > MAX_BYTES) fail(`${name} is over 25 MB. Split it or remove its images, then add it.`);
if (kind === 'docx' && bytes.subarray(0, 2).toString('latin1') !== 'PK') fail(`${name} isn't a Word .docx file (an old .doc, perhaps). Save it as .docx in Word, then add it.`);
if (kind === 'pdf' && !bytes.subarray(0, 1024).toString('latin1').includes('%PDF')) fail(`${name} isn't a PDF.`);

const rows = records();
const contracts = rows.contracts ?? [];
const me = profile();

// The folder: a new id, or the existing contract's.
let id;
let existing = null;
if (contract) {
  existing = contracts.find((row) => row.id === contract) ?? null;
  if (!existing && !existsSync(`contracts/${contract}`)) fail(`There's no contract "${contract}". Leave "New version of" empty to add it as a new contract.`);
  id = contract;
}

// Read it first: a file we can't read isn't filed.
const tmp = `inbox/.reading-${process.pid}.${kind}`;
writeFileSync(tmp, bytes);
let doc;
try {
  doc = await readDocument(tmp);
} catch (error) {
  rmSync(tmp, { force: true });
  fail(`Couldn't read ${name}: ${error.message.split('\n')[0]}`);
}
rmSync(tmp, { force: true });
const words = doc.paragraphs.join(' ').split(/\s+/).filter(Boolean).length;
const scanned = kind === 'pdf' && words < 20;

const found = scanned ? {} : quickTerms(doc.paragraphs, { ours: me.company ?? '', fileName: name });
if (!id) {
  const taken = new Set([...contracts.map((row) => row.id), ...listFiles('contracts').map((path) => path.split('/')[1])]);
  // "Fernhill Analytics, Inc." and an MSA → fernhill-analytics-msa; no counterparty → the file's name.
  const company = found.counterparty ? companyName(found.counterparty) : null;
  const base = slug(company ? `${company} ${found.kind && found.kind !== 'other' ? found.kind : ''}` : name.replace(/\.[^.]+$/, ''));
  id = wantedId && /^[a-z0-9][a-z0-9-]{0,63}$/.test(wantedId) && !taken.has(wantedId) ? wantedId : unique(base, taken);
}

const dir = `contracts/${id}`;
mkdirSync(`${dir}/versions`, { recursive: true });
const versionCount = listFiles(`${dir}/versions`).filter((path) => /\/v\d+[^/]*$/.test(path)).length;
const version = versionCount + 1;
const versionFile = `${dir}/versions/v${version}-${slug(name.replace(/\.[^.]+$/, ''), 40)}.${kind}`;
writeFileSync(versionFile, bytes);
// source.<ext> is always the newest version; an older one of another type goes.
for (const ext of ['docx', 'pdf', 'md', 'txt']) if (ext !== kind) rmSync(`${dir}/source.${ext}`, { force: true });
copyFileSync(versionFile, `${dir}/source.${kind}`);

const title = existing?.title ?? found.title ?? name.replace(/\.[^.]+$/, '');
writeText(
  `${dir}/text.md`,
  `${frontmatter({ title, file: name, version, words, pages: doc.pages ?? undefined, read: today() })}\n${
    scanned
      ? '*This PDF has no text layer (it looks scanned), so Legal Desk can\'t read it. Run it through OCR, then add the result as a new version.*'
      : doc.markdown.trim()
  }\n`,
);

// The quick read goes in terms.md only while the agent hasn't written it.
const termsFile = `${dir}/terms.md`;
const agentTerms = existsSync(termsFile) && !readFileSync(termsFile, 'utf8').includes('quick: true');
if (!agentTerms) {
  const lines = [
    ['Type', found.kind],
    ['Parties', found.parties],
    ['Counterparty', found.counterparty],
    ['Effective', found.effective],
    ['Term', found.term],
    ['Ends', found.end],
    ['Auto-renews', found.autoRenew === undefined ? undefined : found.autoRenew ? `yes${found.renewalTerm ? `, for ${found.renewalTerm}` : ''}` : 'no'],
    ['Notice', found.noticeDays ? `${found.noticeDays} days` : undefined],
    ['Notice by', found.noticeBy],
    ['Governing law', found.governingLaw],
    ['Largest amount', found.value ? `${found.currency} ${found.value.toLocaleString('en-US')}` : undefined],
  ].filter(([, value]) => value !== undefined);
  writeText(
    termsFile,
    `${frontmatter({ title, counterparty: found.counterparty, kind: found.kind, effective: found.effective, end: found.end, governingLaw: found.governingLaw, quick: true })}\n${
      scanned
        ? 'Nothing could be read: the PDF has no text layer.'
        : lines.length > 0
          ? `What the text says plainly, found without an agent. **Read key terms** checks these and adds the key clauses and obligations.\n\n${lines.map(([label, value]) => `- **${label}:** ${value}`).join('\n')}`
          : 'Nothing was found without an agent. **Read key terms** reads the whole contract.'
    }\n`,
  );
}

// The row: new values only where the row has none (the agent's and the user's edits win).
const fields = { id, title, source: kind === 'pdf' ? 'pdf' : 'docx', file: `${dir}/source.${kind}`, versions: version };
const keep = existing ?? {};
for (const [key, value] of Object.entries(found)) if (keep[key] === undefined || keep[key] === null || keep[key] === '') fields[key] = value;
if (!existing) fields.status = 'new';
else if (['reviewed', 'in review', 'signed', 'active'].includes(existing.status)) fields.status = 'negotiating';
change('contracts', 'upsert', id, fields);

if (!sample) rmSync(source, { force: true });
const what = scanned
  ? `${name} has no text layer (scanned), so only the file was kept`
  : [found.kind, found.counterparty, found.end ? `ends ${found.end}` : null, found.autoRenew ? 'auto-renews' : null].filter(Boolean).join(', ') || 'no terms found without an agent';
done(
  existing ? `Added ${name} as version ${version} of ${title}: ${what}.` : `Added ${title} as ${id}: ${what}.`,
  { id, title, version, kind, words, scanned, found, next: existing ? 'review-changes' : 'extract-terms' },
);
