---
title: Notice of termination
kind: other
description: Ends an agreement early, for convenience or for an uncured breach, under its termination clause.
jurisdiction: Any
source: Written for Legal Desk
license: Apache-2.0
---

**{{our_company}}**

{{today_long}}

To: **{{counterparty}}**{{#if counterparty_address}}, {{counterparty_address}}{{/if}}

## Notice of termination: {{agreement}}

We refer to the {{agreement}}{{#if agreement_date}} dated {{agreement_date_long}}{{/if}} between {{our_company}} and {{counterparty}} (the "Agreement").

{{#if reason=convenience}}Under {{notice_clause}} of the Agreement, we give notice that we are terminating the Agreement for convenience. Termination takes effect on {{end_date_long}}, at the end of the notice period the Agreement requires.{{/if}}{{#if reason=breach}}On {{breach_notice_date_long}} we notified you of your material breach of the Agreement, namely {{breach}}, and it has not been cured within the period the Agreement allows. Under {{notice_clause}} of the Agreement, we therefore terminate the Agreement with effect from {{end_date_long}}.{{/if}}

Please confirm receipt, stop any work not yet performed, send a final invoice for undisputed amounts due up to the termination date, and return or delete our confidential information and data as the Agreement requires.

This notice is without prejudice to our other rights and remedies.

Yours faithfully,

{{our_signatory}}

{{our_title}}, {{our_company}}
