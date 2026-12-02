# Legal Desk: plan

*Written 2026-12-01 by the Legal Desk session. The rules are `..\SUITE-RULES.md`; the decisions behind this plan are in
`DECISIONS.md`.*

## The product

**Legal Desk is the in-house legal workspace for a small business or a solo lawyer**: a contract repository with
automatic key terms, review against your own playbook, NDA triage, tracked-changes redlines in Word, drafting from
templates, renewals and obligations, compliance checklists, and the team's legal requests. Contracts stay on this
computer: only the agent the user picks reads them, and nothing leaves without a `send` approval.

It reads as a calm, precise legal-tech product. The agents are invisible: every verb is a button where its work is,
runs show in the RunPanel and on Activity. Every analysis carries "Information, not legal advice".

What the brief asked for, and where it lives:

| The brief | Where |
|---|---|
| Contract inbox and repository: drop DOCX or PDF, auto-extract parties, dates, value, term, renewal, governing law, key clauses; search, filters, tags | Desk (drop zone), Contracts (table, search, filters, tags, contract sheet), `add-contract` action, `extract-terms` workflow |
| Review against a playbook: positions per clause type, default playbook, risk flags with severity and plain words, fallback language | Playbook page (`positions` collection, default shipped), Review page (`issues` with severity, explanation, proposed and fallback text), `review-contract` workflow |
| NDA triage: fast standard-or-not verdict, with what to change | NDAs page, `triage-nda` workflow, "Review this NDA" on Desk |
| Redlines: tracked-changes DOCX with comments, permissive library only; compare versions | `make-redline` and `compare-versions` actions on safe-docx's engine (Apache-2.0); Redlines page |
| Drafting from templates: library and guided intake, first draft | Drafting page, `templates/`, `generate-draft` action, `tailor-draft` workflow |
| Obligations and renewals tracker with reminders through schedules | Renewals page, `obligations` collection, `scan-deadlines` action on a daily schedule |
| Compliance checklists (privacy policy, DPA), generic and jurisdiction-labelled | Compliance page, `checklists/`, `run-checklist` workflow |
| Matter and request intake: requests, status, approvals | Requests page (`requests`, `matters`), `triage-request` workflow |
| Home: needs review, renewals and deadlines, risk overview, quick actions | Desk |
| "Not legal advice" framing | Onboarding, a footer note on every analysis page, every generated document's header, README |
| Every outbound action behind a `send` gate | `send-email` (the only thing that leaves the machine), gate `send` |

### Pages

Sidebar, in order. Every page has loading, error and empty states, works on the demo data and on none, and has at most
one primary button.

