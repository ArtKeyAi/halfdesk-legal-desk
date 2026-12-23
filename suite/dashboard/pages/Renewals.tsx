// Renewals and obligations: what renews or ends in the window, by its notice date; every dated duty; the reminders.
import {
  ActionButton,
  Button,
  CalendarIcon,
  DocumentView,
  EmptyState,
  formatMoney,
  Notice,
  Page,
  proposeSchedule,
  Section,
  Segmented,
  Sheet,
  StatusDot,
  Table,
  upsertRecord,
  useCollection,
  useFiles,
  useSchedules,
  WorkflowButton,
  type RecordRow,
} from '@halfdesk/dashboard';
import { useMemo, useState } from 'react';
import { ContractSheet } from '../components/ContractSheet';
import { useDeskState } from '../components/DeskState';
import { Disclaimer, Due } from '../components/Marks';
import { STOP } from '../components/RowActions';
import { contractLabel, DEADLINE_STATUSES, daysUntil, deadlineStatus, formatDate, isIso, kindLabel, LIVE, money, num, relativeDays, sentence, text, useProfile, useToday } from '../lib';

interface Renewal {
  row: RecordRow;
  date: string;
  days: number;
  kind: 'renews' | 'ends';
}

function When({ date, days, today }: { date: string; days: number; today: string }) {
  const status = deadlineStatus(date, today);
  const tone = status === 'overdue' ? 'failed' : status === 'due soon' ? 'waiting' : null;
  return (
    <span className="inline-flex items-center gap-2">
      {tone && <StatusDot tone={tone} />}
      <span className="tabular-nums">{relativeDays(days)}</span>
    </span>
  );
}

