# Status

**1.1.2, deadlines and Renewals, 2026-12-23.** Overdue, due soon and upcoming come from the date and today everywhere
(`78f337d`), so a missed deadline never reads "Due soon". Renewals no longer crashes when it opens before the profile
has loaded: it called `useProfile()` a second time only once a currency was there, which changed the order of React's
hooks. It was in 1.1.1 too. Checked: 21 tests pass, `validate` clean, and Renewals opened directly four times on the dev
page with no error.

**1.1.1, fixes before app 0.1.4, 2026-12-14.** The quick read's governing law stops at the place: the pattern let
a full stop into the name and ran over the paragraph's end, giving "Delaware. Acme Robotics" on the sample NDA. It now
reads one paragraph at a time, a full stop ends the name, and joined names stay whole ("England and Wales", "District
of Columbia"). And `text.md` writes a typed clause number once: docx-core 0.26 turns a paragraph that starts with a
typed number ("7. Governing Law. …") into a list item and writes the number twice ("- 7. 7."), so `readDocument`
turns those back into paragraphs. New `test/read.test.mjs`: the sample NDA, a synthetic supply agreement (Section
2.1, (a), 3), 12.4, a law clause with no full stop before a capitals line) and five law phrasings. The demo
contracts' `text.md` (data, not packed) still has the old doubled numbers until `node vendor/demo.mjs` runs again.
`validate` (app kit) clean, typecheck clean, 15 tests pass.

**1.1.0, the new setup format (M11), 2026-12-10.** Setup happens in Halfdesk's setup chat: `suite.yaml` declares the
profile (business), five features (review, NDAs, renewals, drafting, and optional email → Gmail or a mail server, by
key), eight questions (side, governing law, the playbook's four numbers, negotiation, a playbook link) and a first
result, Triage a sample NDA. The Desk's onboarding is gone: the Desk has `<SetupChecklist/>`, Settings opens the setup
for email and keeps the organisation's legal name and signatory, and Playbook starts from the standard playbook (the new
`seed-playbook` action) or imports your own (a file through the app's import, or the link, via `import-playbook`).
Scripts reach Gmail or the mail server through `lib/services.mjs`; the keys use the catalog's names. `validate` clean,
typecheck clean, 12 tests pass, Desk and Playbook screenshots in `screenshots/m11/`. Not yet checked in the app.

**Done, 2026-12-02 ~02:10 UTC.** Phases 1 to 3 are complete:
- **Checks:** `validate` is green (types, build, styles) on the latest CLI (`31d2…`).
- **Package:** `legal-desk-1.0.0.dsuite` is packed (74 files, 1.2 MB, no demo data).
- **Docs:** `README.md`, `THIRD_PARTY.md`, `third_party/` and `suite/THIRD_PARTY_LICENSES.md` are written.
- **Screenshots** are in `screenshots/`, all without errors:
  - `final/` is the final code: all 12 pages at 1024 dark, at 1920 light and at 1280 on empty data, plus Requests,
    Compliance, Drafting and Renewals at 1280 light;
  - the 1280 light demo set, the worst-data runs and the onboarding welcome step are at the top level;
  - `app/` holds the test app's own screens.
- **Screenshots looked at:**
  - every page at 1280 light demo;
  - Desk, Contracts and Review dark at 1280;
  - Desk, Contracts and Review at 1024; Desk and Renewals at 1920;
  - Contracts, Review, Renewals and Requests on worst data;
  - from `final/`: Requests, Drafting, Renewals, Compliance and NDAs at 1024 dark, Review at 1920 and Contracts on
    empty data;
  - in the app, onboarding steps 1 to 5.

  The rest of `final/` was captured without errors but not opened.

**Test-app import (build `c92de75`).** The import review was clean: 8 scripts, all of them actions, and 5 optional
keys. Nothing was undeclared once the helper libraries moved to `lib/`. It opened straight to the dashboard on its
demo data with no Setup blockers. The onboarding worked end to end: Run the setup again, then all 5 steps, the quick
Check email settings, and Try a sample NDA filing the file and starting Triage NDA.

**Real agent runs (Codex).**
- **Triage NDA on the sample (Manual mode).** The first run stopped: the SOP said "don't run commands", and Codex
  reads files through its shell. The SOP now allows read-only reads.
- **The retry** waited on a permission request for a read-only `Get-Content` of the suite's own files. I didn't
  answer it: my permission classifier blocked approving an agent's request, and I didn't work around that.
- **Email redline on the Northwind NDA (Auto mode).** Codex ran without asking, wrote the cover note and stopped at the
  `send` gate ("Send the email and its attachment outside your computer"). The gate showed as "Ready to send" on Review
  with the waiting dot on Review in the sidebar. It was not approved. Nothing was sent (no `outbox/`), and the app log
  had 0 errors.
- The instance is stopped. I stored no keys, so there are no keychain entries to remove.

**Not tested** (the test app was taken by Sales Desk when I could do a second session):
- A clean first run from the packed `.dsuite`. The folder import carried the demo data and a profile, so the
  onboarding was tested through "Run the setup again", not on an empty folder.
- A completed agent review or NDA triage in the app, so the agent's issues rows and its redline in the app are
  untested. The scripts' redlines are tested on DOCX and PDF, and the triage skill path is the same as review.
- A real SMTP send from the app. Approving a gate is the user's call; the script itself sent to the fake sink in
  Phase 2.
- The drop zone reading a dropped or chosen file, and the inbox folder's Add button, in the app. Add contract itself was
  tested in the app through the sample (the dashboard writes the file, then runs the action) and on DOCX and PDF in dev.

**Blockers:** none.

## App issues

- **Kit: `proposeSchedule` couldn't propose an action schedule.** Fixed on `main` (`5566454`); Legal Desk now proposes
  the `scan-deadlines` action directly.
- **Kit: a `WorkflowButton` in a `sticky` table column showed only its play icon.** Fixed in `c92de75`; the minWidth
  wrappers stay, and they're harmless.
- **Dev kit: the "empty" data mode keeps files.** A suite whose first run depends on a file (here `desk/profile.md`)
  can't show its onboarding in `--data empty`.
- **Importer: any code under `scripts/` is listed as a "script without an action"**, helper modules included.
  Workaround: helpers live in `lib/`. It's worth a note in AUTHORING or REFERENCE.
- **App: no way to stop a running workflow from the dashboard's run panel or the Agents panel.** The run panel and
  History list it, but I found no Stop.
- **SOP guidance for Codex:** a suite that says "don't run commands" leaves Codex unable to read files. The template's
  and examples' SOPs say the same, so it's worth a line in AUTHORING.
