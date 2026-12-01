// Builds Legal Desk's demo data in suite/: a made-up coffee company's contracts, run through the suite's own scripts
// (add-contract, make-redline, compare-versions, generate-draft, scan-deadlines), plus the agent's outputs a real run
// would write (key terms, reviews, triage notes, issues, obligations), requests, matters and compliance checks.
// Everything is synthetic. Pack leaves all of it out (it's data). Run: node vendor/demo.mjs (from the project folder).
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { company, contracts, draft, matters, requests } from './demo-contracts.mjs';
import { contractPdf } from './pdf.mjs';

const suite = fileURLToPath(new URL('../suite/', import.meta.url));
process.chdir(suite);
const { markdownToDocx, frontmatter, writeText } = await import(new URL('../suite/scripts/lib/desk.mjs', import.meta.url).href);
const TODAY = '2026-12-01';

for (const dir of ['contracts', 'data', 'inbox', 'compliance', 'requests', 'reminders', 'briefs', 'desk', 'outbox']) rmSync(dir, { recursive: true, force: true });

// ---- The record store and its history -------------------------------------------------------------------------
const names = ['contracts', 'issues', 'obligations', 'positions', 'requests', 'matters'];
const store = Object.fromEntries(names.map((name) => [name, new Map()]));
const log = Object.fromEntries(names.map((name) => [name, []]));
let clock = Date.parse('2026-11-02T09:00:00Z');
const tick = (minutes = 37) => (clock += minutes * 60_000);
function upsert(collection, id, fields, kind = 'orchestrator', at = tick()) {
  const clean = Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined));
  const row = store[collection].get(id) ?? {};
  store[collection].set(id, { ...row, ...clean });
  log[collection].push({ v: 1, at, op: 'upsert', id, fields: clean, by: { kind, runId: null, stepId: null } });
}
function remove(collection, id) {
  store[collection].delete(id);
  log[collection].push({ v: 1, at: tick(), op: 'delete', id, by: { kind: 'script', runId: null, stepId: null } });
}

/** Runs one of the suite's scripts the way the app does, and applies its record changes. */
function run(script, args, env = {}) {
  const dir = join(tmpdir(), `legal-desk-demo-${process.pid}`);
  mkdirSync(dir, { recursive: true });
  const input = join(dir, 'in.json');
  const out = join(dir, 'out.jsonl');
  writeFileSync(input, JSON.stringify(Object.fromEntries(names.map((name) => [name, [...store[name]].map(([id, fields]) => ({ ...fields, id }))]))));
  writeFileSync(out, '');
  const stdout = execFileSync(process.execPath, [`scripts/${script}.mjs`, ...args], { env: { ...process.env, DASHAGENT_RECORDS_IN: input, DASHAGENT_RECORDS_OUT: out, LEGAL_DESK_TODAY: TODAY, ...env }, encoding: 'utf8' });
  for (const line of readFileSync(out, 'utf8').split('\n').filter(Boolean)) {
    const change = JSON.parse(line);
    if (change.op === 'delete') remove(change.collection, change.id);
    else upsert(change.collection, change.id ?? change.fields.id, change.fields, 'script');
  }
  const result = stdout.split('\n').find((l) => l.startsWith('RESULT:'));
  console.log(`${script}: ${result ?? stdout.trim().split('\n').at(-1)}`);
}

async function drop(name, kind, markdown) {
  mkdirSync('inbox', { recursive: true });
  writeFileSync(`inbox/${name}`, kind === 'pdf' ? await contractPdf(markdown) : await markdownToDocx(markdown));
}

// ---- The organisation ---------------------------------------------------------------------------------------
writeText(
  'desk/profile.md',
  `${frontmatter({
    company,
    role: 'in-house team',
    side: 'customer',
    jurisdiction: 'US-Oregon',
    jurisdictionLabel: 'the State of Oregon',
    state: 'Oregon',
    currency: 'USD',
    email: 'legal@harborpine.example',
    signatory: 'Dana Whitfield',
    signatoryTitle: 'Head of Operations',
    cap_months: 12,
    nda_years: 2,
    net_days: 30,
    notice_days: 60,
    acknowledged: true,
    onboarding: 'done',
    updated: TODAY,
  })}\nHarbor & Pine Coffee Co. roasts coffee in Portland, Oregon, runs three cafés and sells wholesale to bakeries and grocers. Legal work is handled by the operations team, with outside counsel for anything escalated.\n`,
);

