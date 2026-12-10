// Generate draft:
//   `node scripts/generate-draft.mjs --template <id> --answers inbox/<answers>.json` fills templates/<id>.md with the
//   intake answers and files the first draft as a new contract: contracts/<id>/draft.md, source.docx, text.md,
//   terms.md, and its row (status draft).
//   `node scripts/generate-draft.mjs --contract <id> [--file draft.md]` renders that Markdown file of the contract to
//   Word again (draft.md becomes source.docx; any other name keeps its own, such as notice-non-renewal.docx).
// Templates use {{field}}, {{#if field}}…{{/if}}, {{#if field=value}}…{{/if}} and {{#unless field}}…{{/unless}}.
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { args, change, companyName, done, fail, frontmatter, inside, listFiles, markdownToDocx, preferences, profile, readDocument, records, slug, today, unique, writeText } from '../lib/desk.mjs';

const input = args();
const rows = records();
const me = profile();
const notice = 'Draft prepared with Legal Desk from a template. Information, not legal advice: have a qualified lawyer check it before anyone signs.';

function parseTemplate(id) {
  const file = `templates/${id}.md`;
  if (!/^[a-z0-9-]+$/.test(id) || !existsSync(file)) fail(`There's no template "${id}". The templates are in templates/.`);
  const text = readFileSync(file, 'utf8');
  const front = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  const meta = {};
  for (const line of (front?.[1] ?? '').split(/\r?\n/)) {
    const m = line.match(/^([A-Za-z]\w*):\s*(.*)$/);
    if (m) meta[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
  return { meta, body: front ? text.slice(front[0].length) : text };
}

const truthy = (value) => value !== undefined && value !== null && value !== '' && value !== false && value !== 'no' && value !== 'false';

/** Fills the template: conditions first (innermost out), then fields. A missing field shows as [Field name]. */
function fill(body, answers) {
  let text = body;
  const block = /\{\{#(if|unless) ([a-zA-Z_][\w]*)(?:=([^}]+))?\}\}((?:(?!\{\{#(?:if|unless) )[\s\S])*?)\{\{\/\1\}\}/;
  for (let guard = 0; guard < 500 && block.test(text); guard += 1) {
    text = text.replace(block, (_, kind, field, value, inner) => {
      const actual = answers[field];
      const met = value === undefined ? truthy(actual) : String(actual ?? '').toLowerCase() === value.trim().toLowerCase();
      return (kind === 'if' ? met : !met) ? inner : '';
    });
  }
  return text
    .replace(/\{\{([a-zA-Z_][\w]*)\}\}/g, (_, field) => (truthy(answers[field]) ? String(answers[field]) : `[${field.replace(/_/g, ' ')}]`))
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

const longDate = (iso) => {
  const m = String(iso ?? '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return iso;
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
};

// ---- Re-render an existing contract's Markdown --------------------------------------------------------------
if (input.contract) {
  const dir = `contracts/${input.contract}`;
  if (!existsSync(dir)) fail(`There's no contract "${input.contract}".`);
  const name = input.file ? input.file.replace(/^.*[\\/]/, '') : 'draft.md';
  if (!/^[\w.-]+\.md$/.test(name)) fail('Give a Markdown file in the contract folder, such as draft.md or notice-non-renewal.md.');
  const path = `${dir}/${name}`;
  if (!existsSync(path)) fail(`There's no ${path}. Write it first.`);
  const row = (rows.contracts ?? []).find((item) => item.id === input.contract) ?? {};
  const markdown = readFileSync(path, 'utf8');
  const target = name === 'draft.md' ? `${dir}/source.docx` : `${dir}/${name.replace(/\.md$/, '.docx')}`;
  writeFileSync(target, await markdownToDocx(markdown, { title: row.title }));
  if (name === 'draft.md') {
    const { markdown: text } = await readDocument(path);
    writeText(`${dir}/text.md`, `${frontmatter({ title: row.title ?? input.contract, file: 'draft.md', read: today() })}\n${text.trim()}`);
  }
  done(`Rendered ${name} of ${row.title ?? input.contract} to ${target.replace(`${dir}/`, '')}.`, { contract: input.contract, file: target });
  process.exit(0);
}

// ---- A new draft from a template ----------------------------------------------------------------------------
if (!input.template) fail('Give a template, such as --template mutual-nda, and its answers.');
const { meta, body } = parseTemplate(input.template);
let answers = {};
if (input.answers) {
  try {
    const path = inside(input.answers, { under: 'inbox' });
    answers = JSON.parse(readFileSync(path, 'utf8'));
    rmSync(path, { force: true });
  } catch (error) {
    fail(`Couldn't read the answers in ${input.answers}: ${error.message}`);
  }
}
// The profile and the preferences fill what the intake left empty.
const defaults = { today_long: longDate(today()), our_company: me.company, our_address: me.address, our_signatory: me.signatory, our_title: me.signatoryTitle, governing_law: preferences().governingLaw, currency: me.currency, today: today() };
for (const [key, value] of Object.entries(defaults)) if (!truthy(answers[key]) && truthy(value)) answers[key] = value;
for (const key of Object.keys(answers)) if (/date$/.test(key) && /^\d{4}-\d{2}-\d{2}$/.test(String(answers[key]))) answers[`${key}_long`] = longDate(answers[key]);

const filled = fill(body, answers);
const counterparty = answers.counterparty ?? answers.party_name ?? answers.contractor_name ?? answers.employee_name ?? null;
const title = `${meta.title ?? input.template}${counterparty ? ` with ${counterparty}` : ''}`;
const taken = new Set([...(rows.contracts ?? []).map((row) => row.id), ...listFiles('contracts').map((path) => path.split('/')[1])]);
const id = unique(slug(`${counterparty ? companyName(counterparty) : 'draft'} ${input.template}`), taken);
const dir = `contracts/${id}`;
const draft = `${frontmatter({ title, template: input.template, counterparty, generated: today(), status: 'draft' })}\n> ${notice}\n\n${filled}\n`;
writeText(`${dir}/draft.md`, draft);
writeFileSync(`${dir}/source.docx`, await markdownToDocx(draft, { title }));
writeText(`${dir}/text.md`, `${frontmatter({ title, file: 'draft.md', read: today() })}\n${filled}`);
writeText(
  `${dir}/terms.md`,
  `${frontmatter({ title, counterparty, kind: meta.kind, effective: answers.effective_date, governingLaw: answers.governing_law, quick: true })}\nA first draft from the template **${meta.title ?? input.template}**${meta.source ? ` (${meta.source})` : ''}. Read key terms once it's final, or Tailor draft to adjust it.\n`,
);
writeText(`${dir}/intake.json`, JSON.stringify({ template: input.template, answers }, null, 2));

const months = Number(answers.term_months ?? 0) || null;
change('contracts', 'upsert', id, {
  id,
  title,
  counterparty: counterparty ?? undefined,
  kind: ['nda', 'msa', 'saas', 'services', 'dpa', 'order form', 'employment', 'contractor', 'lease', 'license', 'partnership'].includes(meta.kind) ? meta.kind : 'other',
  side: meta.kind === 'nda' ? (answers.direction === 'mutual' || !answers.direction ? 'mutual' : 'other') : (meta.side ?? undefined),
  status: 'draft',
  source: 'template',
  file: `${dir}/source.docx`,
  effective: /^\d{4}-\d{2}-\d{2}$/.test(String(answers.effective_date ?? '')) ? answers.effective_date : undefined,
  term: months ? `${months} months` : answers.term ?? undefined,
  governingLaw: answers.governing_law ? String(answers.governing_law).replace(/^the (State|Commonwealth|Province) of /i, '') : undefined,
  value: Number(answers.fees) || undefined,
  currency: answers.currency ?? undefined,
  versions: 1,
  tags: 'draft',
});
const missing = [...filled.matchAll(/\[([a-z][a-z ]+)\]/g)].map((m) => m[1]);
done(
  `Drafted ${title} as ${id}${missing.length ? `; still to fill: ${[...new Set(missing)].slice(0, 5).join(', ')}` : ''}.`,
  { id, title, file: `${dir}/source.docx`, missing: [...new Set(missing)] },
);
