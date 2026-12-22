// Legal Desk's script helpers: arguments, records in and out, results, safe paths, dates, and document text.
// Every script runs with the suite folder as its working directory, on the app's own Node, with no network.
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, normalize, relative, resolve, sep } from 'node:path';

/** `--name value` pairs. An empty value (an input left empty) counts as not given. */
export function args(argv = process.argv.slice(2)) {
  const out = {};
  for (let i = 0; i < argv.length; i += 1) {
    const name = argv[i];
    if (!name.startsWith('--')) continue;
    const value = argv[i + 1];
    if (value === undefined || value.startsWith('--')) {
      out[name.slice(2)] = '';
    } else {
      out[name.slice(2)] = value.trim();
      i += 1;
    }
  }
  return out;
}

/** The collections' rows, as the app hands them to an action ({} when it runs alone). */
export function records() {
  const file = process.env.HALFDESK_RECORDS_IN;
  if (!file || !existsSync(file)) return {};
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return {};
  }
}

/** Upserts (merging fields) or deletes a row. Without the app, the change is printed instead. */
export function change(collection, op, id, fields) {
  const line = op === 'delete' ? { collection, op, id } : { collection, op, id, fields };
  const out = process.env.HALFDESK_RECORDS_OUT;
  if (out) appendFileSync(out, `${JSON.stringify(line)}\n`);
  else console.log(`(record) ${JSON.stringify(line)}`);
}

function writeOutput(output) {
  if (output === undefined) return;
  const file = process.env.HALFDESK_OUTPUT;
  if (file) writeFileSync(file, JSON.stringify(output, null, 2));
}

export function done(summary, output) {
  writeOutput(output);
  console.log(`RESULT: ok - ${summary}`);
}

export function fail(reason, output) {
  writeOutput(output);
  console.log(`RESULT: failed - ${reason}`);
  process.exit(1);
}

/** A path inside the suite folder, from a relative one. Throws on anything that leaves it. */
export function inside(path, { under } = {}) {
  if (!path) throw new Error('No path was given.');
  if (isAbsolute(path) || /^[A-Za-z]:/.test(path)) throw new Error(`Give a path inside the suite folder, not ${path}.`);
  const root = resolve('.');
  const full = resolve(root, normalize(path));
  const rel = relative(root, full);
  if (rel.startsWith('..') || isAbsolute(rel)) throw new Error(`${path} is outside the suite folder.`);
  if (under && !(`${rel.split(sep).join('/')}/`.startsWith(`${under.replace(/\/+$/, '')}/`))) throw new Error(`${path} isn't under ${under}/.`);
  return full;
}

export const posix = (path) => relative(resolve('.'), path).split(sep).join('/');

export function writeText(path, text) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text.endsWith('\n') ? text : `${text}\n`, 'utf8');
}

export function writeJson(path, data) {
  writeText(path, JSON.stringify(data, null, 2));
}

/** A short, readable id: lowercase letters, digits and dashes. */
export function slug(text, max = 48) {
  const base = String(text ?? '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, max)
    .replace(/-+$/g, '');
  return base || 'contract';
}

/** A company's name without its legal form: "Fernhill Analytics, Inc." → "Fernhill Analytics". */
export const companyName = (name) => String(name ?? '').replace(/,?\s+(inc|llc|llp|lp|ltd|limited|gmbh|corp|corporation|co|plc|bv|sa|ag|pty)\.?$/i, '').trim();

/** `base`, or `base-2`, `base-3`… whichever isn't taken. */
export function unique(base, taken) {
  if (!taken.has(base)) return base;
  for (let n = 2; ; n += 1) if (!taken.has(`${base}-${n}`)) return `${base}-${n}`;
}

// Dates are ISO text (YYYY-MM-DD), compared in UTC so a day never shifts. Today is the person's own date.
export function today() {
  if (process.env.LEGAL_DESK_TODAY) return process.env.LEGAL_DESK_TODAY.slice(0, 10);
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}
const toDate = (iso) => new Date(`${iso}T00:00:00Z`);
export const isIso = (text) => typeof text === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(text) && !Number.isNaN(toDate(text).getTime());
export function addDays(iso, days) {
  const date = toDate(iso);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
export function addMonths(iso, months) {
  const date = toDate(iso);
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + months);
  const last = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(day, last));
  return date.toISOString().slice(0, 10);
}
export const daysBetween = (from, to) => Math.round((toDate(to) - toDate(from)) / 86_400_000);

/**
 * A deadline's state from its date and today: overdue, due soon (today to 14 days away) or upcoming. A stored done or
 * waived stays; "check date" means the date is missing or isn't one. The same rule as dashboard/deadlines.ts.
 */
export function deadlineStatus(due, now, stored) {
  if (stored === 'done' || stored === 'waived') return stored;
  if (!isIso(due)) return 'check date';
  const left = daysBetween(now, due);
  return left < 0 ? 'overdue' : left <= 14 ? 'due soon' : 'upcoming';
}