export function Renewals() {
  const contracts = useCollection('contracts', { limit: 1000 });
  const obligations = useCollection('obligations', { limit: 1000 });
  const schedules = useSchedules().data ?? [];
  const digests = useFiles('reminders/*.md', { fields: true }).data ?? [];
  const { window, setWindow } = useDeskState();
  const today = useToday();
  const { profile } = useProfile();
  const currency = /^[A-Z]{3}$/.test(String(profile?.currency ?? '')) ? String(profile?.currency) : 'USD';
  const [shown, setShown] = useState<string | null>(null);
  const [digest, setDigest] = useState(false);
  const [scheduleNote, setScheduleNote] = useState<string | null>(null);
  const limit = window === 'all' ? Number.POSITIVE_INFINITY : Number(window);
  const latest = [...digests].sort((a, b) => b.modifiedAt - a.modifiedAt)[0];
  const daily = schedules.find((item) => 'name' in item.target && item.target.kind === 'action' && item.target.name === 'scan-deadlines');

  const renewals = useMemo<Renewal[]>(() => {
    const out: Renewal[] = [];
    for (const row of contracts.data ?? []) {
      if (!LIVE.has(text(row, 'status'))) continue;
      const noticeBy = text(row, 'noticeBy');
      const end = text(row, 'end');
      if (row.fields.autoRenew === true && isIso(noticeBy)) out.push({ row, date: noticeBy, days: daysUntil(noticeBy, today), kind: 'renews' });
      else if (isIso(end)) out.push({ row, date: end, days: daysUntil(end, today), kind: 'ends' });
    }
    return out.filter((item) => item.days >= -30 && item.days <= limit).sort((a, b) => a.days - b.days);
  }, [contracts.data, limit, today]);
  const atStake = renewals.reduce((sum, item) => sum + (num(item.row, 'value') ?? 0), 0);
  const titleOf = (id: string) => contractLabel((contracts.data ?? []).find((row) => row.id === id)) || id;
  const duties = (obligations.data ?? []).filter((row) => {
    if (window === 'all') return true;
    const due = text(row, 'due');
    return !isIso(due) || daysUntil(due, today) <= limit;
  });
  const statusOf = (row: RecordRow) => deadlineStatus(row.fields.due, today, row.fields.status);

  async function proposeDaily() {
    setScheduleNote(null);
    try {
      await proposeSchedule({ title: 'Check deadlines every morning', target: { kind: 'action', name: 'scan-deadlines', inputs: { days: 60 } }, cron: '0 8 * * 1-5' });
      setScheduleNote('Proposed: the app asks you to switch it on. It checks notice dates and obligations every weekday at 08:00.');
    } catch (reason) {
      setScheduleNote(reason instanceof Error ? reason.message : String(reason));
    }
  }

  return (
    <Page
      title="Renewals"
      description="What renews or ends, by the last day to act, and every obligation with a date."
      actions={
        <ActionButton name="scan-deadlines" inputs={{ days: window === 'all' ? 365 : Number(window) }} variant="primary">
          Check deadlines
        </ActionButton>
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          aria-label="Window"
          value={window}
          onValueChange={setWindow}
          options={[
            { value: '30', label: 'Next 30 days' },
            { value: '60', label: 'Next 60 days' },
            { value: '90', label: 'Next 90 days' },
            { value: 'all', label: 'All' },
          ]}
        />
        {renewals.length > 0 && (
          <p className="text-body text-fg-secondary">
            {renewals.length} {renewals.length === 1 ? 'contract' : 'contracts'}, {formatMoney(atStake, currency)} a year
          </p>
        )}
      </div>
      {contracts.error && <Notice tone="failed">{contracts.error}</Notice>}

      <Section title="Renewals and endings" count={renewals.length} description="Auto-renewing contracts by their notice date; the others by their end date.">
        <Table<Renewal>
          rows={renewals}
          loading={contracts.loading}
          rowKey={(item) => item.row.id}
          onRowClick={(item) => setShown(item.row.id)}
          selectedKey={shown}
          minWidth={860}
          caption="Renewals"
          columns={[
            { key: 'contract', title: 'Contract', value: (item) => contractLabel(item.row), render: (item) => <span className="flex min-w-0 max-w-xs flex-col"><span className="truncate text-fg" title={contractLabel(item.row)}>{contractLabel(item.row)}</span><span className="truncate text-caption text-fg-tertiary">{kindLabel(text(item.row, 'kind'))} · {text(item.row, 'title')}</span></span> },
            { key: 'kind', title: 'What happens', width: '170px', value: (item) => item.kind, render: (item) => (item.kind === 'renews' ? `Renews ${formatDate(text(item.row, 'end')) === '–' ? '' : `after ${formatDate(text(item.row, 'end'))}`}` : `Ends ${formatDate(item.date)}`) },
            { key: 'date', title: 'Act by', width: '130px', value: (item) => item.date, render: (item) => formatDate(item.date) },
            { key: 'days', title: 'Time left', width: '130px', value: (item) => item.days, render: (item) => <When date={item.date} days={item.days} today={today} /> },
            { key: 'value', title: 'Value', numeric: true, width: '110px', value: (item) => num(item.row, 'value') ?? -1, render: (item) => money(item.row) },
            {
              key: 'act',
              title: '',
              sortable: false,
              sticky: true,
              width: '150px',
              render: (item) =>
                item.kind === 'renews' ? (
                  <span className="inline-flex justify-end" style={{ minWidth: 130 }} {...STOP}>
                    <WorkflowButton workflow="draft-notice" collection="contracts" record={item.row} inputs={{ contract: item.row.id, kind: 'non-renewal' }} size="sm">
                      Draft notice
                    </WorkflowButton>
                  </span>
                ) : null,
            },
          ]}
          empty={
            <EmptyState icon={CalendarIcon} title={window === 'all' ? 'No renewal dates yet' : `Nothing renews or ends in the next ${window} days`}>
              Contracts show here as soon as their end date is found, when they're added or when their key terms are read. Try a longer window.
            </EmptyState>
          }
        />
      </Section>

      <Section title="Obligations" count={duties.length} description="Dated duties the contracts create: notices, payments, certificates, deliveries.">
        <Table<RecordRow>
          rows={duties}
          loading={obligations.loading}
          rowKey={(row) => row.id}
          initialSort={{ key: 'due', direction: 'asc' }}
          minWidth={760}
          caption="Obligations"
          columns={[
            { key: 'title', title: 'Obligation', render: (row) => <span className="flex min-w-0 max-w-xs flex-col"><span className="truncate text-fg" title={text(row, 'title')}>{text(row, 'title')}</span><span className="truncate text-caption text-fg-tertiary">{titleOf(text(row, 'contract'))}</span></span> },
            { key: 'kind', title: 'Kind', width: '110px', render: (row) => sentence(text(row, 'kind')) },
            { key: 'due', title: 'Due', width: '160px', value: (row) => text(row, 'due') || '9999', render: (row) => <span className="tabular-nums">{formatDate(text(row, 'due'))}{text(row, 'recurs') && text(row, 'recurs') !== 'none' ? `, ${text(row, 'recurs')}` : ''}</span> },
            { key: 'status', title: 'Status', width: '120px', value: (row) => DEADLINE_STATUSES.indexOf(statusOf(row)), render: (row) => <Due status={statusOf(row)} /> },
            {
              key: 'done',
              title: '',
              sortable: false,
              sticky: true,
              render: (row) =>
                text(row, 'status') === 'done' ? null : (
                  <Button size="sm" variant="ghost" onClick={() => void upsertRecord({ collection: 'obligations', id: row.id, fields: { status: 'done' } })}>
                    Mark done
                  </Button>
                ),
            },
          ]}
          empty="No obligations with a date in this window. Read key terms adds them from each contract."
        />
      </Section>

      <Section title="Reminders" description="A deadline check every weekday morning writes the day's digest and moves renewed contracts and repeating duties to their next date.">
        <div className="flex flex-col gap-3 rounded-md border border-border p-4">
          <p className="text-body text-fg">
            {daily ? `Daily check: ${daily.on ? 'on' : 'proposed, waiting for you to switch it on in the app'}.` : 'No daily check yet.'} {latest ? `Last digest: ${formatDate(String(latest.fields?.date ?? ''))}.` : ''}
          </p>
          <div className="flex flex-wrap gap-2">
            {!daily && (
              <Button variant="secondary" size="sm" onClick={() => void proposeDaily()}>
                Check every weekday morning
              </Button>
            )}
            {latest && (
              <Button variant="ghost" size="sm" onClick={() => setDigest(true)}>
                Read the latest digest
              </Button>
            )}
          </div>
          {scheduleNote && <p className="text-caption text-fg-secondary">{scheduleNote}</p>}
        </div>
      </Section>
      <Disclaimer />

      <ContractSheet id={shown} open={shown !== null} onOpenChange={(value) => !value && setShown(null)} />
      <Sheet open={digest && latest !== undefined} onOpenChange={setDigest} title="Deadline digest" size="lg">
        {latest && <DocumentView path={latest.path} />}
      </Sheet>
    </Page>
  );
}
