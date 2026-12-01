---
name: redline-plan
description: How to write each change in a contract review so Legal Desk's make-redline action can place it in the Word file as a tracked change with a comment. Use whenever you fill an issue's current and proposed text.
---

# Redline plan: changes the redline engine can place

Legal Desk turns each `issues` row into a tracked change in the contract's original Word file: it finds the row's
`current` text, replaces it with `proposed`, and attaches `rationale` as a Word comment. It only keeps the words that
differ as the tracked change, so a shared beginning or end stays untouched. It can't guess: if it can't find
`current` word for word, in exactly one place, the change isn't placed and the user has to make it by hand.

## Write `current` so it's found

- **Copy it from `contracts/<id>/text.md`, character for character.** Never paraphrase, fix typos or change quotes,
  dashes or capitals. (Curly versus straight quotes and extra spaces are tolerated; nothing else is.)
- **One paragraph only.** A quote that runs across two paragraphs or table cells is never found. Split it into two
  issues, or pick the sentence that matters.
- **Unique.** Quote enough words that the passage appears once in the whole contract: usually a full sentence. "30
  days" alone appears ten times; "within thirty (30) days after receipt of the invoice" appears once.
- **As short as that allows.** The sentence that holds the problem, not the whole clause.
- **No numbering or headings.** Leave out "12.3" or "Limitation of Liability." at the start: Word numbering isn't in
  the text.

## Write `proposed` as the full replacement

- `proposed` replaces all of `current`. Repeat the words you keep; change only what must change.
- **To delete** a sentence, set `proposed` to an empty string.
- **To add a clause that's missing** (no liability cap at all, no DPA reference), set `current` to the last sentence
  of the paragraph it belongs in, and `proposed` to that same sentence followed by the new text.
- Write it ready to sign: defined terms as the contract uses them ("Customer", "the Services"), no brackets or notes
  to self, no "[TBD]".

## `rationale`: the comment the other side reads

- One courteous, specific sentence in the comment style from `preferences.md`: "A three-month cap is below market
  for a 12-month subscription; we propose 12 months of fees." Never mention our fallback, our playbook's escalation
  points or internal risk ratings.

## Example

Their text in `text.md`:

> In no event shall Provider's aggregate liability exceed the fees paid by Customer in the three (3) months preceding the claim.

```json
{
  "id": "fernhill-msa--1",
  "contract": "fernhill-msa",
  "clause": "limitation of liability",
  "severity": "escalate",
  "title": "Liability cap of three months' fees",
  "risk": "If the service fails badly, the most you could recover is about $12,000, far less than the harm.",
  "current": "the fees paid by Customer in the three (3) months preceding the claim",
  "proposed": "the fees paid or payable by Customer in the twelve (12) months preceding the claim",
  "fallback": "The greater of 12 months of fees and USD 100,000.",
  "rationale": "A three-month cap is below market for an annual subscription; we propose 12 months of fees.",
  "priority": "must-have",
  "include": true,
  "status": "open"
}
```
