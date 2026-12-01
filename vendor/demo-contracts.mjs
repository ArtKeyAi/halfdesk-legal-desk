// The demo's synthetic contracts for Harbor & Pine Coffee Co., a made-up coffee roaster with three cafés.
// Every company, person and address here is invented. The texts are written for this demo.

export const company = 'Harbor & Pine Coffee Co.';

export const contracts = [
  {
    id: 'fernhill-analytics-msa',
    file: 'Fernhill MSA (signed).pdf',
    kind: 'pdf',
    text: `# MASTER SUBSCRIPTION AGREEMENT

This Master Subscription Agreement (the "Agreement") is entered into as of March 1, 2025 (the "Effective Date") by and between Fernhill Analytics, Inc., a Delaware corporation ("Provider"), and Harbor & Pine Coffee Co., an Oregon corporation ("Customer").

1. Services. Provider will make its retail analytics platform available to Customer as described in each Order Form. Provider may update the platform from time to time, provided it does not materially reduce its functionality.

2. Term and Renewal. The initial term of this Agreement is twenty-four (24) months from the Effective Date. This Agreement shall automatically renew for successive one (1) year periods unless either party gives at least sixty (60) days' prior written notice of non-renewal.

3. Fees. Customer shall pay USD 48,000 per year, invoiced annually in advance and payable within fifteen (15) days of the invoice date. Provider may increase the fees for any renewal term by giving notice at least thirty (30) days before the renewal.

4. Customer Data. Customer owns all data it uploads. Customer grants Provider a perpetual, irrevocable licence to use Customer Data in aggregated or de-identified form to improve and market Provider's products.

5. Confidentiality. Each party shall keep the other party's Confidential Information confidential for three (3) years after disclosure.

6. Warranties. THE SERVICES ARE PROVIDED "AS IS" AND PROVIDER DISCLAIMS ALL WARRANTIES, EXPRESS OR IMPLIED.

7. Limitation of Liability. In no event shall Provider's aggregate liability exceed the fees paid by Customer in the three (3) months preceding the claim. Neither party shall be liable for indirect or consequential damages.

8. Indemnification. Customer shall indemnify and hold harmless Provider from any and all claims arising from Customer's use of the Services.

9. Data Protection. The parties' Data Processing Addendum dated March 1, 2025 governs Provider's processing of personal data.

10. Governing Law. This Agreement is governed by the laws of the State of Delaware, without regard to its conflict of laws rules. The courts of New Castle County, Delaware have exclusive jurisdiction.`,
    row: { title: 'Master Subscription Agreement', counterparty: 'Fernhill Analytics, Inc.', kind: 'saas', side: 'customer', status: 'reviewed', risk: 'high', value: 48000, currency: 'USD', effective: '2025-03-01', end: '2027-02-28', term: '24 months', autoRenew: true, renewalTerm: '1 year', noticeDays: 60, noticeBy: '2026-12-30', governingLaw: 'Delaware', parties: 'Fernhill Analytics, Inc.; Harbor & Pine Coffee Co.', tags: 'software, analytics', owner: 'Dana Whitfield', matter: 'vendors-2026', summary: 'Retail analytics subscription at $48,000 a year, auto-renewing on 1 March unless notice arrives by 30 December. The liability cap, the one-way indemnity and the data licence are well outside the playbook.' },
    issues: [
      { clause: 'limitation of liability', severity: 'escalate', priority: 'must-have', title: "Cap is three months' fees", current: "the fees paid by Customer in the three (3) months preceding the claim", proposed: 'the fees paid or payable by Customer in the twelve (12) months preceding the claim', fallback: 'The greater of 12 months of fees and USD 100,000.', risk: 'If the platform loses or leaks your data, the most you could recover is about $12,000, far less than the likely harm.', rationale: 'A three-month cap is below market for an annual subscription; we propose 12 months of fees, applied to both parties.' },
      { clause: 'indemnification', severity: 'escalate', priority: 'must-have', title: 'One-way, unlimited indemnity from us', current: "Customer shall indemnify and hold harmless Provider from any and all claims arising from Customer's use of the Services.", proposed: "Each party shall defend the other against third-party claims arising from its breach of applicable law, and Provider shall defend Customer against third-party claims that the Services infringe intellectual property rights.", fallback: 'Limit our indemnity to third-party claims caused by our breach of the Agreement, within the cap.', risk: 'You would pay for any claim connected with using the platform, even one the vendor caused, with no limit.', rationale: 'We propose mutual indemnities limited to third-party claims, with the usual IP infringement indemnity from Provider.' },
      { clause: 'data protection', severity: 'negotiate', priority: 'should-have', title: 'Perpetual licence to our data', current: "Customer grants Provider a perpetual, irrevocable licence to use Customer Data in aggregated or de-identified form to improve and market Provider's products.", proposed: "Customer grants Provider a licence, for the term of this Agreement, to use Customer Data in aggregated and de-identified form solely to improve the Services; Provider will not identify Customer or its customers.", fallback: 'Allow improvement use but remove "market" and "perpetual".', risk: 'Your sales data could be used to sell to competitors, forever, even after you leave.', rationale: 'We are comfortable with de-identified use to improve the Services, but not with a perpetual licence or marketing use.' },
      { clause: 'warranties', severity: 'negotiate', priority: 'should-have', title: 'No warranty on a paid service', current: 'THE SERVICES ARE PROVIDED "AS IS" AND PROVIDER DISCLAIMS ALL WARRANTIES, EXPRESS OR IMPLIED.', proposed: 'Provider warrants that the Services will perform materially as described in the Documentation. Except as stated in this Agreement, Provider disclaims all other warranties, express or implied.', fallback: 'A 90-day performance warranty with a refund remedy.', risk: 'If the platform simply does not work as sold, you would have no contractual remedy.', rationale: 'For a paid subscription we ask for a basic warranty that the Services perform as documented.' },
      { clause: 'auto-renewal', severity: 'acceptable', priority: 'nice-to-have', title: 'Renewal notice of 60 days', current: "at least sixty (60) days' prior written notice of non-renewal", proposed: "at least sixty (60) days' prior written notice of non-renewal", fallback: '', risk: 'Within the playbook, but the notice date (30 December) is close: put it in the calendar.', rationale: '', include: false },
    ],
    redline: true,
    review: { side: 'customer', risk: 'high' },
    obligations: [
      { key: 'notice', title: 'Notice of non-renewal', kind: 'notice', due: '2026-12-30', status: 'due soon', source: "This Agreement shall automatically renew for successive one (1) year periods unless either party gives at least sixty (60) days' prior written notice of non-renewal." },
      { key: 'fees', title: 'Annual subscription fee', kind: 'payment', due: '2027-03-01', recurs: 'yearly', status: 'upcoming', source: 'Customer shall pay USD 48,000 per year, invoiced annually in advance and payable within fifteen (15) days of the invoice date.' },
    ],
  },
  {
    id: 'northwind-logistics-nda',
    file: 'Northwind mutual NDA.docx',
    kind: 'docx',
    text: `# MUTUAL NON-DISCLOSURE AGREEMENT

This Mutual Non-Disclosure Agreement is made on November 18, 2026 between Northwind Logistics LLC, a Washington limited liability company, and Harbor & Pine Coffee Co., an Oregon corporation (each a "Party").

1. Purpose. The Parties wish to exchange information to evaluate a cold-chain delivery partnership for wholesale coffee (the "Purpose").

2. Confidential Information. "Confidential Information" means all information disclosed by a Party, whether or not marked confidential, including all information about the Party's business, customers and pricing.

3. Obligations. The receiving Party shall use Confidential Information only for the Purpose and shall not disclose it to any third party, including its professional advisers, without the disclosing Party's prior written consent.

4. Term. This Agreement remains in effect for five (5) years from its date, and the obligations in section 3 survive indefinitely.

5. Non-Solicitation. For a period of twenty-four (24) months, neither Party shall solicit, hire or engage any employee or customer of the other Party.

6. Remedies. The receiving Party shall pay liquidated damages of USD 50,000 for each breach of this Agreement.

7. Governing Law. This Agreement is governed by the laws of the State of Washington, and the courts of King County have exclusive jurisdiction.`,
    row: { title: 'Mutual Non-Disclosure Agreement', counterparty: 'Northwind Logistics LLC', kind: 'nda', side: 'mutual', status: 'reviewed', risk: 'high', nda: 'escalate', effective: '2026-11-18', term: '5 years', governingLaw: 'Washington', parties: 'Northwind Logistics LLC; Harbor & Pine Coffee Co.', tags: 'nda, logistics', owner: 'Dana Whitfield', matter: 'wholesale-expansion', summary: 'Escalate: a "mutual" NDA with a 24-month non-solicit covering customers, $50,000 liquidated damages and no carve-outs. Needs significant changes before signing.' },
    issues: [
      { clause: 'non-solicit', severity: 'escalate', priority: 'must-have', title: 'Non-solicit of staff and customers', current: 'For a period of twenty-four (24) months, neither Party shall solicit, hire or engage any employee or customer of the other Party.', proposed: '', fallback: 'A 12-month non-solicit of employees who worked on the discussions only, with general job adverts allowed.', risk: 'You could be barred from selling to any of their customers, or hiring anyone who ever worked there, for two years.', rationale: 'A non-solicitation covenant is not appropriate in an NDA for an initial evaluation; we propose removing it.' },
      { clause: 'other', severity: 'escalate', priority: 'must-have', title: 'Liquidated damages of $50,000', current: 'The receiving Party shall pay liquidated damages of USD 50,000 for each breach of this Agreement.', proposed: 'The disclosing Party may seek injunctive relief in addition to any other remedies available at law.', fallback: 'Delete the clause entirely.', risk: 'Any slip, even an accidental one, would cost $50,000 per breach, whatever the actual harm.', rationale: 'We propose the usual right to seek an injunction instead of fixed damages per breach.' },
      { clause: 'confidentiality', severity: 'negotiate', priority: 'should-have', title: 'No standard exclusions', current: 'means all information disclosed by a Party, whether or not marked confidential, including all information about the Party\'s business, customers and pricing.', proposed: 'means information disclosed by a Party that is marked confidential or that a reasonable person would understand to be confidential. It does not include information that is public, already known to the receiving Party, received lawfully from a third party, or independently developed.', fallback: 'Keep the broad definition but add the four standard exclusions.', risk: 'Even public information or things you already knew would be covered, so you could breach the NDA by accident.', rationale: 'We propose the standard definition and the four customary exclusions.' },
      { clause: 'confidentiality', severity: 'negotiate', priority: 'should-have', title: 'No disclosure to advisers', current: "and shall not disclose it to any third party, including its professional advisers, without the disclosing Party's prior written consent.", proposed: 'and may disclose it only to its employees, contractors and professional advisers who need to know it for the Purpose and are bound by duties of confidentiality.', fallback: 'Allow disclosure to lawyers and accountants only.', risk: 'You couldn\'t share the proposal with your own lawyer or accountant without asking first.', rationale: 'Each Party needs to be able to consult its advisers about the Purpose.' },
      { clause: 'term and termination', severity: 'negotiate', priority: 'should-have', title: 'Five years and obligations forever', current: 'This Agreement remains in effect for five (5) years from its date, and the obligations in section 3 survive indefinitely.', proposed: 'This Agreement remains in effect for two (2) years from its date, and the obligations in section 3 survive for two (2) years after each disclosure.', fallback: 'Three years, with trade secrets protected for as long as they remain secret.', risk: 'Obligations that never end are hard to manage and above the two-year standard.', rationale: 'We propose a two-year term, in line with the short evaluation period.' },
    ],
    redline: true,
    triage: { verdict: 'escalate', mutual: 'yes', term: '5 years' },
    obligations: [],
  },
  {
    id: 'brightline-packaging-msa',
    file: 'Brightline MSA v2 (their markup).docx',
    kind: 'docx',
    v1: `# MASTER SERVICES AGREEMENT

This Master Services Agreement is entered into as of September 15, 2026 by and between Brightline Packaging Co., a California corporation ("Supplier"), and Harbor & Pine Coffee Co., an Oregon corporation ("Customer").

1. Services. Supplier will design and supply compostable coffee bags and labels as set out in each Statement of Work.

2. Term. The initial term of this Agreement is twelve (12) months from its effective date. Customer may terminate this Agreement for convenience on thirty (30) days' written notice.

3. Fees. Customer shall pay the fees in each Statement of Work within thirty (30) days of a correct invoice. Fees are estimated at USD 64,000 for the first year.

4. Intellectual Property. Customer shall own all designs and artwork created specifically for Customer under this Agreement, upon payment.

5. Quality. Supplier warrants that all products will conform to the agreed specifications and be free from defects for ninety (90) days after delivery.

6. Limitation of Liability. Each party's total liability shall not exceed the fees paid or payable in the twelve (12) months preceding the claim.

7. Governing Law. This Agreement is governed by the laws of the State of Oregon.`,
    text: `# MASTER SERVICES AGREEMENT

This Master Services Agreement is entered into as of September 15, 2026 by and between Brightline Packaging Co., a California corporation ("Supplier"), and Harbor & Pine Coffee Co., an Oregon corporation ("Customer").

1. Services. Supplier will design and supply compostable coffee bags and labels as set out in each Statement of Work.

2. Term. The initial term of this Agreement is twelve (12) months from its effective date. Customer may terminate this Agreement for convenience on ninety (90) days' written notice, subject to payment of an early termination fee equal to the remaining minimum commitment.

3. Fees. Customer shall pay the fees in each Statement of Work within thirty (30) days of a correct invoice. Fees are estimated at USD 64,000 for the first year, with a minimum annual commitment of USD 50,000.

4. Intellectual Property. Supplier shall own all designs and artwork and grants Customer a non-exclusive licence to use them on Supplier-made packaging.

5. Quality. Supplier warrants that all products will conform to the agreed specifications and be free from defects for ninety (90) days after delivery.

6. Limitation of Liability. Each party's total liability shall not exceed the fees paid or payable in the twelve (12) months preceding the claim.

7. Governing Law. This Agreement is governed by the laws of the State of California.`,
    row: { title: 'Master Services Agreement', counterparty: 'Brightline Packaging Co.', kind: 'msa', side: 'customer', status: 'negotiating', risk: 'medium', value: 64000, currency: 'USD', effective: '2026-09-15', end: '2027-09-14', term: '12 months', autoRenew: false, noticeDays: 30, governingLaw: 'California', parties: 'Brightline Packaging Co.; Harbor & Pine Coffee Co.', tags: 'packaging, supplier', owner: 'Dana Whitfield', matter: 'packaging-2027', summary: 'Packaging design and supply, about $64,000 a year. Their second draft takes the artwork IP back, adds a $50,000 minimum commitment and an exit fee, and moves the governing law to California.' },
    issues: [
      { clause: 'ip', severity: 'escalate', priority: 'must-have', title: 'They now keep our artwork', current: 'Supplier shall own all designs and artwork and grants Customer a non-exclusive licence to use them on Supplier-made packaging.', proposed: 'Customer shall own all designs and artwork created specifically for Customer under this Agreement, upon payment.', fallback: 'Supplier owns the files but grants a perpetual, exclusive licence usable with any supplier.', risk: 'You would lose your own bag designs and could only use them while you buy from Brightline.', rationale: 'Our brand artwork must remain ours; we have restored the wording from our first draft.' },
      { clause: 'term and termination', severity: 'negotiate', priority: 'should-have', title: 'Exit fee and 90-day notice', current: "on ninety (90) days' written notice, subject to payment of an early termination fee equal to the remaining minimum commitment", proposed: "on thirty (30) days' written notice", fallback: '60 days\' notice and a fee capped at three months of the minimum.', risk: 'Leaving early would cost the rest of the year\'s minimum spend.', rationale: 'We need the flexibility to exit on 30 days\' notice, as in our first draft.' },
      { clause: 'governing law', severity: 'acceptable', priority: 'nice-to-have', title: 'California law instead of Oregon', current: 'This Agreement is governed by the laws of the State of California.', proposed: 'This Agreement is governed by the laws of the State of Oregon.', fallback: 'Accept California.', risk: 'Acceptable: a well-known commercial jurisdiction. A trade we can give.', rationale: 'We prefer Oregon law, where both teams work.', include: false },
    ],
    redline: true,
    review: { side: 'customer', risk: 'medium' },
    obligations: [{ key: 'insurance', title: 'Ask for insurance certificate', kind: 'insurance', due: '2026-12-15', status: 'due soon', source: 'Supplier shall maintain product liability insurance and provide a certificate on request.' }],
  },
  {
    id: 'cobalt-payments-services',
    file: 'Cobalt merchant services.pdf',
    kind: 'pdf',
    text: `# MERCHANT SERVICES AGREEMENT

This Merchant Services Agreement is made effective as of April 1, 2024 by and between Cobalt Payments Inc., a Delaware corporation ("Cobalt"), and Harbor & Pine Coffee Co. ("Merchant").

1. Services. Cobalt will provide card payment processing for Merchant's cafes and online store.

2. Term. The initial term of this Agreement is thirty-six (36) months. This Agreement shall automatically renew for successive one (1) year periods unless Merchant gives at least ninety (90) days' prior written notice of non-renewal.

3. Fees. Merchant shall pay the processing fees in Schedule A, estimated at USD 22,000 per year.

4. Governing Law. This Agreement is governed by the laws of the State of Delaware.`,
    row: { title: 'Merchant Services Agreement', counterparty: 'Cobalt Payments Inc.', kind: 'services', side: 'customer', status: 'active', risk: 'low', value: 22000, currency: 'USD', effective: '2024-04-01', end: '2027-03-31', term: '36 months', autoRenew: true, renewalTerm: '1 year', noticeDays: 90, noticeBy: '2026-12-31', governingLaw: 'Delaware', parties: 'Cobalt Payments Inc.; Harbor & Pine Coffee Co.', tags: 'payments', owner: 'Marco Lindqvist', matter: 'vendors-2026', summary: 'Card processing for the cafés and the online store. Renews for a year on 1 April unless notice arrives by 31 December.' },
    obligations: [{ key: 'notice', title: 'Notice of non-renewal', kind: 'notice', due: '2026-12-31', status: 'due soon', source: "unless Merchant gives at least ninety (90) days' prior written notice of non-renewal" }],
  },
  {
    id: 'greenleaf-properties-lease',
    file: 'Pearl District lease.pdf',
    kind: 'pdf',
    text: `# COMMERCIAL LEASE

This Commercial Lease is dated July 1, 2023 between Greenleaf Properties LLC ("Landlord") and Harbor & Pine Coffee Co. ("Tenant") for the premises at 1207 NW Glisan Street, Portland, Oregon.

1. Term. The term of this Lease is five (5) years, from July 1, 2023 through June 30, 2028.

2. Rent. Tenant shall pay base rent of USD 6,500 per month, increasing by three percent (3%) each July 1.

3. Renewal Option. Tenant may extend this Lease for one additional term of five (5) years by giving Landlord at least one hundred eighty (180) days' written notice before the end of the term.

4. Insurance. Tenant shall maintain commercial general liability insurance of at least USD 2,000,000 and deliver a certificate each year by July 1.

5. Governing Law. This Lease is governed by the laws of the State of Oregon.`,
    row: { title: 'Commercial Lease', counterparty: 'Greenleaf Properties LLC', kind: 'lease', side: 'other', status: 'active', risk: 'low', value: 78000, currency: 'USD', effective: '2023-07-01', end: '2028-06-30', term: '5 years', autoRenew: false, noticeDays: 180, noticeBy: '2028-01-02', governingLaw: 'Oregon', parties: 'Greenleaf Properties LLC; Harbor & Pine Coffee Co.', tags: 'lease, pearl district', owner: 'Marco Lindqvist', matter: 'premises', summary: 'The Pearl District café lease, $6,500 a month rising 3% a year, to June 2028 with one five-year option.' },
    obligations: [
      { key: 'insurance', title: 'Send insurance certificate', kind: 'insurance', due: '2027-07-01', recurs: 'yearly', status: 'upcoming', source: 'deliver a certificate each year by July 1' },
      { key: 'rent', title: 'Monthly rent', kind: 'payment', due: '2026-12-01', recurs: 'monthly', status: 'due soon', source: 'Tenant shall pay base rent of USD 6,500 per month' },
    ],
  },
  {
    id: 'fernhill-analytics-dpa',
    file: 'Fernhill DPA.docx',
    kind: 'docx',
    text: `# DATA PROCESSING ADDENDUM

This Data Processing Addendum forms part of the Master Subscription Agreement dated March 1, 2025 between Fernhill Analytics, Inc. ("Processor") and Harbor & Pine Coffee Co. ("Controller").

1. Processing. Processor processes the names, email addresses and purchase histories of Controller's customers to provide the analytics platform, for the term of the Agreement.

2. Instructions. Processor shall process personal data only on Controller's documented instructions.

3. Security. Processor shall implement appropriate technical and organisational measures, including encryption in transit and at rest.

4. Sub-processors. Controller gives general authorisation for Processor to engage sub-processors. Processor will maintain a list on its website.

5. Breach Notification. Processor shall notify Controller of a personal data breach within five (5) business days.

6. Deletion. On termination, Processor shall delete Controller's personal data within ninety (90) days.

7. Audits. Processor will provide its most recent SOC 2 Type II report on request.`,
    row: { title: 'Data Processing Addendum', counterparty: 'Fernhill Analytics, Inc.', kind: 'dpa', side: 'customer', status: 'signed', risk: 'medium', effective: '2025-03-01', end: '2027-02-28', governingLaw: 'Delaware', parties: 'Fernhill Analytics, Inc.; Harbor & Pine Coffee Co.', tags: 'privacy, dpa', owner: 'Dana Whitfield', matter: 'vendors-2026', summary: 'DPA for the analytics platform. No notice or objection right for new sub-processors, and breach notice in five business days is too slow for the 72-hour deadline.' },
    obligations: [],
  },
  {
    id: 'maple-rye-bakery-supply',
    file: 'Maple & Rye wholesale supply.docx',
    kind: 'docx',
    text: `# WHOLESALE SUPPLY AGREEMENT

This Wholesale Supply Agreement is entered into as of January 16, 2026 by and between Harbor & Pine Coffee Co., an Oregon corporation ("Supplier"), and Maple & Rye Bakery LLC, an Oregon limited liability company ("Buyer").

1. Supply. Supplier will roast and deliver whole-bean coffee to Buyer's two bakeries each week.

2. Term. The initial term of this Agreement is twelve (12) months. This Agreement shall automatically renew for successive twelve (12) month periods unless either party gives at least thirty (30) days' prior written notice of non-renewal.

3. Price. Buyer shall pay USD 3,000 per month, payable within thirty (30) days of each invoice.

4. Governing Law. This Agreement is governed by the laws of the State of Oregon.`,
    row: { title: 'Wholesale Supply Agreement', counterparty: 'Maple & Rye Bakery LLC', kind: 'other', side: 'vendor', status: 'active', risk: 'low', value: 36000, currency: 'USD', effective: '2026-01-16', end: '2027-01-15', term: '12 months', autoRenew: true, renewalTerm: '12 months', noticeDays: 30, noticeBy: '2026-12-16', governingLaw: 'Oregon', parties: 'Harbor & Pine Coffee Co.; Maple & Rye Bakery LLC', tags: 'wholesale, customer', owner: 'Priya Natarajan', matter: 'wholesale-expansion', summary: 'We supply two bakeries with coffee for $3,000 a month. Renews on 16 January; a price review needs notice by 16 December.' },
    obligations: [{ key: 'price-review', title: 'Decide on 2027 pricing', kind: 'notice', due: '2026-12-16', status: 'due soon', source: "unless either party gives at least thirty (30) days' prior written notice of non-renewal" }],
  },
  {
    id: 'quill-hr-order-form',
    file: 'Quill HR order form.pdf',
    kind: 'pdf',
    text: `# ORDER FORM

This Order Form is entered into as of December 1, 2026 between Quill HR, Inc. ("Quill") and Harbor & Pine Coffee Co. ("Customer") under Quill's online Terms of Service.

1. Subscription. Quill People Platform for up to 45 employees, including payroll and scheduling.

2. Term. The subscription term is twelve (12) months from the start date and renews automatically for successive twelve (12) month terms unless either party gives at least ninety (90) days' notice of non-renewal.

3. Fees. USD 9,720 per year, billed annually in advance. Quill may increase fees on renewal.

4. Terms. This Order Form is governed by Quill's Terms of Service, as updated from time to time, and the laws of the State of New York.`,
    row: { title: 'Order Form', counterparty: 'Quill HR, Inc.', kind: 'order form', side: 'customer', status: 'new', value: 9720, currency: 'USD', effective: '2026-12-01', end: '2027-11-30', term: '12 months', autoRenew: true, renewalTerm: '12 months', noticeDays: 90, noticeBy: '2027-09-01', governingLaw: 'New York', parties: 'Quill HR, Inc.; Harbor & Pine Coffee Co.', tags: 'software, hr', owner: 'Marco Lindqvist', matter: 'vendors-2026' },
    quickOnly: true,
    obligations: [],
  },
  {
    id: 'riverstone-ventures-nda',
    file: 'Riverstone one-way NDA.docx',
    kind: 'docx',
    text: `# CONFIDENTIALITY AGREEMENT

This Confidentiality Agreement is made on November 28, 2026 between Riverstone Ventures LP ("Riverstone") and Harbor & Pine Coffee Co. ("Company").

1. Purpose. Company will share financial and operating information so that Riverstone can evaluate a possible minority investment.

2. Confidentiality. Riverstone shall keep Company's Confidential Information confidential and use it only for the evaluation, and may share it with its partners and advisers who need to know it.

3. Exclusions. The obligations do not apply to information that is public, already known to Riverstone, received from a third party, or independently developed.

4. Term. These obligations last for two (2) years from the date of this Agreement.

5. Governing Law. This Agreement is governed by the laws of the State of Delaware.`,
    row: { title: 'Confidentiality Agreement', counterparty: 'Riverstone Ventures LP', kind: 'nda', side: 'other', status: 'new', effective: '2026-11-28', term: '2 years', governingLaw: 'Delaware', parties: 'Riverstone Ventures LP; Harbor & Pine Coffee Co.', tags: 'nda, investment', owner: 'Dana Whitfield', matter: 'series-seed' },
    quickOnly: true,
    obligations: [],
  },
  {
    id: 'petra-reyes-contractor',
    file: 'Petra Reyes contractor agreement.docx',
    kind: 'docx',
    text: `# INDEPENDENT CONTRACTOR AGREEMENT

This Independent Contractor Agreement is made as of July 1, 2026 between Harbor & Pine Coffee Co. ("Company") and Petra Reyes ("Contractor").

1. Services. Contractor will run the Company's wholesale sales programme in the Seattle area.

2. Term. This Agreement starts on July 1, 2026 and ends on December 31, 2026 unless extended in writing.

3. Fees. Company shall pay Contractor USD 7,500 per month, within fifteen (15) days of each invoice.

4. Intellectual Property. All materials Contractor creates for Company belong to Company on payment.

5. Governing Law. This Agreement is governed by the laws of the State of Oregon.`,
    row: { title: 'Independent Contractor Agreement', counterparty: 'Petra Reyes', kind: 'contractor', side: 'customer', status: 'active', risk: 'low', value: 45000, currency: 'USD', effective: '2026-07-01', end: '2026-12-31', term: '6 months', autoRenew: false, governingLaw: 'Oregon', parties: 'Harbor & Pine Coffee Co.; Petra Reyes', tags: 'contractor, sales', owner: 'Priya Natarajan', matter: 'wholesale-expansion', summary: 'Six-month wholesale sales contract in Seattle, $7,500 a month, ending 31 December unless extended in writing.' },
    obligations: [{ key: 'extend', title: 'Decide on extension', kind: 'renewal', due: '2026-12-15', status: 'due soon', source: 'ends on December 31, 2026 unless extended in writing' }],
  },
  {
    id: 'sunrise-equipment-maintenance',
    file: 'Sunrise espresso maintenance.pdf',
    kind: 'pdf',
    text: `# EQUIPMENT MAINTENANCE AGREEMENT

This Equipment Maintenance Agreement is effective as of October 1, 2024 between Sunrise Roasting Equipment Co. ("Provider") and Harbor & Pine Coffee Co. ("Customer").

1. Services. Provider will service the roaster and six espresso machines quarterly and respond to breakdowns within one business day.

2. Term. The term of this Agreement is twelve (12) months and it shall not renew automatically.

3. Fees. Customer shall pay USD 1,150 per month.

4. Governing Law. This Agreement is governed by the laws of the State of Oregon.`,
    row: { title: 'Equipment Maintenance Agreement', counterparty: 'Sunrise Roasting Equipment Co.', kind: 'services', side: 'customer', status: 'expired', risk: 'low', value: 13800, currency: 'USD', effective: '2024-10-01', end: '2025-09-30', term: '12 months', autoRenew: false, governingLaw: 'Oregon', parties: 'Sunrise Roasting Equipment Co.; Harbor & Pine Coffee Co.', tags: 'equipment', owner: 'Marco Lindqvist', matter: 'premises', summary: 'Roaster and espresso machine maintenance; ended in September 2025 and was not renewed.' },
    obligations: [],
  },
];

