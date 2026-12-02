# Legal Desk

**Your in-house legal desk, on your own computer.** Legal Desk files your contracts and reads their terms, reviews
them against your own playbook, triages NDAs, writes tracked-changes redlines in Word, drafts from templates, keeps
every renewal and deadline on time, runs compliance checklists and tracks what the team asks of legal.

> **Information, not legal advice.** Legal Desk's reviews, redlines and drafts are a strong first pass, not the
> opinion of a lawyer. Have a qualified lawyer check anything you rely on, especially before you sign. Checklists say
> which jurisdiction they cover and when they were checked; laws change.

## What it does

| Page | What you do there |
|---|---|
| **Desk** | Your day: contracts to review, issues to escalate, what renews in 60 days, deadlines this week, and the main verbs. The first run walks you through setup. |
| **Contracts** | The repository. Drop DOCX or PDF files: each is filed with its text, and the parties, dates, value, term, renewal, notice period and governing law are read at once. Search, filter by type, status and risk, tag. A contract opens with its key terms, clauses, issues, documents and versions. |
| **Review** | Each finding against your playbook: the risk in plain words, their text against ours, the fallback, the comment the other side will see. Choose what goes in the redline, then **Make redline**. |
| **NDAs** | A fast verdict per NDA, dropped as a file or pasted as text: standard, needs changes, or escalate, with exactly what to change. |
| **Redlines** | Word files with real tracked changes and a comment on each change, built in the counterparty's own document; comparisons of the other side's versions. |
| **Drafting** | Templates (mutual and one-way NDA, services agreement, DPA, employee IP agreement, Bonterms NDA, notices of non-renewal and termination) with a guided intake that drafts a first version in Word. |
| **Renewals** | What renews or ends in 30, 60 or 90 days, by the last day to give notice; every dated obligation; a weekday-morning deadline check. |
| **Compliance** | Checklists labelled by jurisdiction: privacy policy (GDPR), privacy notice (California), DPA (GDPR Article 28), vendor security, website terms. |
| **Requests** | The team's requests with priority, status and approvals, grouped by matter. Open one to change any of it by hand. |
| **Playbook** | Your standard position, acceptable range, escalation point, preferred and fallback wording for 15 clause types. |

## Your contracts stay here

Contracts live in this suite's folder on your computer. Only the AI agent you choose in Halfdesk reads them, when
you start a review. Nothing leaves your computer except an email you approve: **every email (a redline, a contract
for signature, the deadline digest) waits at a `send` approval**, and removing a contract waits at a `delete`
approval. The scripts that read Word and PDF files, write redlines and compare versions run locally with no network.

## Setup

1. Import the suite in Halfdesk. There are no required keys or tools.
2. Open it: the Desk's first run asks for your organisation, sets up your playbook with five quick questions, and
   offers a sample NDA so you see a verdict and a redline in a minute.
3. Drop your contracts on the Desk or Contracts (or put them in the `inbox/` folder and add them).

## Keys (all optional)

Only for emailing from the desk. Add them in More → Connect, at the top of the suite's window:

| Key | What |
|---|---|
| `SMTP_HOST`, `SMTP_PORT` | Your outgoing mail server, such as `smtp.fastmail.com` and `587` (or `465` for TLS). |
| `SMTP_FROM` | The address emails come from. |
| `SMTP_USER`, `SMTP_PASS` | The mail login. Only the `send-email` action ever gets them, after you approve the email. |

## Costs

No paid APIs. Reviews, triage, drafting and checks run on the AI agent you already use, so they cost what that agent
costs per run: key-term reading and request triage use the fast tier, reviews the strong tier. Filing contracts,
redlines, comparisons, drafts from templates and the deadline check are scripts and cost nothing.

## Good to know

- Word (`.docx`) and PDF files are supported, plus Markdown and text. Old `.doc` files: save them as `.docx` first.
- Scanned PDFs without a text layer can't be read; run them through OCR first.
- A PDF can still get a redline: it's rebuilt as a plain Word file from its text, and the redline says so.
- If the other side's text can't be found word for word, that change is listed as "make by hand" rather than dropped.
- Dates are stored as `YYYY-MM-DD`.

Third-party code and content, with their licences: `THIRD_PARTY_LICENSES.md`.
