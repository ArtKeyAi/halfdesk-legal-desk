# Status

**Phase 2 done, Phase 3 partly done, 2026-12-01 ~22:00 UTC (stopped at the usage limit).**

**Done:**
- `validate` is green (types, build, styles).
- `legal-desk-1.0.0.dsuite` is packed: 74 files, 1.2 MB, with no demo data.
- **Suite:** 6 collections, a contracts bundle, 9 actions (`send` and `delete` gated), 16 workflows.
- **Scripts:** 8, tested on DOCX and PDF, including real tracked-changes redlines with Word comments, version
  compare, and an SMTP send to the fake sink.
- **Content:** 12 skills, the default playbook, 8 templates, 5 checklists, a synthetic demo company.
- **Dashboard:** 12 pages and the onboarding.
- **Screenshots** (in `screenshots/`): every page at 1280 light on demo data; Desk, Review and Contracts dark;
  1024 and 1920; worst-case data on the main tables; the onboarding's welcome step. Fixes from them are in.
- **Docs:** `README.md`, `THIRD_PARTY.md`, `third_party/`, `suite/THIRD_PARTY_LICENSES.md`.

**Left (Phase 3):**
1. **Test-instance import.** Take `suites\_app\LOCK` (SEO Studio held it at 21:14Z), start the instance on port 9642,
   import `suite\` and check that Setup and Connect show no blockers.
2. **Onboarding in the app.** Click through steps 2–5; the dev page's frame doesn't render in the built-in browser.
   The DevTools helper is `cdp.mjs` in the session scratchpad. It's simple to rewrite if lost.
3. **One real agent run.** "Try a sample NDA" → Triage NDA, then Email redline with the SMTP keys pointed at
   `node test-sink/smtp-sink.mjs 9640`. Check that the send gate waits; don't approve it yourself.
4. Stop the instance, delete the lock and the `Dashagent-legal-desk-test` keychain entries, then send the final
   report to the orchestrator.

**Blockers:** none.

## App issues

- **Kit: `proposeSchedule` can't propose an action schedule.** The protocol's `schedules.propose` accepts
  `{ kind: 'action', name, inputs }`, and AUTHORING.md shows it, but the SDK wrapper only types and forwards
  `target.workflow`. Workaround: the `deadline-check` workflow. Reported to the orchestrator.
- **Kit: a `WorkflowButton` in a `sticky` table column shows only its play icon.** The sticky cell is sized to its
  content, ignores `width`, and the label span collapses. Workaround: wrap the button in a span with a `minWidth`.
  Reported.
- **Dev kit: the "empty" data mode keeps files.** A suite whose first run depends on a file (here `desk/profile.md`)
  can't show its onboarding in `--data empty`; I moved the file aside to screenshot it.
