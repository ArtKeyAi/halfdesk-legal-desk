// The desk: what needs review, what renews and falls due, the risk across contracts, and the main verbs.
import {
  Approvals,
  BarChart,
  Button,
  formatCount,
  formatMoney,
  Grid,
  Metric,
  Metrics,
  Notice,
  Page,
  plural,
  Section,
  SetupChecklist,
  Sheet,
  StatusDot,
  Table,
  useApprovals,
  useCollection,
  usePages,
  WorkflowButton,
  type RecordRow,
} from '@halfdesk/dashboard';
import { useMemo, useState } from 'react';
import { ContractSheet, NextStep } from '../components/ContractSheet';
import { useDeskState } from '../components/DeskState';
import { DropZone } from '../components/DropZone';
import { clauseLabel } from '../components/IssueCard';
import { ContractStatus, Disclaimer, Due, Risk } from '../components/Marks';
import { STOP } from '../components/RowActions';
import { contractLabel, daysUntil, deadlineStatus, formatDate, isIso, kindLabel, LIVE, money, num, relativeDays, text, useProfile, useToday, type DeadlineStatus } from '../lib';

const count = (value: number | undefined) => (value === undefined ? '–' : formatCount(value));

interface Upcoming {
  key: string;
  when: string;
  days: number;
  what: string;
  contract: string;
  status: DeadlineStatus;
}

// Setup happens in Halfdesk's setup chat: the checklist at the top says what's left. The organisation's legal name is
// asked on Settings (scripts and the dashboard don't see "About you"); until it's there, a note says so.
export function Desk() {
  const { profile, error } = useProfile();
  return (
    <Home
      company={String(profile?.company ?? '')}
      currency={String(profile?.currency ?? 'USD')}
      unnamed={profile === null || (profile !== undefined && !String(profile.company ?? '').trim())}
      error={error}
    />
  );
}