/** The draft made from the services-agreement template (Drafting). */
export const draft = {
  template: 'services-agreement',
  answers: {
    counterparty: 'Juniper Design Studio LLC',
    counterparty_address: '88 SE Ash Street, Portland, Oregon',
    counterparty_signatory: 'Ines Calder, Principal',
    scope: 'redesign the retail bag range and the café menus, delivering print-ready files for eight bag designs and three menu boards by 31 March 2027',
    effective_date: '2026-12-07',
    fees: '18,500',
    currency: 'USD',
    fee_basis: 'in total',
    billing: '50% at signing and 50% on completion',
    net_days: '30',
    cap_months: '12',
    confidentiality_years: '3',
    non_solicit: false,
    governing_law: 'the State of Oregon',
    our_signatory: 'Dana Whitfield',
    our_title: 'Head of Operations',
  },
};

export const requests = [
  { id: 'req-1041', title: 'Can we sign the Northwind NDA this week?', requester: 'Priya Natarajan', team: 'Wholesale', kind: 'nda', priority: 'high', due: '2026-12-04', status: 'in progress', approval: 'pending', approver: 'Dana Whitfield', contract: 'northwind-logistics-nda', matter: 'wholesale-expansion', notes: 'Their logistics lead wants to start the cold-chain pilot in January.' },
  { id: 'req-1042', title: 'Review Quill HR order form before Friday', requester: 'Marco Lindqvist', team: 'Operations', kind: 'contract review', priority: 'normal', due: '2026-12-05', status: 'new', approval: 'not needed', contract: 'quill-hr-order-form', matter: 'vendors-2026' },
  { id: 'req-1043', title: 'New design agency contract for the bag refresh', requester: 'Sam Okoye', team: 'Brand', kind: 'new contract', priority: 'normal', due: '2026-12-10', status: 'triaged', approval: 'pending', approver: 'Dana Whitfield', contract: 'juniper-design-studio-services-agreement', matter: 'packaging-2027', notes: 'Budget approved at $18,500.' },
  { id: 'req-1044', title: 'Customer asking us to delete their loyalty data', requester: 'Aiko Tanaka', team: 'Cafés', kind: 'compliance', priority: 'urgent', due: '2026-12-02', status: 'triaged', approval: 'not needed', notes: 'Received by email on 29 November. Need to reply within the legal deadline.' },
  { id: 'req-1045', title: 'Is our privacy policy OK for California customers?', requester: 'Sam Okoye', team: 'Brand', kind: 'compliance', priority: 'low', due: '2026-12-20', status: 'done', approval: 'not needed', notes: 'Online store now ships to California.' },
  { id: 'req-1046', title: 'Investor NDA from Riverstone', requester: 'Dana Whitfield', team: 'Leadership', kind: 'nda', priority: 'high', due: '2026-12-03', status: 'new', approval: 'not needed', contract: 'riverstone-ventures-nda', matter: 'series-seed' },
];

export const matters = [
  { id: 'wholesale-expansion', name: 'Wholesale expansion', kind: 'commercial', status: 'open', client: 'Wholesale', owner: 'Priya Natarajan', opened: '2026-06-01', nextStep: 'Agree the Northwind NDA, then the delivery pilot.' },
  { id: 'vendors-2026', name: 'Vendor contracts 2026', kind: 'commercial', status: 'open', client: 'Operations', owner: 'Marco Lindqvist', opened: '2026-01-05', nextStep: 'Decide on Fernhill renewal by 30 December.' },
  { id: 'packaging-2027', name: 'Packaging refresh 2027', kind: 'ip', status: 'open', client: 'Brand', owner: 'Sam Okoye', opened: '2026-09-01', nextStep: 'Send our redline of Brightline v2.' },
  { id: 'series-seed', name: 'Seed investment', kind: 'corporate', status: 'open', client: 'Leadership', owner: 'Dana Whitfield', opened: '2026-11-20', nextStep: 'Sign the Riverstone NDA and open the data room.' },
  { id: 'premises', name: 'Café premises', kind: 'commercial', status: 'on hold', client: 'Operations', owner: 'Marco Lindqvist', opened: '2023-06-01', nextStep: 'Review the lease option in 2027.' },
];
