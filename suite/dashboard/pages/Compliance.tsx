// Compliance: checklists labelled with their jurisdiction and the date they were checked, and every check run.
import {
  Badge,
  Button,
  DocumentView,
  EmptyState,
  Field,
  LayersIcon,
  Meter,
  Notice,
  Page,
  Section,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Sheet,
  Table,
  useCollection,
  useFiles,
  WorkflowButton,
  type DashboardFile,
} from '@dashagent/dashboard';
import { useState } from 'react';
import { Disclaimer } from '../components/Marks';
import { contractLabel, formatDate, text } from '../lib';

const meta = (file: DashboardFile, name: string) => (file.fields?.[name] === undefined ? '' : String(file.fields[name]));
const idOf = (file: DashboardFile) => file.path.replace(/^checklists\//, '').replace(/\.md$/, '');

export function Compliance() {
  const checklists = useFiles('checklists/*.md', { fields: true });
  const checks = useFiles('compliance/*.md', { fields: true });
  const contracts = useCollection('contracts', { limit: 1000 }).data ?? [];
  const [shown, setShown] = useState<DashboardFile | null>(null);
  const [running, setRunning] = useState(false);
  const [checklist, setChecklist] = useState('');
  const [document, setDocument] = useState('');
  const list = checklists.data ?? [];

  return (
    <Page
      title="Compliance"
      description="Check a contract or policy against a checklist, item by item. Each checklist says which law it covers and when it was last checked."
      actions={
        <Button variant="primary" onClick={() => setRunning(true)}>
          Run a check
        </Button>
      }
    >
      <Section title="Checklists" count={list.length}>
        {checklists.error && <Notice tone="failed">{checklists.error}</Notice>}
        <Table<DashboardFile>
          rows={list}
          loading={checklists.loading}
          rowKey={(file) => file.path}
          onRowClick={(file) => setShown(file)}
          selectedKey={shown?.path ?? null}
          caption="Checklists"
          minWidth={760}
          columns={[
            { key: 'title', title: 'Checklist', value: (file) => meta(file, 'title'), render: (file) => <span className="flex min-w-0 max-w-xs flex-col"><span className="truncate text-fg">{meta(file, 'title')}</span><span className="line-clamp-2 text-caption text-fg-tertiary" title={meta(file, 'appliesTo')}>{meta(file, 'appliesTo')}</span></span> },
            { key: 'jurisdiction', title: 'Jurisdiction', width: '190px', render: (file) => <Badge>{meta(file, 'jurisdiction')}</Badge> },
            { key: 'items', title: 'Items', numeric: true, width: '80px', value: (file) => Number(meta(file, 'items') || 0), render: (file) => meta(file, 'items') || '–' },
            { key: 'checked', title: 'Checked', width: '120px', render: (file) => formatDate(meta(file, 'checked')) },
            {
              key: 'run',
              title: '',
              sortable: false,
              sticky: true,
              render: (file) => (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={(event) => {
                    event.stopPropagation();
                    setChecklist(idOf(file));
                    setRunning(true);
                  }}
                >
                  Run check
                </Button>
              ),
            },
          ]}
          empty="No checklists in checklists/."
        />
      </Section>

      <Section title="Checks" count={checks.data?.length ?? 0}>
        {checks.error && <Notice tone="failed">{checks.error}</Notice>}
        <Table<DashboardFile>
          rows={checks.data}
          loading={checks.loading}
          rowKey={(file) => file.path}
          initialSort={{ key: 'date', direction: 'desc' }}
          onRowClick={(file) => setShown(file)}
          selectedKey={shown?.path ?? null}
          caption="Compliance checks"
          minWidth={760}
          columns={[
            { key: 'title', title: 'Check', value: (file) => meta(file, 'title'), render: (file) => <span className="line-clamp-2" title={meta(file, 'title')}>{meta(file, 'title') || file.path}</span> },
            { key: 'jurisdiction', title: 'Jurisdiction', width: '170px', render: (file) => <Badge>{meta(file, 'jurisdiction') || '–'}</Badge> },
            {
              key: 'passed',
              title: 'Met',
              width: '170px',
              value: (file) => Number(meta(file, 'passed')) / Math.max(1, Number(meta(file, 'total'))),
              render: (file) => {
                const passed = Number(meta(file, 'passed'));
                const total = Number(meta(file, 'total'));
                return total > 0 ? (
                  <span className="flex items-center gap-2">
                    <Meter value={passed / total} label={`${passed} of ${total} met`} className="w-20" />
                    <span className="text-caption tabular-nums text-fg-secondary">
                      {passed} of {total}
                    </span>
                  </span>
                ) : (
                  '–'
                );
              },
            },
            { key: 'gaps', title: 'Gaps', numeric: true, width: '80px', value: (file) => Number(meta(file, 'gaps') || 0), render: (file) => meta(file, 'gaps') || '0' },
            { key: 'date', title: 'Date', width: '120px', value: (file) => meta(file, 'date'), render: (file) => formatDate(meta(file, 'date')) },
          ]}
          empty={
            <EmptyState icon={LayersIcon} title="No checks yet" action={<Button onClick={() => setRunning(true)}>Run a check</Button>}>
              Pick a checklist and a document: each item comes back met, partly met or missing, with the fix.
            </EmptyState>
          }
        />
      </Section>
      <Disclaimer />

      <Sheet open={shown !== null} onOpenChange={(value) => !value && setShown(null)} size="lg" title={shown ? meta(shown, 'title') || shown.path : ''} description={shown ? meta(shown, 'jurisdiction') : undefined}>
        {shown && <DocumentView path={shown.path} />}
      </Sheet>

      <Sheet open={running} onOpenChange={setRunning} title="Run a compliance check" description="Checks one document against one checklist, item by item, and lists the gaps first.">
        <div className="flex flex-col gap-4">
          <Field id="checklist" label="Checklist">
            <Select value={checklist} onValueChange={setChecklist}>
              <SelectTrigger id="checklist" className="w-full">
                <SelectValue placeholder="Choose a checklist" />
              </SelectTrigger>
              <SelectContent>
                {list.map((file) => (
                  <SelectItem key={file.path} value={idOf(file)} description={meta(file, 'jurisdiction')}>
                    {meta(file, 'title')}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field id="document" label="Document" hint="A contract in the repository. For a policy, add it as a contract first (type Other).">
            <Select value={document} onValueChange={setDocument}>
              <SelectTrigger id="document" className="w-full">
                <SelectValue placeholder="Choose a document" />
              </SelectTrigger>
              <SelectContent>
                {contracts.map((row) => (
                  <SelectItem key={row.id} value={row.id}>
                    {contractLabel(row)}: {text(row, 'title')}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <div>
            {checklist && document ? (
              <WorkflowButton workflow="run-checklist" inputs={{ checklist, document }} variant="primary" onStarted={() => setRunning(false)}>
                Run check
              </WorkflowButton>
            ) : (
              <Button variant="primary" disabled>
                Run check
              </Button>
            )}
          </div>
          <Disclaimer />
        </div>
      </Sheet>
    </Page>
  );
}
