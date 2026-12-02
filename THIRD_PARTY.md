# Third-party code and content in Legal Desk

Legal Desk is Apache-2.0. Everything below is copied, adapted or bundled from permissive sources. The licence texts
are in `third_party/<name>/`, and all of them together ship inside the suite as `suite/THIRD_PARTY_LICENSES.md`
(written by `vendor/licenses.mjs`). Clones used for reading are in `..\_sources\legal-desk\`; nothing was run from
them.

## Copied and adapted

| What in the suite | Source | Commit or version | Licence | Copyright | What changed |
|---|---|---|---|---|---|
| `suite/skills/review-contract`, `triage-nda`, `legal-risk-assessment`, `compliance-check`, `legal-response`, `meeting-briefing`, `brief`, `signature-request`, `vendor-check` (each `SKILL.md`) | <https://github.com/anthropics/knowledge-work-plugins> `legal/skills/` | `0f9465302d18cc503f46846404d270678dc2e971` | Apache-2.0 | Anthropic, PBC | Each has a new "In Legal Desk" section at the top (no questions to the user, the playbook from the `positions` collection, no connectors, the files and rows it writes, a "not legal advice" line); the original text follows unchanged. Added by `vendor/adapt-skills.mjs`. |
| `suite/checklists/dpa-gdpr-article-28.md` | the DPA review checklist in the same repo's `legal/skills/compliance-check/SKILL.md` | same commit | Apache-2.0 | Anthropic, PBC | Reworded as numbered items (D1–D24), grouped, with a jurisdiction label and date; three practical items added. |
| `suite/templates/dpa.md` | follows the Article 28(3) list in the same skill | same commit | Apache-2.0 | Anthropic, PBC | A new plain-English addendum written around that list. |
| `suite/templates/employee-ip-agreement.md` | <https://github.com/github/balanced-employee-ip-agreement> `Balanced_Employee_IP_Agreement.md` | `47a1eaf847379cb99006ce34cd92c71dd93ec35c` | CC0-1.0 | GitHub, Inc. (dedicated to the public domain) | `[COMPANY NAME]` and `[State of Incorporation]` became intake fields; frontmatter and a signature block added; version number removed from the heading. |
| `suite/templates/bonterms-mutual-nda.md` | Bonterms Mutual NDA cover page example (<https://bonterms.com/resources/mutual-nda-cover-page-example>, whose footer says "Made available under CC0 1.0", checked 2026-12-02), via <https://github.com/open-agreements/open-agreements> `templates/bonterms-cc0-1.0/bonterms-mutual-nda/template.docx` | open-agreements `23577f5d674eb706d1b9514ff624f8c56daca49d` | CC0-1.0 | Bonterms (dedicated to the public domain) | The cover page's text, converted to Markdown with intake fields. The Mutual NDA's standard terms (CC BY 4.0) are not copied: the cover page incorporates them by reference to their URL, as the original does. |

## Bundled libraries (built by `vendor/build.mjs` with esbuild, minified, licence comments kept)

| Bundle | Package | Version | Licence | Copyright |
|---|---|---|---|---|
| `lib/docx.mjs` | `@usejunior/docx-core` (<https://github.com/UseJunior/safe-docx>, read at `0e0e119140f8b15a923410b214327d4a8462815d`) | 0.26.1 | Apache-2.0 (with NOTICE) | OM Innovation AI Inc. ("UseJunior") |
| | `@usejunior/docx-compare` | 0.26.1 | Apache-2.0 (with NOTICE) | OM Innovation AI Inc. ("UseJunior") |
| | `jszip` | 3.10.2 | MIT, elected from "MIT or GPL-3.0" | Stuart Knightley and contributors |
| | `pako` | 1.0.11 | MIT and Zlib (Zlib allowed by SUITE-RULES, 2026-12-01) | Vitaly Puzrin, Andrei Tuputcyn; Jean-loup Gailly and Mark Adler |
| | `@xmldom/xmldom` | 0.9.12 | MIT | xmldom contributors |
| | `lie` 3.3.0, `immediate` 3.0.6, `readable-stream` 2.3.8, `setimmediate` 1.0.5, `core-util-is` 1.0.3, `isarray` 1.0.0, `process-nextick-args` 2.0.1, `safe-buffer` 5.1.2, `string_decoder` 1.1.1, `util-deprecate` 1.0.2 | as listed | MIT | their authors |
| | `inherits` | 2.0.4 | ISC | Isaac Z. Schlueter |
| `lib/pdf.mjs` | `unpdf` | 2.2.3 | MIT | Johann Schopplich |
| | pdf.js (inside unpdf), with its JBIG2 (PDFium) and OpenJPEG decoders | as shipped by unpdf 2.2.3 | Apache-2.0; BSD-3-Clause; BSD-2-Clause | Mozilla Foundation; The PDFium Authors; OpenJPEG contributors |
| `lib/mail.mjs` | `nodemailer` | 10.6.2 | MIT-0 | Andris Reinman |

Nothing in the bundles was modified. They make no network requests except nodemailer's SMTP connection in
`send-email`, which runs only after its `send` gate is approved.

## Used to build, not shipped

| Tool | Version | Licence | Use |
|---|---|---|---|
| `esbuild` | 0.25.0 | MIT | bundling `lib/*.mjs` |
| `pdf-lib` (with `@pdf-lib/standard-fonts`, Adobe Core14 AFM metrics: notice allowed by SUITE-RULES) | 1.17.1 | MIT | writing the demo PDFs in `vendor/pdf.mjs`; demo data never ships |
| `dashagent` CLI | 0.1.0 | Apache-2.0 | the dev kit |

## Considered and not used

- open-agreements' `checklists/`, `legal-practice-library/`, practice guides and Common Paper forms: CC BY 4.0, not on the
  allowed list. YC forms (CC BY-ND 4.0) and NVCA forms (not redistributable) likewise.
- Anthropic's `anthropics/skills` `docx` skill: not open source.
- python-redlines (bundles a .NET binary), SuperDoc (AGPL-3.0), Docassemble (MIT, but a server, not a library we need).

All templates and checklists not listed above, the default playbook, the scripts, the dashboard and the demo data are
written for Legal Desk (Apache-2.0).
