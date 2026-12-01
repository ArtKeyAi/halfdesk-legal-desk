// The review workspace: contracts with findings on the left; for the chosen one, each issue with their text against
// ours, the decisions on it, and the verbs that produce and send the redline.
import {
  ActionButton,
  Button,
  ClipboardCheckIcon,
  EmptyState,
  Grid,
  Notice,
  openFile,
  Page,
  Section,
  Segmented,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
  useCollection,
  useFiles,
  usePages,
  WorkflowButton,
  type RecordRow,
} from '@dashagent/dashboard';
import { useMemo, useState } from 'react';
import { ContractSheet } from '../components/ContractSheet';
import { useDeskState } from '../components/DeskState';
import { IssueCard } from '../components/IssueCard';
import { Disclaimer, Risk, Verdict } from '../components/Marks';
import { Waiting } from '../components/Waiting';
import { contractLabel, kindLabel, money, text } from '../lib';

const OPEN = (issue: RecordRow) => !['accepted', 'resolved', 'rejected'].includes(String(issue.fields.status ?? 'open'));
const RISK_ORDER = ['critical', 'high', 'medium', 'low', ''];

export function Review() {
  const contracts = useCollection('contracts', { limit: 1000 });
  const issues = useCollection('issues', { limit: 1000 });
  const { focus, setFocus } = useDeskState();
  const { go } = usePages();
  const [filter, setFilter] = useState<'open' | 'all'>('open');
  const [open, setOpen] = useState(false);

  const withIssues = useMemo(() => {
    const ids = new Set((issues.data ?? []).map((issue) => String(issue.fields.contract)));
    return (contracts.data ?? [])
      .filter((row) => ids.has(row.id))
      .sort((a, b) => RISK_ORDER.indexOf(text(a, 'risk')) - RISK_ORDER.indexOf(text(b, 'risk')));
  }, [contracts.data, issues.data]);
  const selectedId = focus && withIssues.some((row) => row.id === focus) ? focus : (withIssues[0]?.id ?? null);
  const selected = withIssues.find((row) => row.id === selectedId);
  const mine = (issues.data ?? []).filter((issue) => issue.fields.contract === selectedId);
  const shown = mine.filter((issue) => filter === 'all' || OPEN(issue));
  const redlines = useFiles(selectedId ? `contracts/${selectedId}/redline-*.docx` : 'contracts/__none__/*').data ?? [];
  const latest = [...redlines].sort((a, b) => b.modifiedAt - a.modifiedAt)[0];
  const included = mine.filter((issue) => OPEN(issue) && issue.fields.include !== false).length;
  const notPlaced = mine.filter((issue) => OPEN(issue) && issue.fields.include !== false && issue.fields.placed === false).length;

  const groups: Array<[string, string, RecordRow[]]> = [
    ['escalate', 'Escalate', shown.filter((issue) => issue.fields.severity === 'escalate')],
    ['negotiate', 'Negotiate', shown.filter((issue) => issue.fields.severity === 'negotiate')],
    ['acceptable', 'Acceptable', shown.filter((issue) => issue.fields.severity !== 'escalate' && issue.fields.severity !== 'negotiate')],
  ];

  if (contracts.loading || issues.loading) {
    return (
      <Page title="Review">
        <Skeleton className="h-64 w-full" />
      </Page>
    );
  }

  return (
    <Page
      title="Review"
      description="Each finding against your playbook, with their text and ours. Choose what goes in the redline, then make it in Word."
      actions={
        selected ? (
          <ActionButton name="make-redline" inputs={{ contract: selected.id }} variant="primary">
            Make redline
          </ActionButton>
        ) : undefined
      }
    >
      <Waiting kinds={['send']} title="Ready to send" description="Emails with a redline or contract attached, waiting for your approval." />
      {(contracts.error || issues.error) && <Notice tone="failed">{contracts.error ?? issues.error}</Notice>}
      {withIssues.length === 0 ? (
        <EmptyState icon={ClipboardCheckIcon} title="Nothing reviewed yet" action={<Button onClick={() => go('contracts')}>Go to Contracts</Button>}>
          Review a contract or triage an NDA, and each finding shows here with the change to ask for.
        </EmptyState>
      ) : (
        <Grid columns="aside-main" gap={8}>
          <Section title="Contracts" count={withIssues.length}>
            <div className="lg:hidden">
              <Select value={selectedId ?? ''} onValueChange={setFocus}>
                <SelectTrigger aria-label="Contract" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {withIssues.map((row) => (
                    <SelectItem key={row.id} value={row.id}>
                      {contractLabel(row)}: {text(row, 'title')}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <ul className="hidden flex-col divide-y divide-border rounded-md border border-border lg:flex">
              {withIssues.map((row) => {
                const count = (issues.data ?? []).filter((issue) => issue.fields.contract === row.id && OPEN(issue) && issue.fields.severity !== 'acceptable').length;
                const active = row.id === selectedId;
                return (
                  <li key={row.id}>
                    <button
                      type="button"
                      aria-current={active}
                      onClick={() => setFocus(row.id)}
                      className={`flex w-full min-w-0 flex-col gap-1 px-3 py-2 text-left transition-colors duration-120 ease-out ${active ? 'bg-bg-emphasis' : 'hover:bg-bg-muted'}`}
                    >
                      <span className="truncate text-body font-medium text-fg" title={contractLabel(row)}>
                        {contractLabel(row)}
                      </span>
                      <span className="flex min-w-0 items-center justify-between gap-2 text-caption text-fg-secondary">
                        <span className="truncate">{kindLabel(text(row, 'kind'))} · {count === 0 ? 'no open issues' : `${count} open`}</span>
                        {text(row, 'kind') === 'nda' ? <Verdict value={text(row, 'nda')} /> : <Risk value={text(row, 'risk')} />}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </Section>

          {selected && (
            <div className="flex min-w-0 flex-col gap-6">
              <div className="flex flex-col gap-3 rounded-md border border-border p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-col gap-1">
                    <h2 className="truncate text-title-sm text-fg" title={text(selected, 'title')}>
                      {text(selected, 'title') || selected.id}
                    </h2>
                    <p className="text-caption text-fg-secondary">
                      {contractLabel(selected)} · {kindLabel(text(selected, 'kind'))} · {money(selected)}
                    </p>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>
                    Open contract
                  </Button>
                </div>
                {text(selected, 'summary') && <p className="text-body text-fg-secondary">{text(selected, 'summary')}</p>}
                <p className="text-caption text-fg-tertiary">
                  {included} {included === 1 ? 'change goes' : 'changes go'} in the redline
                  {latest ? ` · latest: ${latest.path.split('/').pop()}` : ' · no redline yet'}
                  {notPlaced > 0 ? ` · ${notPlaced} couldn’t be placed last time` : ''}
                </p>
                <div className="flex flex-wrap items-start gap-2">
                  {latest && (
                    <Button variant="secondary" size="sm" onClick={() => void openFile({ path: latest.path })}>
                      Open redline in Word
                    </Button>
                  )}
                  {latest && (
                    <WorkflowButton workflow="share-redline" collection="contracts" record={selected} inputs={{ contract: selected.id }} size="sm" variant="secondary">
                      Email redline
                    </WorkflowButton>
                  )}
                  <WorkflowButton workflow="prep-negotiation" collection="contracts" record={selected} inputs={{ contract: selected.id }} size="sm" variant="secondary">
                    Prep negotiation
                  </WorkflowButton>
                  <WorkflowButton workflow="review-contract" collection="contracts" record={selected} inputs={{ contract: selected.id }} size="sm" variant="ghost">
                    Review again
                  </WorkflowButton>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3">
                <Segmented
                  aria-label="Which issues"
                  value={filter}
                  onValueChange={setFilter}
                  options={[
                    { value: 'open', label: `Open (${mine.filter(OPEN).length})` },
                    { value: 'all', label: `All (${mine.length})` },
                  ]}
                />
              </div>

              {shown.length === 0 ? (
                <p className="text-body text-fg-secondary">Every issue on this contract is settled. Switch to All to see them.</p>
              ) : (
                groups.map(([key, title, items]) =>
                  items.length === 0 ? null : (
                    <Section key={key} title={title} count={items.length}>
                      <div className="flex flex-col gap-3">
                        {items.map((issue) => (
                          <IssueCard key={issue.id} row={issue} />
                        ))}
                      </div>
                    </Section>
                  ),
                )
              )}
            </div>
          )}
        </Grid>
      )}
      <Disclaimer />
      <ContractSheet id={selectedId} open={open} onOpenChange={setOpen} />
    </Page>
  );
}
