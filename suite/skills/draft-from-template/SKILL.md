---
name: draft-from-template
description: Draft or adjust a contract or notice in Legal Desk from its template library, keeping to the playbook. Use for "Tailor draft" (adjusting a generated draft to the deal) and "Draft notice" (non-renewal or termination letters).
---

# Draft from a template

> Information, not legal advice. Every draft is a first draft for a qualified lawyer to check before anyone signs.

## Where things are

- **Templates:** `templates/<id>.md` (frontmatter: title, kind, jurisdiction, source, licence; the body uses
  `{{field}}` and `{{#if field}}…{{/if}}`), with their questions in `templates/<id>.intake.json`.
- **A generated draft:** `contracts/<id>/draft.md`, and the answers it was filled with in `contracts/<id>/intake.json`.
- **The playbook:** the `positions` collection. **The organisation:** `desk/profile.md` (legal name, who signs) and About you; the governing law is in `preferences.md`.

## Tailor a draft (`tailor-draft`)

1. Read `contracts/<id>/draft.md` and the requested changes.
2. Edit `draft.md` in place: keep its frontmatter and its first line (the "not legal advice" note), keep the
   template's structure and defined terms, and change only what's asked. Fill any `[field]` left in brackets when the
   change gives you the value.
3. **Stay inside the playbook.** If a requested change goes past a position's "escalate when" (an uncapped liability
   for us, a non-compete), make it but add a line at the top of the body: `**Check before sending:** …`, naming the
   position it breaks.
4. Run the `generate-draft` action with `contract` set to the id (it renders `draft.md` to Word again).

## Draft a notice (`draft-notice`)

1. Read the contract's row and `contracts/<id>/terms.md`: the parties, the agreement's name and date, the notice
   clause and its address, the end of the current term and the notice-by date.
2. Fill `templates/notice-of-non-renewal.md` (or `notice-of-termination.md`) yourself: replace every `{{field}}`,
   resolve every `{{#if}}` block, and write the result to `contracts/<id>/notice-<kind>.md` with frontmatter `title`,
   `counterparty`, `kind`, `sendBy` (the notice-by date) and `date`, then the "not legal advice" line.
3. If the notice-by date has passed, say so in the first line of the body: the notice may be too late to stop this
   renewal.
4. Run the `generate-draft` action with `contract` set to the id and `file` set to `notice-<kind>.md`.

Never send a draft or notice yourself: emailing is the `send-email` action, which waits for the user's approval.