/** "12 months", "two (2) years", "1 year" → months; null when it can't tell. */
export function termMonths(text) {
  if (!text) return null;
  const words = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, eighteen: 18, twenty: 20, 'twenty-four': 24, thirty: 30, 'thirty-six': 36 };
  const match = String(text).toLowerCase().match(/(\d+|[a-z-]+)(?:\s*\(\d+\))?\s*(year|month)s?/);
  if (!match) return null;
  const count = /^\d+$/.test(match[1]) ? Number(match[1]) : words[match[1]];
  if (!count) return null;
  return match[2] === 'year' ? count * 12 : count;
}

/** A Markdown file's frontmatter as plain text values, or {} when there's no file or no frontmatter. */
function frontFields(file) {
  if (!existsSync(file)) return {};
  const text = readFileSync(file, 'utf8').replace(/^﻿/, '');
  const front = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!front) return {};
  const out = {};
  for (const line of front[1].split(/\r?\n/)) {
    const match = line.match(/^([A-Za-z][\w]*):\s*(.*)$/);
    if (match) out[match[1]] = match[2].replace(/^["']|["']$/g, '').trim();
  }
  return out;
}

/** The organisation's profile (desk/profile.md frontmatter: legal name, who signs, legal email, currency), or {}. */
export function profile() {
  return frontFields('desk/profile.md');
}

/**
 * The preferences people pick in the setup chat or on Settings (the parameters, in preferences.md): the usual side,
 * the governing law and the playbook's numbers. A desk from before 1.1.0 kept them in desk/profile.md, which still
 * counts while a preference isn't set.
 */
export function preferences() {
  const saved = frontFields('preferences.md');
  const old = profile();
  const pick = (name, oldName, fallback) => saved[name] || old[oldName] || fallback;
  const number = (name, oldName, fallback) => {
    const value = Number(pick(name, oldName, fallback));
    return Number.isFinite(value) && value > 0 ? value : fallback;
  };
  return {
    side: pick('side', 'side', 'customer'),
    governingLaw: pick('governingLaw', 'jurisdictionLabel', '') || old.jurisdiction || '',
    capMonths: number('capMonths', 'cap_months', 12),
    ndaYears: number('ndaYears', 'nda_years', 2),
    netDays: number('netDays', 'net_days', 30),
    noticeDays: number('noticeDays', 'notice_days', 60),
  };
}

/** YAML frontmatter from plain values (strings quoted, numbers and booleans as they are). */
export function frontmatter(fields) {
  const lines = Object.entries(fields)
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .map(([key, value]) => `${key}: ${typeof value === 'number' || typeof value === 'boolean' ? value : JSON.stringify(String(value))}`);
  return `---\n${lines.join('\n')}\n---\n`;
}

/** Straight quotes, single spaces: how text is compared when an edit looks for its place. */
export const plain = (text) =>
  String(text ?? '')
    .replace(/[‘’‚′]/g, "'")
    .replace(/[“”„″]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/ /g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export function listFiles(dir) {
  if (!existsSync(dir)) return [];
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = `${dir}/${entry.name}`;
    if (entry.isDirectory()) out.push(...listFiles(full));
    else out.push(full);
  }
  return out;
}

// ---- Documents --------------------------------------------------------------------------------------------------

let docxLib;
let pdfLib;
export async function docx() {
  docxLib ??= await import('./docx.mjs');
  return docxLib;
}
async function pdf() {
  pdfLib ??= await import('./pdf.mjs');
  return pdfLib;
}

/** A file's kind from its name: docx, pdf, md, txt, or null for anything else. */
export function kindOf(name) {
  const ext = String(name).toLowerCase().match(/\.([a-z0-9]+)$/)?.[1];
  return ext === 'docx' || ext === 'pdf' || ext === 'md' || ext === 'txt' ? ext : null;
}

/** PDF lines into paragraphs: a line that doesn't end a sentence runs on into the next. */
function pdfParagraphs(pageText) {
  const out = [];
  let current = '';
  for (const raw of pageText.split(/\r?\n/)) {
    const line = raw.replace(/\s+/g, ' ').trim();
    if (!line) {
      if (current) out.push(current);
      current = '';
      continue;
    }
    const startsNew = /^(\d+(\.\d+)*\.?|\([a-z0-9]+\)|[A-Z][A-Z &,'-]{3,}$|ARTICLE|SECTION|Schedule|Exhibit)\b/.test(line);
    const heading = /^[A-Z0-9][A-Z0-9 &,'().-]{3,}$/.test(current) && current === current.toUpperCase();
    if (current && (startsNew || heading || /[.:;]$/.test(current))) {
      out.push(current);
      current = line;
    } else {
      current = current ? `${current} ${line}` : line;
    }
  }
  if (current) out.push(current);
  return out;
}

/**
 * A clause whose number is typed ("7. Governing Law. …", not Word's numbering) is a paragraph that starts with its
 * number. docx-core 0.26 makes it a list item and writes the number twice ("- 7. 7. Governing Law"), so it's turned
 * back into a paragraph.
 */
function typedClauses(nodes) {
  for (const node of nodes) {
    const list = node.list_metadata;
    const label = list?.label_string?.trim();
    if (!label || list.is_auto_numbered) continue;
    if (String(node.tagged_text ?? '').replace(/<[^>]+>/g, '').trimStart().startsWith(label)) list.list_level = -1;
  }
  return nodes;
}

/** A paragraph keeps its typed number as typed ("7. Governing Law", not "7\. Governing Law"), so quotes from it match. */
const typedNumbers = (markdown) => markdown.replace(/^(\d+)\\([.)] )/gm, '$1$2');

/**
 * A document's text: `paragraphs` (plain text, in order) and `markdown` for reading. DOCX keeps tables as Markdown
 * tables; a PDF reports its pages and whether it had any text at all (a scan has none).
 */
export async function readDocument(path) {
  const kind = kindOf(path);
  const bytes = readFileSync(path);
  if (kind === 'docx') {
    const { core } = await docx();
    const doc = await core.DocxDocument.load(new Uint8Array(bytes));
    doc.insertParagraphBookmarks('legal-desk');
    const paragraphs = doc.readParagraphs().paragraphs.map((p) => p.text).filter((text) => text.trim());
    let markdown = '';
    try {
      markdown = typedNumbers(core.serializeToMarkdown(typedClauses(doc.buildDocumentView({}).nodes)));
    } catch {
      markdown = '';
    }
    if (!markdown.trim()) markdown = paragraphs.join('\n\n');
    return { kind, paragraphs, markdown, pages: null };
  }
  if (kind === 'pdf') {
    const { extractText, getDocumentProxy } = await pdf();
    const proxy = await getDocumentProxy(new Uint8Array(bytes), { isEvalSupported: false, disableFontFace: true, useSystemFonts: false, verbosity: 0 });
    const { totalPages, text } = await extractText(proxy, { mergePages: false });
    const pages = Array.isArray(text) ? text : [text];
    const paragraphs = pages.flatMap(pdfParagraphs);
    const markdown = pages
      .map((page, index) => `${pdfParagraphs(page).join('\n\n')}${pages.length > 1 ? `\n\n*Page ${index + 1} of ${totalPages}*` : ''}`)
      .join('\n\n');
    return { kind, paragraphs, markdown, pages: totalPages };
  }
  if (kind === 'md' || kind === 'txt') {
    const text = bytes.toString('utf8').replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '');
    const paragraphs = text.split(/\r?\n\s*\r?\n/).map((p) => p.replace(/\s+/g, ' ').trim()).filter(Boolean);
    return { kind, paragraphs, markdown: text, pages: null };
  }
  throw new Error(`${path} isn't a DOCX, PDF, Markdown or text file.`);
}

// ---- Markdown to Word -------------------------------------------------------------------------------------------

/** **bold** and *italic* spans as runs. */
function runs(text) {
  const out = [];
  const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    if (match.index > last) out.push({ kind: 'text', text: text.slice(last, match.index) });
    const token = match[0];
    out.push(token.startsWith('**') ? { kind: 'text', text: token.slice(2, -2), bold: true } : { kind: 'text', text: token.slice(1, -1), italic: true });
    last = match.index + token.length;
  }
  if (last < text.length) out.push({ kind: 'text', text: text.slice(last) });
  return out.length > 0 ? out : [{ kind: 'text', text: '' }];
}

/** A plain contract layout from Markdown: headings, numbered clauses, lists and paragraphs. */
export async function markdownToDocx(markdown, { title } = {}) {
  const { core } = await docx();
  const blocks = [];
  const body = markdown.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '');
  for (const chunk of body.split(/\r?\n\s*\r?\n/)) {
    const text = chunk.trim();
    if (!text || text === '---') continue;
    const heading = text.match(/^(#{1,3})\s+(.*)$/);
    if (heading) {
      const level = heading[1].length;
      blocks.push({
        kind: 'paragraph',
        alignment: level === 1 ? 'center' : 'left',
        keepNext: true,
        spacing: { beforeTwips: level === 1 ? 0 : 240, afterTwips: 120 },
        runs: [{ kind: 'text', text: heading[2].replace(/\*\*/g, ''), bold: true, sizePt: level === 1 ? 16 : level === 2 ? 12 : 11, caps: level === 1 }],
      });
      continue;
    }
    for (const line of text.split(/\r?\n/)) {
      const item = line.match(/^\s*[-*]\s+(.*)$/);
      const content = (item ? item[1] : line).trim();
      if (!content) continue;
      blocks.push({
        kind: 'paragraph',
        alignment: 'justify',
        spacing: { afterTwips: 120, lineTwips: 276, lineRule: 'auto' },
        ...(item ? { indent: { leftTwips: 720, hangingTwips: 360 } } : {}),
        runs: item ? [{ kind: 'text', text: '•\t' }, ...runs(content)] : runs(content.replace(/\s+/g, ' ')),
      });
    }
  }
  return core.generateDocx({
    meta: title ? { title, author: 'Legal Desk' } : { author: 'Legal Desk' },
    defaults: { run: { font: 'Calibri', sizePt: 11 } },
    sections: [{ blocks: blocks.length > 0 ? blocks : [{ kind: 'paragraph', runs: [{ kind: 'text', text: '' }] }] }],
  });
}
