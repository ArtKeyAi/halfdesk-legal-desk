// One-off: puts the "In Legal Desk" section at the top of each skill copied from Anthropic's legal plugin.
// Run from the project folder: node vendor/adapt-skills.mjs (it skips a skill that already has the section).
import { readFileSync, writeFileSync } from 'node:fs';

const common = `## In Legal Desk (read this first: it overrides anything below)

Adapted for Legal Desk from Anthropic's \`knowledge-work-plugins\` legal plugin (Apache-2.0); see THIRD_PARTY.md.

- **Never ask the user anything.** The run's inputs, About you (the business), \`preferences.md\`, \`desk/profile.md\` (the organisation: legal name, who signs, legal email, currency) and the collections are your context. If something is missing, make a reasonable assumption, say so in what you write, and go on.
- **Local only.** Legal Desk has no connectors: skip every step below that mentions \`~~\` tools, a CLM, email, chat, calendars or cloud storage. Contracts are in \`contracts/<id>/\` (\`text.md\` is the full text, \`terms.md\` the key terms).
- **The playbook is the \`positions\` collection** (\`records_list\` on \`positions\`): one row per clause type with \`standard\`, \`acceptable\`, \`escalate\`, \`preferred\` and \`fallback\`. There is no \`legal.local.md\`. If \`positions\` is empty, run the \`seed-playbook\` action (the standard playbook, set to the preferences) and say the review used the default playbook.
- **Preferences** are in \`preferences.md\`: the usual side (customer, vendor, both), governing law, the standard playbook's numbers, negotiation style (balanced, firm, accommodating), comment style (plain English, formal), review depth (key clauses, every clause). A desk set up before 1.1.0 may have the side and the law only in \`desk/profile.md\`.
- **Information, not legal advice.** Start every document you write with the line \`> Information, not legal advice. Have a qualified lawyer check anything you rely on.\`
- **Plain words.** Write for a busy business owner: short sentences, no Latin, the risk in one or two lines.
`;