function Home({ company, currency, unnamed, error }: { company: string; currency: string; unnamed: boolean; error: string | null }) {
  const contracts = useCollection('contracts', { limit: 1000 });
  const issues = useCollection('issues', { limit: 1000 }).data ?? [];
  const obligations = useCollection('obligations', { limit: 1000 }).data ?? [];
  const waiting = useApprovals().data?.length ?? 0;
  const { go } = usePages();
  const { setWindow } = useDeskState();
  const today = useToday();
  const [shown, setShown] = useState<string | null>(null);
  const [adding, setAdding] = useState<'add' | 'nda' | null>(null);

  const rows = contracts.data ?? [];
  const toReview = rows.filter((row) => ['new', 'extracted', 'in review'].includes(text(row, 'status')));
  const openIssues = issues.filter((issue) => !['accepted', 'resolved', 'rejected'].includes(String(issue.fields.status ?? 'open')) && issue.fields.severity !== 'acceptable');
  const escalations = openIssues.filter((issue) => issue.fields.severity === 'escalate');
  const renewing = rows.filter((row) => row.fields.autoRenew === true && LIVE.has(text(row, 'status')) && isIso(row.fields.noticeBy) && daysUntil(row.fields.noticeBy, today) >= 0 && daysUntil(row.fields.noticeBy, today) <= 60);
  const renewingValue = renewing.reduce((sum, row) => sum + (num(row, 'value') ?? 0), 0);

  const deadlines = useMemo<Upcoming[]>(() => {
    const items: Upcoming[] = [];
    for (const row of rows) {
      const noticeBy = text(row, 'noticeBy');
      if (row.fields.autoRenew === true && LIVE.has(text(row, 'status')) && isIso(noticeBy)) {
        const days = daysUntil(noticeBy, today);
        if (days >= -7 && days <= 45) items.push({ key: `n-${row.id}`, when: noticeBy, days, what: `Notice to stop renewal: ${text(row, 'title')}`, contract: row.id, status: deadlineStatus(noticeBy, today) });
      }
    }
    for (const row of obligations) {
      const due = text(row, 'due');
      const status = deadlineStatus(due, today, row.fields.status);
      if (!isIso(due) || status === 'done' || status === 'waived' || text(row, 'kind') === 'notice') continue;
      const days = daysUntil(due, today);
      if (days <= 30) items.push({ key: `o-${row.id}`, when: due, days, what: text(row, 'title'), contract: text(row, 'contract'), status });
    }
    return items.sort((a, b) => a.days - b.days);
  }, [rows, obligations, today]);
  const upcoming = deadlines.slice(0, 8);

  const byClause = useMemo(() => {
    const map = new Map<string, { clause: string; escalate: number; negotiate: number }>();
    for (const issue of openIssues) {
      const clause = clauseLabel(String(issue.fields.clause ?? 'other'));
      const item = map.get(clause) ?? { clause, escalate: 0, negotiate: 0 };
      if (issue.fields.severity === 'escalate') item.escalate += 1;
      else item.negotiate += 1;
      map.set(clause, item);
    }
    return [...map.values()].sort((a, b) => b.escalate + b.negotiate - (a.escalate + a.negotiate)).slice(0, 8);
  }, [openIssues]);
  const titleOf = (id: string) => contractLabel(rows.find((row) => row.id === id)) || id;

  return (
    <Page
      title="Desk"
      description={company ? `${company}'s contracts: what needs review, what's coming up, and where the risk is.` : "What needs review, what's coming up, and where the risk is."}
      actions={
        <Button variant="primary" onClick={() => setAdding('add')}>
          Add contracts
        </Button>
      }
    >
      <SetupChecklist />
      {error && <Notice tone="failed">{error}</Notice>}
      {unnamed && (
        <Notice
          action={
            <Button size="sm" onClick={() => go('settings')}>
              Add your organisation
            </Button>
          }
        >
          Add your company's legal name and who signs, so redlines and drafts carry them.
        </Notice>
      )}
      <Metrics>
        <Metric label="To review" value={count(contracts.loading ? undefined : toReview.length)} hint={toReview.length ? 'Added, not reviewed yet' : 'Nothing waiting'} />
        <Metric
          label="Issues to escalate"
          value={<span className="inline-flex items-center gap-2">{count(escalations.length)}{escalations.length > 0 && <StatusDot tone="failed" />}</span>}
          hint={`Of ${plural(openIssues.length, 'open issue', 'open issues')}`}
        />
        <Metric label="Renewing in 60 days" value={count(renewing.length)} hint={renewing.length ? `${formatMoney(renewingValue, currency || 'USD')} a year at stake` : 'No notice dates soon'} />
        <Metric label="Due in 14 days" value={count(deadlines.filter((item) => item.status === 'due soon').length)} hint={deadlines.some((item) => item.status === 'overdue') ? 'Some are overdue' : 'Notices, payments, deliveries'} />
        <Metric
          label="Waiting for you"
          value={<span className="inline-flex items-center gap-2">{formatCount(waiting)}{waiting > 0 && <StatusDot tone="waiting" />}</span>}
          hint={waiting > 0 ? 'Emails to approve, questions' : 'Nothing to decide'}
        />
      </Metrics>

      {waiting > 0 && (
        <Section title="Waiting for you" description="Emails to approve, and questions from a running review.">
          <Approvals />
        </Section>
      )}

      <Section title="Quick actions">
        <div className="flex flex-wrap items-start gap-2">
          <Button variant="secondary" onClick={() => setAdding('nda')}>
            Review this NDA
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              setWindow('60');
              go('renewals');
            }}
          >
            What renews in the next 60 days?
          </Button>
          <Button variant="secondary" onClick={() => go('drafting')}>
            Draft from a template
          </Button>
          <WorkflowButton workflow="read-new" variant="secondary">
            Read new contracts
          </WorkflowButton>
          <WorkflowButton workflow="weekly-brief" variant="secondary">
            Weekly brief
          </WorkflowButton>
        </div>
      </Section>

      {contracts.error && <Notice tone="failed">{contracts.error}</Notice>}

      <Grid columns="main-aside" gap={8}>
        <Section title="Needs review" count={toReview.length} description="Added and read, waiting for a review against your playbook.">
          <Table<RecordRow>
            rows={toReview}
            loading={contracts.loading}
            rowKey={(row) => row.id}
            onRowClick={(row) => setShown(row.id)}
            selectedKey={shown}
            limit={6}
            columns={[
              { key: 'counterparty', title: 'Contract', value: (row) => contractLabel(row), render: (row) => <span className="flex min-w-0 max-w-xs flex-col"><span className="block max-w-xs truncate" title={contractLabel(row)}>{contractLabel(row)}</span><span className="truncate text-caption text-fg-tertiary">{[kindLabel(text(row, 'kind')), num(row, 'value') === null ? '' : money(row)].filter(Boolean).join(' · ')}</span></span> },
              { key: 'status', title: 'Status', width: '120px', render: (row) => <ContractStatus row={row} /> },
              { key: 'next', title: '', sortable: false, width: '180px', render: (row) => <span {...STOP}><NextStep row={row} size="sm" /></span> },
            ]}
            empty={
              rows.length === 0 && !contracts.loading ? (
                <span className="flex flex-col items-start gap-2">
                  <span>No contracts yet. Add yours, or try a made-up NDA to see a verdict and a redline.</span>
                  <WorkflowButton workflow="try-sample" size="sm">
                    Try a sample NDA
                  </WorkflowButton>
                </span>
              ) : (
                <span>Nothing to review. Add contracts and they show here with the next step.</span>
              )
            }
          />
        </Section>
        <Section title="Coming up" count={deadlines.length} description="Notice dates and obligations in the next 30 days.">
          {upcoming.length === 0 ? (
            <p className="text-body text-fg-secondary">Nothing due in the next 30 days.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-border rounded-md border border-border">
              {upcoming.map((item) => (
                <li key={item.key}>
                  <button type="button" className="flex w-full min-w-0 items-start justify-between gap-3 px-3 py-2 text-left transition-colors duration-120 ease-out hover:bg-bg-muted" onClick={() => item.contract && setShown(item.contract)}>
                    <span className="flex min-w-0 max-w-xs flex-col">
                      <span className="line-clamp-2 text-body text-fg" title={item.what}>
                        {item.what}
                      </span>
                      <span className="truncate text-caption text-fg-tertiary">{titleOf(item.contract)}</span>
                    </span>
                    <span className="flex shrink-0 flex-col items-end gap-0.5">
                      <Due status={item.status} />
                      <span className="text-caption text-fg-tertiary tabular-nums">
                        {formatDate(item.when)}, {relativeDays(item.days)}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </Grid>

      <Grid columns="main-aside" gap={8}>
        <Section title="Risk overview" description="Open issues by clause, across every contract.">
          <BarChart
            data={byClause}
            x="clause"
            series={[
              { key: 'escalate', label: 'Escalate', tone: 'failed' },
              { key: 'negotiate', label: 'Negotiate', tone: 'waiting' },
            ]}
            label="Open issues by clause type and severity"
            height={220}
            empty="No open issues. Reviews add them here."
          />
        </Section>
        <Section title="Contracts by risk">
          <dl className="flex flex-col divide-y divide-border rounded-md border border-border">
            {(['critical', 'high', 'medium', 'low'] as const).map((risk) => {
              const matching = rows.filter((row) => text(row, 'risk') === risk && LIVE.has(text(row, 'status')));
              return (
                <div key={risk} className="flex items-center justify-between gap-3 px-3 py-2">
                  <dt className="text-body text-fg">
                    <Risk value={risk} />
                  </dt>
                  <dd className="text-body text-fg tabular-nums">{matching.length}</dd>
                </div>
              );
            })}
            <div className="flex items-center justify-between gap-3 px-3 py-2">
              <dt className="text-body text-fg-secondary">Not reviewed yet</dt>
              <dd className="text-body text-fg-secondary tabular-nums">{rows.filter((row) => !text(row, 'risk') && text(row, 'status') !== 'expired').length}</dd>
            </div>
          </dl>
        </Section>
      </Grid>

      <Disclaimer />

      <ContractSheet id={shown} open={shown !== null} onOpenChange={(open) => !open && setShown(null)} />
      <Sheet open={adding !== null} onOpenChange={(open) => !open && setAdding(null)} title={adding === 'nda' ? 'Review an NDA' : 'Add contracts'} description={adding === 'nda' ? 'Drop the NDA: it is filed, then triaged against your playbook with a verdict and what to change.' : 'Each file is filed with its text and the dates and terms found in it.'}>
        <DropZone
          mode={adding === 'nda' ? 'nda' : 'add'}
          onOpen={(id) => {
            setAdding(null);
            setShown(id);
          }}
        />
      </Sheet>
    </Page>
  );
}