// ---- The playbook, as the onboarding writes it ----------------------------------------------------------------
const dials = { cap_months: '12', nda_years: '2', net_days: '30', notice_days: '60', governing_law: 'the State of Oregon' };
const playbook = JSON.parse(readFileSync('playbook/default.json', 'utf8'));
clock = Date.parse('2026-10-20T16:00:00Z');
for (const position of playbook.positions) {
  const fields = Object.fromEntries(Object.entries(position).map(([key, value]) => [key, typeof value === 'string' ? value.replace(/\{\{(\w+)\}\}/g, (_, name) => dials[name] ?? name) : value]));
  upsert('positions', position.clause, fields, 'dashboard', tick(1));
}

// ---- Contracts --------------------------------------------------------------------------------------------------
const quote = (text, needle) => {
  const line = text.split('\n').find((l) => l.includes(needle));
  return line ? line.replace(/^\d+\.\s*/, '').trim() : needle;
};

clock = Date.parse('2026-11-02T09:00:00Z');
for (const item of contracts) {
  // The original arrives in the inbox and is added (Brightline's first draft comes first, then their markup).
  if (item.v1) {
    await drop(`Brightline MSA v1 (ours).docx`, 'docx', item.v1);
    run('add-contract', ['--file', 'inbox/Brightline MSA v1 (ours).docx', '--contract', '']);
  }
  const added = [...store.contracts.keys()];
  await drop(item.file, item.kind, item.text);
  run('add-contract', ['--file', `inbox/${item.file}`, '--contract', item.v1 ? [...store.contracts.keys()].at(-1) : '']);
  // The script picked an id from the text; the demo renames nothing, so check it's the one expected.
  const id = item.v1 ? added.at(-1) : [...store.contracts.keys()].find((key) => !added.includes(key));
  if (id !== item.id) {
    // Move the folder and row to the planned id, so the demo's links hold.
    renameSync(`contracts/${id}`, `contracts/${item.id}`);
    const row = store.contracts.get(id);
    remove('contracts', id);
    upsert('contracts', item.id, { ...row, id: item.id, file: row.file.replace(`contracts/${id}/`, `contracts/${item.id}/`) }, 'script');
  }
  const cid = item.id;
  if (item.quickOnly) {
    upsert('contracts', cid, { owner: item.row.owner, matter: item.row.matter, tags: item.row.tags }, 'user');
    continue;
  }

  // Read key terms (the agent's work).
  const row = { ...item.row, id: cid };
  upsert('contracts', cid, { ...row, status: 'extracted', risk: undefined, nda: undefined }, 'orchestrator');
  const clauses = [
    ['Limitation of liability', 'liability'],
    ['Indemnification', 'indemnif'],
    ['Intellectual property', 'Intellectual Property'],
    ['Confidentiality', 'onfidential'],
    ['Term and renewal', 'Term'],
    ['Fees and payment', 'shall pay'],
    ['Governing law', 'governed by'],
  ].filter(([, needle]) => item.text.includes(needle));
  writeText(
    `contracts/${cid}/terms.md`,
    `${frontmatter({ title: row.title, counterparty: row.counterparty, kind: row.kind, side: row.side, effective: row.effective, end: row.end, autoRenew: row.autoRenew, noticeBy: row.noticeBy, governingLaw: row.governingLaw, value: row.value, currency: row.currency })}
> Information, not legal advice. Have a qualified lawyer check anything you rely on.

## In short

${row.summary}

## Key terms

- **Parties:** ${row.parties}
- **Type:** ${row.kind}${row.side ? `, we are the ${row.side}` : ''}
- **Effective:** ${row.effective ?? 'not stated'}
- **Term:** ${row.term ?? 'not stated'}${row.end ? `, to ${row.end}` : ''}
- **Renewal:** ${row.autoRenew ? `automatic, for ${row.renewalTerm}; notice of ${row.noticeDays} days, so by ${row.noticeBy}` : 'none'}
- **Value:** ${row.value ? `${row.currency} ${row.value.toLocaleString('en-US')}` : 'not stated'}
- **Governing law:** ${row.governingLaw}

## Key clauses

${clauses.map(([title, needle]) => `### ${title}\n\n"${quote(item.text, needle)}"`).join('\n\n')}
`,
  );
  for (const ob of item.obligations) upsert('obligations', `${cid}--${ob.key}`, { contract: cid, title: ob.title, kind: ob.kind, due: ob.due, recurs: ob.recurs ?? 'none', status: ob.status, source: ob.source, owner: row.owner }, 'orchestrator');

  // Review or NDA triage (the agent's work), then the redline (the script).
  if (item.issues) {
    item.issues.forEach((issue, index) => {
      upsert('issues', `${cid}--${index + 1}`, { contract: cid, include: issue.include ?? true, status: 'open', ...issue }, 'orchestrator');
    });
    const open = item.issues.filter((issue) => issue.severity !== 'acceptable').length;
    const lines = item.issues
      .map((issue) => `### ${issue.title} (${issue.severity === 'escalate' ? 'escalate' : issue.severity === 'negotiate' ? 'negotiate' : 'acceptable'})\n\n**Their text:** "${issue.current}"\n\n**Why it matters:** ${issue.risk}\n\n${issue.proposed ? `**Our redline:** "${issue.proposed}"` : '**Our redline:** delete it.'}${issue.fallback ? `\n\n**Fallback:** ${issue.fallback}` : ''}`)
      .join('\n\n');
    if (item.triage) {
      writeText(
        `contracts/${cid}/nda-triage.md`,
        `${frontmatter({ title: `NDA triage: ${row.counterparty}`, counterparty: row.counterparty, verdict: item.triage.verdict, changes: open, mutual: item.triage.mutual, term: item.triage.term, date: '2026-11-19' })}
> Information, not legal advice. Have a qualified lawyer check anything you rely on.

## Verdict: escalate

Labelled mutual, but it carries a customer non-solicit, liquidated damages and no standard carve-outs. Don't sign as is: send the redline, and have counsel look at the non-solicit if Northwind insists.

## What to change

${lines}
`,
      );
    } else {
      writeText(
        `contracts/${cid}/review.md`,
        `${frontmatter({ title: `Review: ${row.title}`, counterparty: row.counterparty, side: item.review.side, risk: item.review.risk, issues: open, date: '2026-11-20', basis: 'playbook' })}
> Information, not legal advice. Have a qualified lawyer check anything you rely on.

## Summary

${row.summary}

## Key findings

${item.issues.filter((issue) => issue.severity !== 'acceptable').map((issue) => `- **${issue.title}**: ${issue.risk}`).join('\n')}

## Clause by clause

${lines}

## Negotiation strategy

Lead with the must-haves (${item.issues.filter((issue) => issue.priority === 'must-have').map((issue) => issue.title.toLowerCase()).join('; ')}). The nice-to-haves are trades.
`,
      );
    }
    upsert('contracts', cid, { status: row.status, risk: row.risk, nda: row.nda, issuesOpen: open, summary: row.summary }, 'orchestrator');
    if (item.redline) run('make-redline', ['--contract', cid]);
    if (item.v1) run('compare-versions', ['--contract', cid, '--older', '', '--newer', '']);
  }
  upsert('contracts', cid, { status: row.status, risk: row.risk, value: row.value ?? null }, 'user');
}

