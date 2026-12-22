# Decisions

*Made by the Legal Desk session without asking, as `SUITE-RULES.md` says. Newest last.*

1. **The DOCX engine is safe-docx's** (`@usejunior/docx-core` and `@usejunior/docx-compare`, Apache-2.0), bundled
   with esbuild into one file, `lib/docx.mjs`. A spike (2026-12-01) on a generated file and on a real Word
   file (the Bonterms PSA cover page: tables, split runs) wrote real `w:del`/`w:ins` revisions with anchored Word
   comments, passed docx-core's `validateDocument`, and reported unplaceable edits one by one. Its compare wrote
   tracked changes between two versions. Rejected: python-redlines (a .NET binary), Anthropic's `skills/docx` (not
   open source), SuperDoc (AGPL), the `docx` npm package (writes new documents only, so the counterparty's formatting
   would be lost).
2. **Scripts run on the app's own Node, with no install.** The app runs `.mjs` actions with its own Node and skips
   `node_modules`, so libraries are vendored as two bundled files (docx about 1.1 MB, PDF about 1.7 MB, both under the
   5 MB file limit). No Python, no uv, nothing for the user to install.
3. **The agent writes the legal reasoning; scripts write the OOXML.** A review writes `issues` rows, each with the
   counterparty's exact text and our replacement. `make-redline` places them as tracked changes. Edits it can't place
   (text not found, or found twice) are marked on their row and listed, never silently dropped.
4. **A PDF can still get a redline**, but as a rebuilt plain DOCX of its text (said in the result and the file name).
   Scanned PDFs without a text layer can't be read; the suite says so and doesn't do OCR.
5. **Files come in two ways.** The baseline is the `inbox/` folder (Open inbox folder, then Add). The extra is a drop
   zone on the page: the frame reads the file and writes it to `inbox/` as base64 text (the SDK writes text only, 5
   MB), and `add-contract` decodes it. If the drop zone doesn't work in the frame, the folder path still does.
6. **No subagents.** Each workflow is the orchestrator with skills, at a tier that fits: extraction `fast`, review
   `strong`. Fewer hand-offs, fewer turns, same result.
7. **The playbook is a collection (`positions`)** so it's edited on the page, not in a file. Pack drops data, so the
   default ships as `playbook/default.json` and the onboarding writes the rows (adjusted by its five dials) with
   `upsertRecord`.
8. **The profile is `desk/profile.md`** (frontmatter), written by the onboarding. `useSuite()` can't read setup
   answers, and agents read the file too. `setup:` stays empty, so Setup never blocks the first run.
9. **Only email leaves the machine**, through one `send`-gated action with the SMTP user and password reserved to it.
   No e-signature integration: "Signed" is set by the user with the signed copy added as a version. Reminders are the
   Desk and Renewals lists plus a daily `scan-deadlines` schedule the user switches on; emailing the digest is a
   `send`, so it waits for approval like any other email.
10. **Removing a contract is a `delete`-gated action**, not a bare file or row delete from the dashboard.
11. **Templates: our own text, plus CC0 forms.** CC BY 4.0 isn't on the allowed list, so Common Paper's forms and
    open-agreements' checklists and practice library are out. The Bonterms cover pages (CC0) and GitHub's Balanced
    Employee IP Agreement (CC0) are in, with attribution. The other templates and all checklists are written for this
    suite, in plain English, each labelled with its jurisdiction and the date it was checked.
12. **Anthropic's skills are adapted, not used as is.** They ask the user for context and look for `legal.local.md`.
    Here, side and context come from the inputs and `desk/profile.md`, the playbook from `positions`, and each skill
    names the files and rows it writes. They never ask questions.
