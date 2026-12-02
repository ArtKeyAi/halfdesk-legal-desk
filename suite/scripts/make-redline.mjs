// Make redline: `node scripts/make-redline.mjs --contract <id>`.
// Writes the contract's issues (those in the redline, not rejected) into its original DOCX as tracked changes, each
// with a Word comment carrying the rationale: contracts/<id>/redline-<n>.docx, plus redline-<n>.json, the change
// list the Redlines page shows. A PDF or text original is first rebuilt as a plain DOCX from its text (formatting
// isn't kept, and the result says so). Each issue is marked placed or not; nothing is dropped silently.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { args, change, docx, done, fail, frontmatter, listFiles, markdownToDocx, plain, profile, records, today, writeJson, writeText } from '../lib/desk.mjs';

const { contract } = args();
if (!contract) fail('Give the contract, such as --contract acme-msa.');
const dir = `contracts/${contract}`;
if (!existsSync(dir)) fail(`There's no contract "${contract}".`);

const rows = records();
const row = (rows.contracts ?? []).find((item) => item.id === contract) ?? { id: contract };
const issues = (rows.issues ?? []).filter(
  (issue) => issue.contract === contract && issue.include !== false && !['rejected', 'resolved'].includes(issue.status) && plain(issue.current) && typeof issue.proposed === 'string',
);
if (issues.length === 0) fail(`${row.title ?? contract} has no changes to make yet: review it first, or switch an issue on.`);

const { core } = await docx();
const { DocxDocument, createRevisionContext, inferStartingRevisionIdState, getParagraphText, findUniqueSubstringMatch, replaceParagraphTextRange } = core;

// The document to mark up: the original DOCX, or one rebuilt from the text.
let base = `${dir}/source.docx`;
let rebuilt = false;
if (!existsSync(base)) {
  if (!existsSync(`${dir}/text.md`)) fail(`${row.title ?? contract} has no text yet. Add its file again.`);
  base = `${dir}/source-rebuilt.docx`;
  writeFileSync(base, await markdownToDocx(readFileSync(`${dir}/text.md`, 'utf8'), { title: row.title }));
  rebuilt = true;
}

const doc = await DocxDocument.load(new Uint8Array(readFileSync(base)));
doc.insertParagraphBookmarks('legal-desk');
const paragraphs = doc.readParagraphs().paragraphs;
const me = profile();
const author = me.company ? `${me.company} (Legal Desk)` : 'Legal Desk';
const initials = (me.company ?? 'Legal Desk').split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0].toUpperCase()).join('') || 'LD';
const ctx = createRevisionContext({ author, date: new Date(), idState: inferStartingRevisionIdState(...(await doc.getRevisionSeedDocuments())) });

const severityRank = { escalate: 0, negotiate: 1, acceptable: 2 };
issues.sort((a, b) => (severityRank[a.severity] ?? 3) - (severityRank[b.severity] ?? 3));

/** The smallest span to change: shared words at both ends stay as they are, so the redline reads cleanly. */
function trim(oldText, newText) {
  let start = 0;
  while (start < oldText.length && start < newText.length && oldText[start] === newText[start]) start += 1;
  while (start > 0 && /\S/.test(oldText[start - 1])) start -= 1;
  let end = 0;
  while (end < oldText.length - start && end < newText.length - start && oldText[oldText.length - 1 - end] === newText[newText.length - 1 - end]) end += 1;
  while (end > 0 && /\S/.test(oldText[oldText.length - end])) end -= 1;
  return { start, oldEnd: oldText.length - end, replacement: newText.slice(start, newText.length - end) };
}

