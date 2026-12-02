// Compare versions: `node scripts/compare-versions.mjs --contract <id> [--older <file>] [--newer <file>]`.
// Compares two versions of a contract (by default the newest and the one before) into
// contracts/<id>/compare-v<a>-v<b>.docx, a Word file with tracked changes, and compare-v<a>-v<b>.json, the paragraph
// changes the Redlines page lists. A PDF version is compared through a plain DOCX rebuilt from its text.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { args, change, docx, done, fail, frontmatter, inside, kindOf, listFiles, markdownToDocx, plain, profile, readDocument, records, today, writeJson, writeText } from '../lib/desk.mjs';

const input = args();
const contract = input.contract;
if (!contract) fail('Give the contract, such as --contract acme-msa.');
const dir = `contracts/${contract}`;
if (!existsSync(dir)) fail(`There's no contract "${contract}".`);
const row = (records().contracts ?? []).find((item) => item.id === contract) ?? { id: contract };

const versionOf = (path) => Number(basename(path).match(/^v(\d+)/)?.[1] ?? 0);
const versions = listFiles(`${dir}/versions`)
  .filter((path) => kindOf(path) && versionOf(path) > 0)
  .sort((a, b) => versionOf(a) - versionOf(b));

function pick(given, fallback) {
  if (!given) return fallback;
  const candidates = [given, `${dir}/${given}`, `${dir}/versions/${given}`];
  for (const candidate of candidates) {
    try {
      const full = inside(candidate, { under: dir });
      if (existsSync(full)) return candidate.replace(/\\/g, '/');
    } catch {
      // try the next form
    }
  }
  const byNumber = given.match(/^v?(\d+)$/i);
  if (byNumber) return versions.find((path) => versionOf(path) === Number(byNumber[1])) ?? null;
  return null;
}
const newer = pick(input.newer, versions.at(-1));
const older = pick(input.older, versions.length >= 2 ? versions.at(-2) : null);
if (!newer || !older) fail(`${row.title ?? contract} has ${versions.length === 1 ? 'one version' : 'no versions'}. Add the other side's new file as a new version first.`);
if (newer === older) fail('Pick two different versions.');

async function asDocx(path) {
  if (kindOf(path) === 'docx') return new Uint8Array(readFileSync(path));
  const { markdown } = await readDocument(path);
  return new Uint8Array(await markdownToDocx(markdown, { title: row.title }));
}

const { compareDocuments } = await docx();
const me = profile();
const result = await compareDocuments(await asDocx(older), await asDocx(newer), { author: me.company ? `${me.company} (Legal Desk)` : 'Legal Desk', date: null });

const label = (path) => `v${versionOf(path) || basename(path).replace(/\.[^.]+$/, '')}`;
const name = `compare-${label(older)}-${label(newer)}`;
writeFileSync(`${dir}/${name}.docx`, result.document);

// The paragraph changes, aligned with a longest-common-subsequence over the paragraphs.
const a = (await readDocument(older)).paragraphs.map(plain);
const b = (await readDocument(newer)).paragraphs.map(plain);
const table = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
for (let i = a.length - 1; i >= 0; i -= 1) for (let j = b.length - 1; j >= 0; j -= 1) table[i][j] = a[i] === b[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
const ops = [];
let i = 0;
let j = 0;
while (i < a.length || j < b.length) {
  if (i < a.length && j < b.length && a[i] === b[j]) {
    i += 1;
    j += 1;
  } else if (j < b.length && (i === a.length || table[i][j + 1] >= table[i + 1][j])) {
    ops.push({ op: 'add', text: b[j] });
    j += 1;
  } else {
    ops.push({ op: 'del', text: a[i] });
    i += 1;
  }
}
// A deletion next to an addition is one changed paragraph.
const changes = [];
for (let k = 0; k < ops.length; k += 1) {
  const op = ops[k];
  const next = ops[k + 1];
  if (op.op === 'del' && next?.op === 'add') {
    changes.push({ kind: 'changed', before: op.text, after: next.text });
    k += 1;
  } else if (op.op === 'add' && next?.op === 'del') {
    changes.push({ kind: 'changed', before: next.text, after: op.text });
    k += 1;
  } else {
    changes.push(op.op === 'add' ? { kind: 'added', before: '', after: op.text } : { kind: 'removed', before: op.text, after: '' });
  }
}

const file = `${dir}/${name}.docx`;
writeJson(`${dir}/${name}.json`, { contract, title: row.title ?? contract, counterparty: row.counterparty ?? null, file, older, newer, date: today(), stats: result.stats ?? null, changes });
writeText(
  `${dir}/${name}.md`,
  `${frontmatter({ title: `${label(older)} to ${label(newer)}: ${row.title ?? contract}`, contract, counterparty: row.counterparty, kind: 'comparison', changed: changes.filter((c) => c.kind === 'changed').length, added: changes.filter((c) => c.kind === 'added').length, removed: changes.filter((c) => c.kind === 'removed').length, file, date: today() })}\n${
    changes.length === 0 ? 'No changes.' : changes.map((c) => `- **${c.kind === 'changed' ? 'Changed' : c.kind === 'added' ? 'Added' : 'Removed'}:** ${(c.after || c.before).slice(0, 160)}${(c.after || c.before).length > 160 ? '…' : ''}`).join('\n')
  }\n`,
);
if (changes.length > 0 && ['signed', 'active', 'reviewed'].includes(row.status)) change('contracts', 'upsert', contract, { status: 'negotiating' });
done(
  changes.length === 0
    ? `No changes between ${label(older)} and ${label(newer)} of ${row.title ?? contract}.`
    : `${label(older)} to ${label(newer)} of ${row.title ?? contract}: ${changes.length} paragraph${changes.length === 1 ? '' : 's'} changed (${changes.filter((c) => c.kind === 'added').length} added, ${changes.filter((c) => c.kind === 'removed').length} removed).`,
  { contract, file, older, newer, changes: changes.length },
);
