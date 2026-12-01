// Under the hood: what waits for you and what ran, for when you want the details.
import { Approvals, History, Page, Section } from '@dashagent/dashboard';

export function Activity() {
  return (
    <Page title="Activity" description="What waits for your approval, and every run with what it did.">
      <Section title="Waiting for you">
        <Approvals empty="Nothing waits for you." />
      </Section>
      <Section title="History">
        <History />
      </Section>
    </Page>
  );
}
