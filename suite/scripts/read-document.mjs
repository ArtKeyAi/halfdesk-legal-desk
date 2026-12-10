// Read document: `node scripts/read-document.mjs --file inbox/<name>`. Writes a Word or PDF file from the inbox as
// Markdown beside it (inbox/<name>.md), so an agent can read it: an imported playbook, for example. It files nothing
// and keeps the original. No network, no agent.
import { existsSync, statSync } from 'node:fs';
import { basename } from 'node:path';
import { args, done, fail, frontmatter, inside, kindOf, posix, readDocument, today, writeText } from '../lib/desk.mjs';

const { file } = args();
if (!file) fail('Give the file to read, such as --file inbox/playbook.docx.');
let path;
try {
  path = inside(file, { under: 'inbox' });
} catch (error) {
  fail(`${error.message} Import the file first.`);
}
if (!existsSync(path) || !statSync(path).isFile()) fail(`There's no ${file}. Import the file first.`);
const name = basename(path);
const kind = kindOf(name);
if (kind !== 'docx' && kind !== 'pdf') fail(`${name} isn't a Word (.docx) or PDF file. A Markdown or text file can be read as it is.`);
if (statSync(path).size > 25_000_000) fail(`${name} is over 25 MB.`);

let doc;
try {
  doc = await readDocument(path);
} catch (error) {
  fail(`Couldn't read ${name}: ${String(error.message).split('\n')[0]}`);
}
const words = doc.paragraphs.join(' ').split(/\s+/).filter(Boolean).length;
if (kind === 'pdf' && words < 20) fail(`${name} has no text layer (it looks scanned), so it can't be read. Run it through OCR first.`);

const out = `${posix(path)}.md`;
writeText(out, `${frontmatter({ title: name.replace(/\.[^.]+$/, ''), file: name, words, read: today() })}\n${doc.markdown.trim()}\n`);
done(`Read ${name}: ${words.toLocaleString('en-US')} words, in ${out}.`, { file: out, words });