| Page | Icon | What's on it | Primary |
|---|---|---|---|
| **Desk** | Home | First run: the onboarding. After: KPIs (To review, High-risk issues open, Renewing in 60 days with value, Deadlines this week, Waiting for you); a drop zone ("Drop contracts here", or Open inbox folder); quick actions (Review this NDA, What renews in 60 days?, Draft from template, New request); "Needs review" (5 rows, row verb Review / Triage); "Coming up" (next deadlines and notice dates); Risk overview (open issues by clause type, a bar chart, and contracts by risk) | Add contracts |
| **Contracts** | Document | The repository: `RecordTable` (title, counterparty, type, status, risk, value, end date, tags) with search, filters (type, status, risk), tag chips; a row opens the contract sheet (Tabs: Overview: key terms grid, parties, dates, renewal, governing law, summary; Clauses: the key clauses quoted; Issues; Files: original, text, redlines, versions with Open and Reveal). Row verbs: Review / Triage NDA | Add contracts |
| **Review** | ClipboardCheck | The review workspace: contracts in review on the left (Select on narrow frames); for the chosen one, the issues grouped Escalate / Negotiate / Acceptable, each a card: clause, severity dot, the risk in plain words, `TextDiff` from their text to ours, fallback, priority, an Include switch, Accept / Reject. "Ready to send" gate cards. Verbs: Make redline, Prep negotiation, Email redline | Make redline |
| **NDAs** | Eye | NDA triage: verdict table (counterparty, mutual or one-way, term, verdict Standard / Needs changes / Escalate, what to change count); a row opens the triage note in `DocumentView`; "Drop an NDA" | Triage an NDA |
| **Redlines** | FileDiff | Every redline and comparison DOCX (contract, kind, edits applied, edits not placed, date) with Open, Reveal, Email; a row opens the change list (`TextDiff` per change). Compare versions: pick a contract and two of its versions | Compare versions |
| **Drafting** | Pen | Template library (name, kind, jurisdiction, source); Use template opens the guided intake (a stepped form from the template's questions, with defaults from the profile); drafts list (status draft) with Tailor with AI and Open in Word | Draft from template |
| **Renewals** | Calendar | Segmented 30 / 60 / 90 days / All; renewals table (contract, end date, auto-renews, notice by, days left, value) with row verb Draft notice; obligations table (title, contract, kind, due, status) with Mark done; schedule card (daily deadline scan, proposed, never switched on by the dashboard) | Check deadlines |
| **Compliance** | Layers | Checklists library, each with its jurisdiction label and "checked on" date; Run check (pick a checklist and a document); past checks (checklist, document, jurisdiction, passed of total, gaps, date) opening the report | Run a check |
| **Requests** | Inbox | Segmented Requests / Matters. Requests: table (title, requester, kind, priority, due, status, approval) with search and filters; New request (form in a sheet); row verbs Triage, Approve, Reject. Matters: table with their requests and contracts counts | New request |
| **Playbook** | BookOpen | Your positions per clause type: clause, standard position, acceptable range, escalate when, preferred and fallback language, priority. A row opens an edit sheet. Restore a clause to the default | Add position |
| Activity (secondary) | Activity | `Approvals`, `History` | – |
| Settings (secondary) | Settings | Your organisation (the profile, editable), connections (email: what it unlocks, Check email settings), schedules, `Parameters` | – |

### Onboarding (first run, inside Desk)

Desk shows it while `desk/profile.md` is missing: one calm panel, a stepper with Back, Continue and Skip.

1. **Welcome.** Legal Desk in two sentences; "Your contracts stay on this computer. Only the agent you choose reads
   them, and nothing is sent without your approval."; a checkbox "I understand Legal Desk gives information, not legal
   advice". Continue.
2. **Your organisation.** Company name, who uses it (in-house team, solo lawyer, founder or operator), your usual side
   (customer, vendor, both), home jurisdiction (labelled list plus Other), currency, the reminder email (optional).
3. **Your playbook.** "Start from the standard playbook" with five quick dials that adjust it: liability cap (6, 12 or
   24 months of fees), NDA term (1, 2, 3 or 5 years), payment terms (net 30, 45, 60), auto-renewal notice you need (30,
   60, 90 days), preferred governing law (from step 2). Writes the `positions` rows from `playbook/default.json`.
4. **Connect (optional).** Email (SMTP) for sharing redlines and the reminder digest: what it unlocks, "Connect in the
   app" (Connect), Check email settings. Everything else works without it.
5. **First quick win.** Drop your first contract here, or "Try a sample NDA" (copies `samples/` into the inbox, adds it
   and runs Triage NDA). The RunPanel shows the run, and Desk fills in. Go to Desk.

`desk/profile.md` (frontmatter fields) holds the answers, so agents read it too, and its `onboarding` field records
the step, so a reload resumes.

### Data (`suite.yaml`)

Dates are ISO text (`2026-12-31`); there's no date type. Every status is a `choice`.

| Collection | Key | Fields |
|---|---|---|
| `contracts` | `id` | title, counterparty, kind (nda, msa, saas, services, dpa, order form, employment, contractor, lease, license, partnership, other), side (customer, vendor, mutual, employer, licensee, licensor, other), status (new, extracted, in review, reviewed, negotiating, signed, active, expired, terminated, declined, draft), risk (low, medium, high, critical), value, currency, effective, end, term, autoRenew (toggle), renewalTerm, noticeDays, noticeBy, governingLaw, parties, tags, source (docx, pdf, template), file, summary (longText), issuesOpen, nda (standard, needs changes, escalate), matter, owner |
| `issues` | `id` | contract, clause (limitation of liability, indemnification, ip, confidentiality, termination, payment, data protection, warranties, governing law, assignment, non-solicit, non-compete, insurance, auto-renewal, other), severity (acceptable, negotiate, escalate), title, risk (longText: plain words), current (longText: their exact text), proposed (longText: our text), fallback (longText), rationale (the comment in Word), priority (must-have, should-have, nice-to-have), include (toggle, default true), status (open, accepted, rejected, resolved), placed (toggle: the redline found it) |
| `obligations` | `id` | contract, title, kind (notice, renewal, payment, delivery, reporting, insurance, audit, data return, other), due, recurs (none, monthly, quarterly, yearly), owner, status (upcoming, due soon, overdue, done, waived), source (longText: the clause) |
| `positions` | `clause` | title, standard (longText), acceptable (longText), escalate (longText), preferred (longText), fallback (longText), priority (must-have, should-have, nice-to-have), appliesTo |
| `requests` | `id` | title, requester, team, kind (contract review, nda, new contract, advice, compliance, dispute, other), priority (low, normal, high, urgent), due, status (new, triaged, in progress, waiting, done, declined), approval (not needed, pending, approved, rejected), approver, contract, matter, notes (longText) |
| `matters` | `id` | name, kind (commercial, employment, ip, privacy, dispute, corporate, regulatory), status (open, on hold, closed), client, owner, opened, nextStep |

**Bundle** `contracts`: `contracts/{id}`, primary `terms.md`, collection `contracts`, parts: `source.*` (the original),
`text.md` (by `add-contract`), `terms.md` (Key terms, by extraction), `review.md` (optional), `redline-*.docx`
(optional), `versions/**` (optional).

**Outputs:** `desk/**` (the profile), `compliance/**`, `requests/**`, `reminders/**`, `briefs/**`, `inbox/**`.

**Shipped files (not data, packed):** `playbook/default.json` and `playbook/README.md`, `templates/*.md` with
`templates/*.intake.json`, `checklists/*.md`, `samples/` (one sample NDA as DOCX), `skills/`, `scripts/`, `dashboard/`,
`third_party/`. The demo data (`data/`, `contracts/`, `compliance/`…) is for `dev` and screenshots only and never ships.

### Verbs

**Actions** (scripts, Node `.mjs` on the app's own Node; DOCX and PDF code vendored as two bundled files in
`lib/`):

| Action | What it does | Gate |
|---|---|---|
| `add-contract` | Takes a file in `inbox/` (or an upload the dashboard wrote there as base64), makes `contracts/<id>/` with the original, `text.md` (DOCX via docx-core, PDF via unpdf; a scanned PDF says it has no text), runs the quick no-LLM pass (dates, amounts, "governed by", auto-renewal and notice phrases, parties from the preamble) and upserts the row with status `new`. With `contract`, the file becomes the next version | – |
| `make-redline` | Applies the contract's included issues as tracked changes with Word comments to the original DOCX (a PDF is first rebuilt as a plain DOCX, said in the result); writes `redline-<n>.docx`; marks each issue `placed` or not; reports the ones it couldn't place | – |
| `compare-versions` | Compares two versions with docx-compare into `compare-<a>-<b>.docx` and a change list (`.json`) the Redlines page shows | – |
| `generate-draft` | Fills a template with the intake answers into `contracts/<id>/draft.md` and a DOCX; upserts the row as `draft` | – |
| `scan-deadlines` | Recomputes notice-by dates, moves obligations to due soon or overdue, writes `reminders/<date>.md` (the digest). Run daily by a schedule the user switches on | – |
| `send-email` | Sends an email with an optional attachment (a redline, a contract, the digest) over SMTP with vendored nodemailer | `send`: "Send the email to {to}" |
| `remove-contract` | Deletes a contract's folder, its issues and obligations rows and the row | `delete` |
| `check-email` | Quick: says which email settings are set (never their values) | – (quick) |

**Workflows** (the orchestrator with the suite's skills; no subagents, each sets its `tier`):

| Workflow | Inputs | Skill | Tier |
|---|---|---|---|
| `extract-terms` | contract | extract-terms | fast |
| `review-contract` | contract, side?, focus? | review-contract, legal-risk-assessment, redline-plan; then the `make-redline` action | strong |
| `triage-nda` | contract | triage-nda | standard |
| `prep-negotiation` | contract | meeting-briefing (adapted) | standard |
| `review-changes` | contract | review-contract on the counterparty's new version against our last redline | strong |
| `tailor-draft` | contract, changes | draft-from-template | standard |
| `draft-notice` | contract | draft-from-template (non-renewal or termination notice letter) | standard |
| `run-checklist` | checklist, document | compliance-check | standard |
| `triage-request` | request | legal-response | fast |
| `share-redline` | contract, to, note? | writes the cover email, then `send-email` (waits at its gate) | standard |
| `weekly-brief` | – | brief (adapted to local data) | standard |

**Skills** (`skills/`): `review-contract`, `triage-nda`, `legal-risk-assessment`, `compliance-check`, `legal-response`,
`meeting-briefing`, `brief`, `signature-request`, `vendor-check` (adapted from Anthropic's legal plugin: no questions,
side and context from inputs and `desk/profile.md`, the playbook from the `positions` collection, output files and rows
named), plus `extract-terms`, `redline-plan` and `draft-from-template` (new).

**Parameters** (`preferences.md`): negotiation style (balanced, firm, accommodating), comment style (plain English,
formal), review depth (key clauses, every clause).

**Keys** (all optional): `SMTP_HOST`, `SMTP_PORT`, `SMTP_FROM`, `SMTP_USER`, `SMTP_PASS` (the last two reserved to
`send-email`). No domains: the suite fetches nothing.

**Requirements:** none beyond the app. Notes: "Scanned PDFs without a text layer can't be read; OCR them first."

### The look

DESIGN.md's near-monochrome system. Severity uses only the status colours (escalate red dot, negotiate amber, acceptable
grey), never coloured cards. Key terms read as a quiet two-column grid; clause quotes in body text, not monospace.
Redline previews use the kit's `TextDiff` (grey, never red and green). Every analysis page ends with the one-line
"Information, not legal advice. Have a qualified lawyer check anything you rely on." in caption.

## Sources

| What | From | Licence | Used for |
|---|---|---|---|
| Legal skills | `anthropics/knowledge-work-plugins` `legal/` @ `0f94653` | Apache-2.0 | skills (adapted) |
| DOCX engine | `@usejunior/docx-core` and `@usejunior/docx-compare` 0.26.1 (`UseJunior/safe-docx` @ `0e0e119`) | Apache-2.0 | reading, tracked changes, comments, compare, generating drafts; bundled into `lib/docx.mjs` |
| Its dependencies | `jszip` 3.10.2 (MIT elected), `@xmldom/xmldom` 0.9.12 (MIT), `pako` 1.0.11 (MIT and Zlib), `lie`, `immediate`, `readable-stream`, `setimmediate`… (MIT, ISC) | as listed | inside the bundle |
| PDF text | `unpdf` 2.2.3 (with pdf.js, Apache-2.0) | MIT | `lib/pdf.mjs` |
| Email | `nodemailer` | MIT-0 | `send-email` |
| Templates | Bonterms Mutual NDA and PSA cover pages (CC0, via `open-agreements/open-agreements` @ `23577f5`); GitHub's Balanced Employee IP Agreement (`github/balanced-employee-ip-agreement` @ `47a1eaf`, CC0) | CC0-1.0 | template library, beside templates written for this suite |
| Not used | open-agreements' checklists, practice library and Common Paper forms (CC BY 4.0), YC (CC BY-ND), NVCA (non-redistributable); Anthropic's `skills/docx` (not open source) | – | – |

Every copied file gets its `THIRD_PARTY.md` entry and `third_party/<repo>/LICENSE` (and `NOTICE` for the Apache ones).

## Project layout (the dev kit's two levels)

```
legal-desk/                 developer files: PLAN, STATUS, DECISIONS, THIRD_PARTY, package.json, vendor/ (bundle build)
  suite/                    the AI Suite: suite.yaml, AGENTS.md (SOP), README.md, skills/, scripts/, lib/,
                            playbook/, templates/, checklists/, samples/, dashboard/, third_party/, test-sink/
                            dev-only data: data/, contracts/, compliance/, requests/, reminders/, desk/
```

`vendor/` installs the pinned npm packages with `--ignore-scripts` and bundles them with esbuild into
`suite/lib/docx.mjs` (about 1.1 MB) and `pdf.mjs` (about 1.7 MB); every file under the 5 MB pack limit.

## Tasks

Phase 2 (once the dev kit is READY):

1. `dashagent new` the project; move this plan's files in; `git init` already done.
2. Vendor: `vendor/` build, both bundles, their licences; THIRD_PARTY entries.
3. `suite.yaml`: collections, bundle, outputs, actions, workflows, keys, parameters; `dashagent validate` green.
4. Scripts: `add-contract` (+ the quick extraction), `make-redline`, `compare-versions`, `generate-draft`,
   `scan-deadlines`, `send-email`, `remove-contract`, `check-email`; each run with `dashagent run` on fixtures.
5. Skills: copy and adapt the nine from Anthropic; write `extract-terms`, `redline-plan`, `draft-from-template`;
   `AGENTS.md` SOP.
6. Content: `playbook/default.json` (12 clause types), 7 templates (mutual NDA, one-way NDA, consulting agreement,
   SaaS order form, contractor agreement, non-renewal notice, termination notice) plus the CC0 ones, 5 checklists
   (privacy policy EU/UK, privacy notice California, DPA Article 28, vendor security basics, website terms), the
   sample NDA.
7. Demo data: a synthetic company ("Harbor & Pine Coffee Co.") with 12 contracts (DOCX and PDF), issues, obligations,
   requests, matters, two checks; generated by `vendor/demo.mjs`.
8. Dashboard: App, the 10 pages plus Activity and Settings, the onboarding, shared components (Status, Severity,
   KeyTerms, Waiting, DropZone, Disclaimer).
9. Fake SMTP sink in `test-sink/` on 127.0.0.1:9640.
10. Screenshots of every page and the onboarding, light and dark, at 1024, 1280 and 1920; review against DESIGN.md;
    `break-ui` on the Contracts, Review and Renewals tables.
11. Test instance import (`DASHAGENT_TEST_INSTANCE=1`, data under `.test\`): Setup and Connect show only real
    blockers; the onboarding works.
12. One real end-to-end run with Codex or OpenCode: Triage NDA on the sample, then Email redline to the fake sink; the
    send gate holds until approved.
13. README (what it is, setup, keys, costs, not legal advice), THIRD_PARTY complete, `dashagent pack`, final report.

## What shipped (2026-12-02), against the tasks above

All 13 tasks are done, with these differences from the plan:

- **Content (task 6):** the playbook has 15 positions (the 14 clause types plus NDAs). There are 8 templates:
  - written for the suite: mutual NDA, one-way NDA, services agreement (which covers the consulting and contractor
    cases), DPA, notice of non-renewal and notice of termination;
  - CC0: the Bonterms Mutual NDA cover page and GitHub's employee IP agreement.

  A SaaS order form template was dropped; the services agreement and DPA cover the common needs. There are 5
  checklists.
- **Workflows:** 15. Three were added to the table above: `read-new` (read every new contract), `send-for-signature`
  (the signature-request skill's home) and `vendor-check` (counterparty overview). The daily deadline check is an
  action schedule on `scan-deadlines`, not a workflow.
- **Actions:** 8, as planned. `add-contract` gained an optional `id` input, so a dropped NDA can go straight to triage.
- **Layout:** the helper libraries live in `suite/lib/` rather than `suite/scripts/lib/`, so the import review doesn't
  list them as scripts without an action.
- **Checks (task 10):** the `impeccable` and `break-ui` skills weren't run as skills. The pages were checked by hand
  against DESIGN.md from screenshots, and against the dev kit's worst-case data (`--data worst`), which found and fixed
  overflowing tag chips, table cells and row buttons.
- **End to end (task 12):** run with Codex in the test app; see STATUS.md for exactly what was and wasn't proven.
