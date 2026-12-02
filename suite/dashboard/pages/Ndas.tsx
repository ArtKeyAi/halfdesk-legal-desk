// NDA triage: a fast verdict for every NDA (standard, needs changes, escalate) and exactly what to change.
import {
  Button,
  DocumentView,
  EmptyState,
  EyeIcon,
  Notice,
  openFile,
  Page,
  Section,
  Sheet,
  Table,
  useCollection,
  useFiles,
  usePages,
  WorkflowButton,
  type RecordRow,
} from '@halfdesk/dashboard';
import { useState } from 'react';
import { useDeskState } from '../components/DeskState';
import { DropZone } from '../components/DropZone';
import { EmailRedline } from '../components/EmailRedline';
import { Disclaimer, Verdict } from '../components/Marks';
import { STOP } from '../components/RowActions';
import { formatDate, text } from '../lib';

export function Ndas() {
  const contracts = useCollection('contracts', { where: { kind: 'nda' }, limit: 1000 });
  const issues = useCollection('issues', { limit: 1000 }).data ?? [];
  const triaged = useFiles('contracts/*/nda-triage.md').data ?? [];
  const redlines = useFiles('contracts/*/redline-*.docx').data ?? [];
  const [shown, setShown] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const { go } = usePages();
  const { setFocus } = useDeskState();
  const rows = contracts.data ?? [];
  const changes = (id: string) => issues.filter((issue) => issue.fields.contract === id && !['accepted', 'resolved', 'rejected'].includes(String(issue.fields.status ?? 'open'))).length;
  const latestRedline = (id: string) => redlines.filter((file) => file.path.startsWith(`contracts/${id}/`)).sort((a, b) => b.modifiedAt - a.modifiedAt)[0];
  const row = rows.find((item) => item.id === shown);
  const counts = {
    standard: rows.filter((item) => text(item, 'nda') === 'standard').length,
    changes: rows.filter((item) => text(item, 'nda') === 'needs changes').length,
    escalate: rows.filter((item) => text(item, 'nda') === 'escalate').length,
    waiting: rows.filter((item) => !text(item, 'nda')).length,
  };

  return (
    <Page
      title="NDAs"
      description="A quick verdict for each NDA against your playbook: sign it, change it, or escalate it."
      actions={
        <Button variant="primary" onClick={() => setAdding(true)}>
          Triage an NDA
        </Button>
      }
    >
      {rows.length > 0 && (
        <p className="text-body text-fg-secondary">
          {counts.standard} standard, {counts.changes} need changes, {counts.escalate} to escalate{counts.waiting ? `, ${counts.waiting} not triaged yet` : ''}.
        </p>
      )}
      {contracts.error && <Notice tone="failed">{contracts.error}</Notice>}
      <Table<RecordRow>
        rows={rows}
        loading={contracts.loading}
        rowKey={(item) => item.id}
        initialSort={{ key: 'received', direction: 'desc' }}
        onRowClick={(item) => setShown(item.id)}
        selectedKey={shown}
        caption="NDAs"
        columns={[
          { key: 'counterparty', title: 'Counterparty', render: (item) => <span className="block max-w-xs truncate" title={text(item, 'counterparty')}>{text(item, 'counterparty') || text(item, 'title') || item.id}</span> },
          { key: 'side', title: 'Type', width: '110px', value: (item) => text(item, 'side'), render: (item) => (text(item, 'side') === 'mutual' ? 'Mutual' : 'One-way') },
          { key: 'term', title: 'Term', width: '110px', render: (item) => text(item, 'term') || '–' },
          { key: 'nda', title: 'Verdict', width: '160px', value: (item) => ['escalate', 'needs changes', 'standard', ''].indexOf(text(item, 'nda')), render: (item) => <Verdict value={text(item, 'nda')} /> },
          { key: 'changes', title: 'To change', numeric: true, width: '110px', value: (item) => changes(item.id), render: (item) => (text(item, 'nda') ? String(changes(item.id)) : '–') },
          { key: 'received', title: 'Dated', width: '120px', value: (item) => text(item, 'effective'), render: (item) => formatDate(text(item, 'effective')) },
          {
            key: 'next',
            title: '',
            sortable: false,
            sticky: true,
            width: '120px',
            render: (item) =>
              text(item, 'nda') ? null : (
                <span className="inline-flex justify-end" style={{ minWidth: 96 }} {...STOP}>
                  <WorkflowButton workflow="triage-nda" collection="contracts" record={item} inputs={{ contract: item.id }} size="sm">
                    Triage
                  </WorkflowButton>
                </span>
              ),
          },
        ]}
        empty={
          <EmptyState icon={EyeIcon} title="No NDAs yet" action={<Button onClick={() => setAdding(true)}>Triage an NDA</Button>}>
            Drop an NDA and get a verdict in a minute: whether it's standard, and exactly what to change.
          </EmptyState>
        }
      />
      <Disclaimer />

      <Sheet
        open={row !== undefined}
        onOpenChange={(value) => !value && setShown(null)}
        size="lg"
        title={row ? `NDA with ${text(row, 'counterparty') || row.id}` : ''}
        description={row ? <Verdict value={text(row, 'nda')} /> : undefined}
        actions={
          row ? (
            <div className="flex flex-wrap gap-2">
              {latestRedline(row.id) ? (
                <Button variant="primary" onClick={() => void openFile({ path: latestRedline(row.id)!.path })}>
                  Open redline in Word
                </Button>
              ) : (
                <WorkflowButton workflow="triage-nda" collection="contracts" record={row} inputs={{ contract: row.id }} variant="primary">
                  {text(row, 'nda') ? 'Triage again' : 'Triage NDA'}
                </WorkflowButton>
              )}
              {changes(row.id) > 0 && (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setFocus(row.id);
                    setShown(null);
                    go('review');
                  }}
                >
                  See each change
                </Button>
              )}
              {latestRedline(row.id) && <EmailRedline row={row} />}
            </div>
          ) : undefined
        }
      >
        {row &&
          (triaged.some((file) => file.path === `contracts/${row.id}/nda-triage.md`) ? (
            <div className="flex flex-col gap-4">
              <DocumentView path={`contracts/${row.id}/nda-triage.md`} />
              <Disclaimer />
            </div>
          ) : (
            <Section title="Not triaged yet">
              <p className="text-body text-fg-secondary">Triage NDA checks it against the NDA and confidentiality positions in your playbook and writes the verdict here.</p>
            </Section>
          ))}
      </Sheet>
      <Sheet open={adding} onOpenChange={setAdding} title="Triage an NDA" description="Drop the NDA or paste its text: it's filed, then checked against your playbook. The verdict and a redline appear here.">
        <DropZone
          mode="nda"
          onOpen={(id) => {
            setAdding(false);
            setShown(id);
          }}
        />
      </Sheet>
    </Page>
  );
}
