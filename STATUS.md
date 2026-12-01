# Status

**Phase 2 (build), nearly done, 2026-12-02 ~00:00.** Built with the dev kit and validate green (types, build,
styles): `suite.yaml` (6 collections, a contracts bundle, 9 actions with `send` and `delete` gates, 15 workflows), 8
tested scripts on vendored safe-docx (tracked-changes redlines with Word comments, version compare), unpdf and
nodemailer; 12 skills (9 adapted from Anthropic's legal plugin); default playbook, 8 templates, 5 checklists; a
synthetic demo company; the dashboard (Desk with onboarding, Contracts, Review, NDAs, Redlines, Drafting, Renewals,
Compliance, Requests, Playbook, Activity, Settings), screenshotted at 1280 light on demo data. Next: screenshots on
empty and worst data, dark, 1024 and 1920; README and THIRD_PARTY; a test-instance import; one end-to-end run with the
send gate; pack; final report. Blockers: none.

## App issues

- **Kit: `proposeSchedule` can't propose an action schedule.** The protocol's `schedules.propose` accepts
  `{ kind: 'action', name, inputs }`, and AUTHORING.md shows it, but the SDK wrapper's type only takes
  `target.workflow` and destructures `{ workflow, inputs, record }`, dropping `kind` and `name`. Workaround: a
  `deadline-check` workflow (fast tier) that runs the `scan-deadlines` action, proposed for weekday mornings.
- **Kit: a `WorkflowButton` in a `sticky` table column without a `width` shows only its play icon**: the label span
  (`max-w-60 truncate`) collapses to nothing because the sticky cell is sized to its content. Workaround: give such
  columns a width.