// ---- A draft from a template (Drafting) -------------------------------------------------------------------------
writeFileSync('inbox/juniper-answers.json', JSON.stringify(draft.answers));
run('generate-draft', ['--template', draft.template, '--answers', 'inbox/juniper-answers.json', '--contract', '', '--file', '']);
upsert('contracts', 'juniper-design-studio-services-agreement', { owner: 'Sam Okoye', matter: 'packaging-2027', value: 18500, side: 'customer' }, 'user');

// ---- Requests and matters ---------------------------------------------------------------------------------------
clock = Date.parse('2026-11-25T10:00:00Z');
for (const matter of matters) upsert('matters', matter.id, matter, 'user');
for (const request of requests) upsert('requests', request.id, request, 'dashboard');
writeText(
  'requests/req-1044.md',
  `${frontmatter({ title: 'Deletion request from a loyalty member', request: 'req-1044', kind: 'compliance', priority: 'urgent', nextStep: 'Delete the loyalty account in the POS and confirm by email by 29 December.', date: '2026-11-30' })}
> Information, not legal advice. Have a qualified lawyer check anything you rely on.

## Next step

Verify it's the account holder (reply from the email on file), delete the loyalty profile and purchase history in the POS, ask Fernhill Analytics to delete the same customer from the analytics platform, and confirm to the customer. Under the CCPA you have 45 days from 29 November; under the GDPR, one month.

## Draft reply to the customer

Hello, and thank you for getting in touch. We have deleted your Harbor & Pine loyalty account and the purchase history linked to it, and asked our analytics provider to do the same. You'll still receive receipts for any past online orders we must keep for tax purposes. If you have any questions, just reply to this email.
`,
);
writeText(
  'requests/req-1043.md',
  `${frontmatter({ title: 'Design agency contract for the bag refresh', request: 'req-1043', kind: 'new contract', priority: 'normal', nextStep: 'Check the Juniper draft and send it for signature once Dana approves the budget.', date: '2026-11-27' })}
> Information, not legal advice. Have a qualified lawyer check anything you rely on.

## Next step

A first draft from the services agreement template is in Drafting (Juniper Design Studio). It follows the playbook: we own the designs on payment, 12-month liability cap, 30 days' payment. Approval from Dana is pending for the $18,500 budget.

## Draft reply to Sam

Hi Sam, the draft agreement with Juniper is ready. It gives us ownership of the final bag and menu designs once paid. As soon as Dana signs off the budget, I'll send it to Ines for signature.
`,
);

