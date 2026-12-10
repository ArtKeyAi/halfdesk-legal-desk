---
name: signature-request
description: Prepare and route a document for e-signature — run a pre-signature checklist, configure signing order, and send for execution. Use when a contract is finalized and ready to sign, when verifying entity names, exhibits, and signature blocks before sending, or when setting up an envelope with sequential or parallel signers.
argument-hint: "<document or contract to send>"
---

## In Legal Desk (read this first: it overrides anything below)

Adapted for Legal Desk from Anthropic's `knowledge-work-plugins` legal plugin (Apache-2.0); see THIRD_PARTY.md.

- **Never ask the user anything.** The run's inputs, About you (the business), `preferences.md`, `desk/profile.md` (the organisation: legal name, who signs, legal email, currency) and the collections are your context. If something is missing, make a reasonable assumption, say so in what you write, and go on.
- **Local only.** Legal Desk has no connectors: skip every step below that mentions `~~` tools, a CLM, email, chat, calendars or cloud storage. Contracts are in `contracts/<id>/` (`text.md` is the full text, `terms.md` the key terms).
- **The playbook is the `positions` collection** (`records_list` on `positions`): one row per clause type with `standard`, `acceptable`, `escalate`, `preferred` and `fallback`. There is no `legal.local.md`. If `positions` is empty, run the `seed-playbook` action (the standard playbook, set to the preferences) and say the review used the default playbook.
- **Preferences** are in `preferences.md`: the usual side (customer, vendor, both), governing law, the standard playbook's numbers, negotiation style (balanced, firm, accommodating), comment style (plain English, formal), review depth (key clauses, every clause). A desk set up before 1.1.0 may have the side and the law only in `desk/profile.md`.
- **Information, not legal advice.** Start every document you write with the line `> Information, not legal advice. Have a qualified lawyer check anything you rely on.`
- **Plain words.** Write for a busy business owner: short sentences, no Latin, the risk in one or two lines.
- There's no e-signature connector. In Legal Desk this skill is the **pre-signature check** before a contract is emailed for signature.
- **Write `contracts/<id>/signature-check.md`** with the checklist below, PASS or ISSUES FOUND, and what to fix.
- Only when it passes, and only when the workflow says so, run the `send-email` action with the final file attached. It waits for the user's approval: never send any other way. The user marks the contract signed once the signed copy is back.

---

# /signature-request -- E-Signature Routing

> If you see unfamiliar placeholders or need to check which tools are connected, see [CONNECTORS.md](../../CONNECTORS.md).

Prepare a document for electronic signature — verify completeness, set signing order, and route for execution.

**Important**: This command assists with legal workflows but does not provide legal advice. Verify documents are in final form before sending for signature.

## Usage

```
/signature-request $ARGUMENTS
```

Prepare for signature: @$1

## Workflow

### Step 1: Accept the Document

Accept the document in any format:
- **File upload**: PDF, DOCX
- **URL**: Link to a document in ~~cloud storage or ~~CLM
- **Reference**: "The Acme Corp MSA we finalized yesterday"

### Step 2: Pre-Signature Checklist

Before routing for signature, verify:

```markdown
## Pre-Signature Checklist

- [ ] Document is in final, agreed form (no open redlines)
- [ ] All exhibits and schedules are attached
- [ ] Correct legal entity names on signature blocks
- [ ] Dates are correct or left blank for execution date
- [ ] Signature blocks match the authorized signers
- [ ] Any required internal approvals have been obtained
- [ ] Document has been reviewed by appropriate counsel
```

### Step 3: Configure Signing

Gather signing details:
- **Signers**: Who needs to sign? (names, emails, titles)
- **Signing order**: Sequential or parallel?
- **Internal approval**: Does anyone need to approve before the counterparty signs?
- **CC recipients**: Who should receive a copy of the executed document?

### Step 4: Route for Signature

**If ~~e-signature is connected:**
- Create the signature envelope/request
- Set signing fields and order
- Add any required initials or date fields
- Send for signature

**If not connected:**
- Generate a signing instruction document
- Provide the document formatted for wet signature or manual e-sign
- List all signers with contact information

## Output

```markdown
## Signature Request: [Document Title]

### Document Details
- **Type**: [MSA / NDA / SOW / Amendment / etc.]
- **Parties**: [Party A] and [Party B]
- **Pages**: [X]

### Pre-Signature Check: [PASS / ISSUES FOUND]
[List any issues that need attention before sending]

### Signing Configuration
| Order | Signer | Email | Role |
|-------|--------|-------|------|
| 1 | [Name] | [email] | [Party A Authorized Signatory] |
| 2 | [Name] | [email] | [Party B Authorized Signatory] |

### CC Recipients
- [Name] — [email]

### Status
[Sent for signature / Ready to send / Issues to resolve first]

### Next Steps
- [What to expect after sending]
- [Expected turnaround time]
- [Follow-up if not signed within X days]
```

## Tips

1. **Check entity names carefully** — The most common signing error is incorrect legal entity names.
2. **Verify authority** — Make sure each signer is authorized to bind their organization.
3. **Keep a copy** — Executed copies should be filed in ~~cloud storage or ~~CLM immediately after execution.