13. **pako's licence** ("MIT AND Zlib", inside jszip) is allowed: the orchestrator answered yes on 2026-12-01 and
    added it to SUITE-RULES' "Later answers" for every suite. Its licence text goes in `third_party/pako/LICENSE` and
    it gets a `THIRD_PARTY.md` entry; nothing in it is changed (it's bundled as is).
14. **Dates are ISO text** (`YYYY-MM-DD`), since collections have no date type; the dashboard computes "days left"
    from them. A deadline's state is worked out from its date and today too (`dashboard/deadlines.ts`, with the same rule
    in `lib/desk.mjs` for scripts, since a dashboard can't import from `lib/`; a test keeps them alike). The stored
    status counts only for done and waived: `scan-deadlines` updates the others, but only when it runs.
15. **The drop zone names the contract when it must chain.** "Review this NDA" and the onboarding's sample add the file
    with an `id` input (new on `add-contract`), then start Triage NDA once the filing run completes. Other drops let
    the script name the contract from its counterparty.
16. **The onboarding's sample NDA ships as base64 text** (`samples/sample-nda.docx.b64`): a dashboard can only copy
    text files, and `add-contract` decodes `.b64` uploads anyway.
17. **The daily deadline check is an action schedule** (`scan-deadlines` with days 60, weekdays at 08:00), proposed from Renewals and switched on by the user in the app. No agent runs for it, so it costs nothing. (A one-step workflow stood in until the kit fixed action schedules on 2026-12-01.)
18. **Licence texts ship inside the suite** as `THIRD_PARTY_LICENSES.md`, because the bundles in `lib/` are
    redistributed with every `.dsuite`; `third_party/` at the top keeps the original files.
19. **Redlines and comparisons also write a short `.md` summary** beside the Word file, so the Redlines page can list
    them with their counts (documents have fields; JSON files don't) and agents can read what was placed.
20. **Comments in a redline carry only the rationale**, never our fallback or internal risk rating: the other side
    reads them.
21. **The setup chat replaces the Desk's onboarding (1.1.0, M11), superseding 7, 8, 15 and 16's "onboarding".**
    `profile: [business]` gives agents the company through About you. The onboarding's preferences are setup
    questions saved as parameters: the usual side, the governing law (typed: more places than eight buttons hold),
    the standard playbook's four numbers, the negotiation style and a link to the person's own playbook. Scripts read
    them from `preferences.md`, and a desk from before 1.1.0 still counts: while a preference is unset, its old field
    in `desk/profile.md` is used. `desk/profile.md` stays for what scripts need and About you doesn't give them (the
    legal name, who signs, the legal email, the currency), edited on Settings; the Desk says when the name is missing.
    The role question and the "not legal advice" checkbox are gone; the disclaimer stays on every page and document.
22. **The playbook comes from the standard one or the person's own.** Writing the standard playbook moved from the
    dashboard to the `seed-playbook` action, set to the preferences and never changing a position that exists, so the
    first result and the review and triage workflows can run it when `positions` is empty. The person's own playbook
    comes in as a file through the app's import (Import on Playbook) or as the link from the setup, and the
    `import-playbook` workflow turns it into positions; `read-document` makes a Word or PDF file readable for it.
23. **The first result is "Triage a sample NDA"** (the `try-sample` workflow): it seeds the playbook if needed, files
    the bundled sample from `samples/` (`add-contract` takes it there and leaves it in place) and triages it. It runs on
    the person's agent, on made-up data, and sends nothing. The Desk offers it again while there are no contracts.
24. **Email: Gmail or a mail server, from the catalog.** No feature needs a service except email, which needs either
    (`needs: [[gmail, smtp]]`, not recommended). Gmail sends through smtp.gmail.com with the address and an app
    password, the same nodemailer path as a mail server. `send-email` asks for Gmail without waiting and then waits
    for the mail server, since an action's `needs:` can't name alternatives. Neither has an MCP sign-in in the catalog.
    The keys take the catalog's names: `SMTP_PASS` → `SMTP_PASSWORD`, `SMTP_FROM` → `EMAIL_FROM` (`SMTP_HOST`,
    `SMTP_PORT` and `SMTP_USER` were already right). `SMTP_USER` is no longer reserved to `send-email`: the catalog
    marks it not secret, and a reserved key must be. The passwords stay reserved.
25. **The connection helper lives in `lib/`** (`lib/services.mjs`, the kit's file, and `lib/mailer.mjs`), not
    `scripts/lib/`, because the importer lists any code under `scripts/` as a script without an action.