// ---- Compliance checks ------------------------------------------------------------------------------------------
writeText(
  'compliance/2026-11-24-dpa-gdpr-article-28-fernhill-analytics-dpa.md',
  `${frontmatter({ title: 'Fernhill DPA against GDPR Article 28', checklist: 'dpa-gdpr-article-28', document: 'fernhill-analytics-dpa', jurisdiction: 'EU/EEA and UK', passed: 15, total: 22, gaps: 7, date: '2026-11-24' })}
> Information, not legal advice. Have a qualified lawyer check anything you rely on.

The DPA covers the basics but misses the sub-processor controls and is too slow on breaches. Fix the gaps before the March 2027 renewal.

## Gaps

| Item | Status | What it says | Fix |
|---|---|---|---|
| D10. Notice and objection | missing | "Processor will maintain a list on its website." | Ask for 30 days' notice of new sub-processors and a right to object. |
| D11. Flow-down | missing | – | Sub-processors must be bound by the same terms in writing. |
| D12. Processor stays liable | missing | – | Fernhill stays liable for its sub-processors. |
| D17. Breach notice | partly met | "within five (5) business days" | 72 hours at most, ideally 48. |
| D14. Help with security and DPIAs | missing | – | Add assistance with Articles 32 to 36. |
| D13. Help with people's rights | missing | – | Add help answering access and deletion requests. |
| D15. Deletion or return | partly met | "delete … within ninety (90) days" | Our choice of return or deletion, within 30 days. |

## Every item

D1 to D9, D16, D18 to D21 and D23: met or not applicable (no transfers outside the US for US customers' data). D22 and D24: met through the Agreement's order of precedence.
`,
);
writeText(
  'compliance/2026-11-12-privacy-notice-california-website-privacy-policy.md',
  `${frontmatter({ title: 'Website privacy policy against the California notice rules', checklist: 'privacy-notice-california', document: 'website privacy policy', jurisdiction: 'US-California', passed: 12, total: 16, gaps: 4, date: '2026-11-12' })}
> Information, not legal advice. Have a qualified lawyer check anything you rely on.

Mostly there. Add the opt-out link and Global Privacy Control wording before the holiday campaign.

## Gaps

| Item | Status | Fix |
|---|---|---|
| C12. Opt-out links | missing | Add "Do Not Sell or Share My Personal Information" (the ad pixels count as sharing). |
| C13. Opt-out preference signals | missing | Say that the site honours Global Privacy Control. |
| C7. Retention | partly met | Give a period per category (orders: 7 years; loyalty: until deleted). |
| C16. Updated yearly | partly met | Add the last-updated date. |
`,
);

// ---- The weekly brief and today's deadline scan -------------------------------------------------------------------
writeText(
  'briefs/2026-11-30.md',
  `${frontmatter({ title: 'The week ahead: 30 November', date: '2026-11-30', deadlines: 6, renewals: 3, risky: 2, requests: 4 })}
> Information, not legal advice. Have a qualified lawyer check anything you rely on.

## Deadlines in the next 14 days

- **Rent** for the Pearl District café, due 1 December.
- **Insurance certificate** from Brightline, by 15 December.
- **Decide on Petra Reyes' extension** by 15 December; the contract ends 31 December.
- **2027 pricing for Maple & Rye**: notice by 16 December.

## Renewals with a notice date within 60 days

- **Fernhill Analytics** ($48,000 a year): notice by **30 December** or it renews for a year. Recommend renegotiating the cap and indemnity as the price of renewing.
- **Cobalt Payments** ($22,000 a year): notice by 31 December.
- **Maple & Rye Bakery** (we supply, $36,000 a year): 16 December.

## High-risk contracts with open issues

- **Fernhill MSA**: three-month liability cap and a one-way indemnity. Redline ready.
- **Northwind NDA**: escalate; non-solicit and liquidated damages. Redline ready.

## Waiting on legal

- Northwind NDA (high), Riverstone NDA (high), Quill order form, and an urgent loyalty-data deletion request.
`,
);
clock = Date.parse('2026-12-01T07:00:00Z');
run('scan-deadlines', ['--days', '60']);
rmSync('inbox', { recursive: true, force: true });
mkdirSync('inbox', { recursive: true });

// ---- Write the collections' logs ----------------------------------------------------------------------------------
for (const name of names) {
  if (log[name].length === 0) continue;
  mkdirSync(`data/${name}`, { recursive: true });
  writeFileSync(`data/${name}/edits-${TODAY}.jsonl`, log[name].map((line) => JSON.stringify(line)).join('\n') + '\n');
}
console.log(Object.fromEntries(names.map((name) => [name, store[name].size])));