const changes = [];
for (const issue of issues) {
  const wanted = plain(issue.current);
  const entry = { issue: issue.id, clause: issue.clause, severity: issue.severity, title: issue.title, before: issue.current, after: issue.proposed, comment: issue.rationale ?? issue.title ?? '', placed: false, why: '' };
  const holders = paragraphs.filter((p) => plain(doc.getParagraphTextById(p.id) ?? p.text).includes(wanted));
  if (holders.length === 0) {
    entry.why = wanted.length > 600 ? 'It spans more than one paragraph: quote one paragraph at a time.' : "Their text wasn't found word for word (it may have changed, or spans two paragraphs).";
  } else if (holders.length > 1) {
    entry.why = `Their text appears in ${holders.length} places: quote a longer, unique passage.`;
  } else {
    const id = holders[0].id;
    const element = doc.getParagraphElementById(id);
    const full = getParagraphText(element);
    let match = findUniqueSubstringMatch(full, issue.current);
    if (match.status !== 'unique') match = findUniqueSubstringMatch(full, wanted);
    if (match.status !== 'unique') {
      entry.why = match.status === 'multiple' ? 'Their text appears twice in the same paragraph: quote more of it.' : "Their text wasn't found word for word.";
    } else {
      try {
        const matched = full.slice(match.start, match.end);
        const { start, oldEnd, replacement } = trim(matched, String(issue.proposed));
        if (start === oldEnd && replacement === '') {
          entry.why = 'Our text is the same as theirs.';
        } else {
          replaceParagraphTextRange(element, match.start + start, match.start + oldEnd, replacement, ctx, { paragraphIsNumbered: doc.isParagraphNumbered(element) });
          doc.markMutated();
          // The comment goes to the other side: the rationale only, never our fallback.
          const comment = issue.rationale || issue.title;
          if (comment) await doc.addComment({ paragraphId: id, author, initials, text: comment });
          entry.placed = true;
        }
      } catch (error) {
        entry.why = `Word's structure got in the way here (${error.message.split('\n')[0].slice(0, 120)}). Make this change by hand.`;
      }
    }
  }
  changes.push(entry);
}

const placed = changes.filter((item) => item.placed);
if (placed.length === 0) {
  for (const item of changes) change('issues', 'upsert', item.issue, { placed: false });
  fail(`None of the ${changes.length} changes could be placed in ${row.title ?? contract}: ${changes[0].why}`, { contract, changes });
}

const number = listFiles(dir).filter((path) => /\/redline-\d+\.docx$/.test(path)).length + 1;
const out = `${dir}/redline-${number}.docx`;
const saved = await doc.toBuffer({ cleanBookmarks: true });
writeFileSync(out, saved.buffer);
const missed = changes.filter((item) => !item.placed);
writeJson(`${dir}/redline-${number}.json`, {
  contract,
  title: row.title ?? contract,
  counterparty: row.counterparty ?? null,
  file: out,
  date: today(),
  author,
  rebuilt,
  placed: placed.length,
  missed: missed.length,
  changes,
});
// A short summary beside it, for the Redlines page and for agents.
writeText(
  `${dir}/redline-${number}.md`,
  `${frontmatter({ title: `Redline ${number}: ${row.title ?? contract}`, contract, counterparty: row.counterparty, kind: 'redline', placed: placed.length, missed: missed.length, rebuilt, file: out, date: today() })}\n${
    rebuilt ? '*Rebuilt from the PDF\'s text, so the Word file has plain formatting.*\n\n' : ''
  }${changes.map((item) => `- ${item.placed ? 'Placed' : '**Not placed**'}: ${item.title ?? item.clause}${item.placed ? '' : ` (${item.why})`}`).join('\n')}\n`,
);
for (const item of changes) change('issues', 'upsert', item.issue, { placed: item.placed });
if (['new', 'extracted', 'in review'].includes(row.status)) change('contracts', 'upsert', contract, { status: 'reviewed' });

done(
  `Redline ${number} for ${row.title ?? contract}: ${placed.length} of ${changes.length} changes placed as tracked changes${missed.length ? `; ${missed.length} to make by hand (${missed.map((item) => item.clause ?? item.title).join(', ')})` : ''}${rebuilt ? '. Rebuilt from the PDF\'s text, so the formatting is plain' : ''}.`,
  { contract, file: out, placed: placed.length, missed: missed.map(({ issue, title, why }) => ({ issue, title, why })), rebuilt },
);