const specific = {
  'review-contract': `- **Inputs:** \`contract\` (the id), \`side\` ("from the profile" means the usual side in \`preferences.md\`, or what the text makes obvious), \`focus\`.
- **Severity:** GREEN is \`acceptable\`, YELLOW \`negotiate\`, RED \`escalate\` (the \`issues\` collection's \`severity\`).
- **Write \`contracts/<id>/review.md\`** in the Output Format below, with frontmatter: \`title\`, \`counterparty\`, \`side\`, \`risk\` (low, medium, high or critical), \`issues\` (a count), \`date\`, \`basis\` (playbook or default playbook).
- **One \`issues\` row per finding** (\`records_upsert\`), id \`<contract>--<n>\`: \`contract\`, \`clause\` (one of the collection's choices), \`severity\`, \`title\` (at most eight words), \`risk\` (why it matters, plain words), \`current\` and \`proposed\` (follow the redline-plan skill exactly: the redline is built from them), \`fallback\`, \`rationale\` (one courteous sentence the other side reads as a Word comment), \`priority\`, \`include\` (true for negotiate and escalate, false for acceptable) and \`status\` open. Update existing rows for the contract rather than adding duplicates.
- **Then the contract's row:** \`status\` reviewed, \`risk\` (low when everything is acceptable, medium with negotiate items, high with escalate items, critical when a must-have position is breached), \`issuesOpen\` and a two-sentence \`summary\`.
`,
  'triage-nda': `- **Input:** \`contract\` (the id of an NDA in \`contracts/\`). The NDA playbook is the \`nda\` and \`confidentiality\` rows of \`positions\`.
- **Verdict:** GREEN is \`standard\`, YELLOW \`needs changes\`, RED \`escalate\` (the contract's \`nda\` field).
- **Write \`contracts/<id>/nda-triage.md\`** (the triage report below), with frontmatter \`title\`, \`counterparty\`, \`verdict\`, \`changes\` (a count), \`mutual\` (yes or no), \`term\`, \`date\`.
- **One \`issues\` row per change to make**, following the redline-plan skill for \`current\` and \`proposed\` (id \`<contract>--<n>\`, severity negotiate or escalate, include true).
- **Then the contract's row:** \`kind\` nda, \`status\` reviewed, \`nda\` (the verdict), \`risk\` (standard low, needs changes medium, escalate high), \`issuesOpen\`, and a one-sentence \`summary\` with the verdict.
`,
  'legal-risk-assessment': `- Use this framework to set each issue's \`severity\` and the contract's \`risk\`: GREEN and low scores are \`acceptable\` and \`low\`; YELLOW is \`negotiate\` and \`medium\`; ORANGE is \`escalate\` and \`high\`; RED is \`escalate\` and \`critical\`.
- Write a separate risk memo only when a workflow asks for one.
`,
  'compliance-check': `- **Inputs:** \`checklist\` (a file in \`checklists/\`) and \`document\` (a contract id, so \`contracts/<id>/text.md\`, or a file path).
- **Go item by item** through the checklist: \`met\`, \`partly met\`, \`missing\` or \`not applicable\`, with the shortest quote that shows it and, when it isn't met, the fix in one sentence.
- **Write \`compliance/<date>-<checklist>-<document>.md\`** with frontmatter: \`title\`, \`checklist\`, \`document\`, \`jurisdiction\` (the checklist's label, word for word), \`passed\` (met items), \`total\` (applicable items), \`gaps\` (partly met plus missing), \`date\`. Then a two-line summary, the gaps first (most serious first), then a table of every item.
- The regulation notes below are background; the checklist decides what is checked.
`,
  'legal-response': `- **Input:** \`request\` (an id in the \`requests\` collection). Read its row.
- **Sort it:** set \`kind\`, \`priority\` (urgent for any escalation trigger below or a due date within two days), \`status\` triaged, and \`approval\` pending when it needs someone's sign-off (signing a contract, a settlement, anything public).
- **Write \`requests/<id>.md\`** with frontmatter \`title\`, \`request\`, \`kind\`, \`priority\`, \`nextStep\`, \`date\`: the next step in one line, what legal needs from the requester, and a draft reply to the requester. There are no saved templates: write the reply from the categories below.
- When the request names a contract in the \`contracts\` collection, set the request's \`contract\`.
`,
  'meeting-briefing': `- In Legal Desk this skill prepares **negotiation calls about one contract** (input \`contract\`).
- **Sources:** \`contracts/<id>/review.md\`, the contract's open \`issues\` rows, its \`terms.md\` and the \`positions\` rows they touch.
- **Write \`contracts/<id>/negotiation-brief.md\`** (one page) with frontmatter \`title\`, \`counterparty\`, \`date\`: our asks in order (must-haves first), what we can trade, our walk-away points, the questions to raise, and the decisions needed. Skip the participant and calendar sections below.
`,
  brief: `- In Legal Desk this is the **weekly brief**, from the collections only: \`contracts\`, \`issues\`, \`obligations\`, \`requests\`.
- **Write \`briefs/<date>.md\`** with frontmatter \`title\`, \`date\`, \`deadlines\`, \`renewals\`, \`risky\`, \`requests\` (counts): what's due in 14 days, renewals whose notice-by date is within 60 days, high and critical contracts with open issues, and requests waiting on legal, each with one next step.
`,
  'signature-request': `- There's no e-signature connector. In Legal Desk this skill is the **pre-signature check** before a contract is emailed for signature.
- **Write \`contracts/<id>/signature-check.md\`** with the checklist below, PASS or ISSUES FOUND, and what to fix.
- Only when it passes, and only when the workflow says so, run the \`send-email\` action with the final file attached. It waits for the user's approval: never send any other way. The user marks the contract signed once the signed copy is back.
`,
  'vendor-check': `- **Input:** \`counterparty\` (a name). Look only in the \`contracts\` collection (and each contract's \`terms.md\` and \`review.md\`), the \`obligations\` and the \`requests\`.
- **Write \`briefs/vendor-<counterparty>.md\`** (the counterparty as a short slug) with frontmatter \`title\`, \`counterparty\`, \`agreements\`, \`date\`: the agreements we have (type, status, dates, renewal), the gaps (for example no DPA while a SaaS contract processes personal data), open issues, and the next deadlines.
`,
};

for (const [skill, extra] of Object.entries(specific)) {
  const path = `suite/skills/${skill}/SKILL.md`;
  const text = readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
  if (text.includes('## In Legal Desk')) continue;
  const end = text.indexOf('\n---\n', 4);
  writeFileSync(path, `${text.slice(0, end + 5)}\n${common}${extra}\n---\n${text.slice(end + 5)}`);
  console.log(`adapted ${skill}`);
}
