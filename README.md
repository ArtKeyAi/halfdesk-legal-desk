# Legal Desk (project)

> An AI Suite for [Halfdesk](https://halfdesk.io), the free, open-source desktop app that turns your AI workflows into real
> apps for your business. [Suite page](https://halfdesk.io/suites/legal-desk) · [Download Halfdesk](https://halfdesk.io/download) ·
> [Halfdesk on GitHub](https://github.com/ArtKeyAi/halfdesk)

The AI Suite is in `suite/`: what it does, setup, keys and costs are in [suite/README.md](suite/README.md).

This folder holds what's needed to build it:

| Path | What |
|---|---|
| `suite/` | The AI Suite: what's validated, packed and imported. |
| `vendor/` | `build.mjs` bundles the npm libraries the scripts use into `suite/lib/`; `demo.mjs` rebuilds the synthetic demo data; `sample.mjs` the onboarding's sample NDA; `licenses.mjs` the licence files; `adapt-skills.mjs` adapted the copied skills. |
| `test/` | `npm test`: node tests for the quick read of a contract (`suite/lib/terms.mjs`), on synthetic fixtures. |
| `test-sink/smtp-sink.mjs` | A fake mail server on 127.0.0.1:9640 for testing the `send-email` gate. Saves messages, delivers nothing. |
| `PLAN.md`, `DECISIONS.md`, `STATUS.md` | The plan, the decisions made along the way, and where things stand. |
| `THIRD_PARTY.md`, `third_party/` | What was copied or bundled from where, and the licence texts. |

```sh
npm install                       # the halfdesk CLI
npx halfdesk validate            # check it the way the app will
npx halfdesk dev --port 9641     # the dashboard on demo, empty or worst data
cd vendor && npm install --ignore-scripts && node build.mjs && cd ..   # rebuild the bundles
node vendor/demo.mjs              # rebuild the demo data
npx halfdesk pack                # the .dsuite (no data, no keys)
```
