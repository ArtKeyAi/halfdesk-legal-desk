---
name: extract-terms
description: Read a contract in Legal Desk and record its key terms (parties, dates, value, term, renewal, notice, governing law), its key clauses and its obligations. Use for "Read key terms" and before any review of a contract that has no terms.md yet.
---

# Extract terms

> Information, not legal advice: you're recording what the contract says, not judging it.

## Input

`contract`: the id. Read `contracts/<id>/text.md` (the whole text), the contract's row in `contracts`, and the
quick read in `contracts/<id>/terms.md` if it has `quick: true` (found by patterns: check each value, don't trust it).
About you and `desk/profile.md` say which party is us.

## Find

- **Title** as the contract names itself, **type** (`kind`: nda, msa, saas, services, dpa, order form, employment,
  contractor, lease, license, partnership, other) and **our side** (`side`).
- **Parties** (full legal names) and the **counterparty** (the party that isn't us).
- **Effective date**, **term**, **end** of the current term (work it out from the effective date and term when it
  isn't written), **auto-renewal** (yes or no), **renewal term**, **notice days** to stop a renewal (or to terminate,
  if there's no renewal), and **notice by** = end minus notice days.
- **Value**: the total or annual contract value and its currency (fees per year for subscriptions).
- **Governing law** (the place only, such as "Delaware" or "England and Wales").
- **Key clauses**, quoted exactly, one or two sentences each: limitation of liability, indemnification, IP,
  confidentiality, termination, renewal, payment, data protection, assignment, non-solicit or non-compete, and anything
  unusual. Say "Not in the contract" when a clause is missing: that matters.
- **Obligations with dates**: notice dates, payments, deliveries, reports, insurance certificates, audits, data
  return at the end.

All dates are `YYYY-MM-DD`. Leave a field empty rather than guess; say what's unclear in the summary.

## Write

1. **`contracts/<id>/terms.md`**, replacing the quick read. Frontmatter: `title`, `counterparty`, `kind`, `side`,
   `effective`, `end`, `autoRenew`, `noticeBy`, `governingLaw`, `value`, `currency`. Then:
   - `## In short`: three sentences on what the contract is and what matters most;
   - `## Key terms`: a two-column list (`- **Term:** 12 months, from 2026-03-01`);
   - `## Key clauses`: one `### <Clause>` per clause with the exact quote and its section number.
2. **The contract's row** (`records_upsert` on `contracts`): `title`, `counterparty`, `kind`, `side`, `parties`,
   `effective`, `end`, `term`, `autoRenew`, `renewalTerm`, `noticeDays`, `noticeBy`, `governingLaw`, `value`,
   `currency`, a two-sentence `summary`, and `status` extracted (keep a later status such as reviewed or signed).
3. **One `obligations` row per obligation with a date**, id `<contract>--<short-name>`: `contract`, `title` (what to
   do, in five words or fewer), `kind`, `due`, `recurs`, `status` upcoming, and `source` (the exact sentence). Always
   add the renewal notice date when the contract auto-renews: title "Notice of non-renewal", kind notice.

End with one line: the counterparty, the end date and the notice-by date.
