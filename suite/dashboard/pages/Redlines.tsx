// Every redline and comparison Word file, with what each changes; and Compare versions.
import {
  ActionButton,
  Button,
  EmptyState,
  FileDiffIcon,
  Field,
  FolderIcon,
  formatAgo,
  Notice,
  openFile,
  Page,
  revealFile,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Sheet,
  Skeleton,
  Table,
  TextDiff,
  useCollection,
  useFiles,
  useJsonFile,
  WorkflowButton,
  type DashboardFile,
} from '@halfdesk/dashboard';
import { useState } from 'react';
import { EmailRedline } from '../components/EmailRedline';
import { Disclaimer, Severity } from '../components/Marks';
import { STOP } from '../components/RowActions';
import { contractLabel, formatDate, text } from '../lib';

interface RedlineChange {
  issue?: string;
  title?: string;
  clause?: string;
  severity?: string;
  before: string;
  after: string;
  comment?: string;
  placed?: boolean;
  why?: string;
  kind?: 'changed' | 'added' | 'removed';
}
interface ChangeFile {
  title: string;
  file: string;
  date: string;
  rebuilt?: boolean;
  changes: RedlineChange[];
}

const field = (file: DashboardFile, name: string) => file.fields?.[name];
const contractOf = (file: DashboardFile) => file.path.split('/')[1] ?? '';

function Changes({ path }: { path: string }) {
  const data = useJsonFile<ChangeFile>(path.replace(/\.md$/, '.json'));
  if (data.loading && !data.data) return <Skeleton className="h-40 w-full" />;
  if (data.error) return <Notice tone="failed">{data.error}</Notice>;
  const changes = data.data?.changes ?? [];
  if (changes.length === 0) return <p className="text-body text-fg-secondary">No changes.</p>;
  return (
    <div className="flex flex-col gap-4">
      {data.data?.rebuilt && <Notice>The original is a PDF, so this redline was rebuilt from its text: the wording is exact, the layout is plain.</Notice>}
      {changes.map((change, index) => (
        <article key={change.issue ?? index} className="flex flex-col gap-2 rounded-md border border-border p-4">
          <header className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex min-w-0 items-center gap-3">
              {change.severity && <Severity value={change.severity} />}
              <span className="truncate text-body font-medium text-fg" title={change.title}>
                {change.title ?? (change.kind === 'added' ? 'Added' : change.kind === 'removed' ? 'Removed' : 'Changed')}
              </span>
            </span>
            {change.placed === false && <span className="text-caption text-fg-secondary">Not placed: {change.why}</span>}
          </header>
          <TextDiff before={change.before} after={change.after} />
          {change.comment && <p className="text-caption text-fg-tertiary">Comment in Word: {change.comment}</p>}
        </article>
      ))}
    </div>
  );
}

export function Redlines() {
  const redlines = useFiles('contracts/*/redline-*.md', { fields: true });
  const compares = useFiles('contracts/*/compare-*.md', { fields: true });
  const contracts = useCollection('contracts', { limit: 1000 }).data ?? [];
  const [shown, setShown] = useState<DashboardFile | null>(null);
  const [open, setOpen] = useState(false);
  const [comparing, setComparing] = useState(false);
  const [contract, setContract] = useState('');
  const all = [...(redlines.data ?? []), ...(compares.data ?? [])];
  const withVersions = contracts.filter((row) => Number(row.fields.versions ?? 1) > 1);
  const rowOf = (file: DashboardFile) => contracts.find((row) => row.id === contractOf(file));
  const nameOf = (file: DashboardFile) => contractLabel(rowOf(file)) || contractOf(file);
  const docx = (file: DashboardFile) => String(field(file, 'file') ?? file.path.replace(/\.md$/, '.docx'));
  const isRedline = (file: DashboardFile) => /\/redline-\d+\.md$/.test(file.path);

  return (
    <Page
      title="Redlines"
      description="Tracked-changes Word files with a comment on each change, and comparisons of the other side's versions."
      actions={
        <Button variant="primary" onClick={() => setComparing(true)}>
          Compare versions
        </Button>
      }
    >
      {(redlines.error || compares.error) && <Notice tone="failed">{redlines.error ?? compares.error}</Notice>}
      <Table<DashboardFile>
        rows={all}
        loading={redlines.loading || compares.loading}
        rowKey={(file) => file.path}
        initialSort={{ key: 'date', direction: 'desc' }}
        selectedKey={open ? (shown?.path ?? null) : null}
        onRowClick={(file) => {
          setShown(file);
          setOpen(true);
        }}
        caption="Redlines and comparisons"
        columns={[
          {
            key: 'contract',
            title: 'Contract',
            value: nameOf,
            render: (file) => (
              <span className="flex min-w-0 max-w-xs flex-col">
                <span className="truncate text-fg" title={nameOf(file)}>
                  {nameOf(file)}
                </span>
                <span className="truncate text-caption text-fg-tertiary" title={text(rowOf(file), 'title')}>
                  {text(rowOf(file), 'title') || contractOf(file)}
                </span>
              </span>
            ),
          },
          { key: 'kind', title: 'Kind', width: '110px', value: (file) => (isRedline(file) ? 'Redline' : 'Comparison'), render: (file) => (isRedline(file) ? `Redline ${file.path.match(/redline-(\d+)/)?.[1] ?? ''}` : (file.path.match(/compare-(v\d+-v\d+)/)?.[1]?.replace('-', ' to ') ?? 'Comparison')) },
          {
            key: 'changes',
            title: 'Changes',
            width: '170px',
            value: (file) => Number(field(file, 'placed') ?? field(file, 'changed') ?? 0),
            render: (file) =>
              isRedline(file)
                ? `${field(file, 'placed') ?? 0} placed${Number(field(file, 'missed') ?? 0) > 0 ? `, ${field(file, 'missed')} by hand` : ''}`
                : `${field(file, 'changed') ?? 0} changed, ${field(file, 'added') ?? 0} added, ${field(file, 'removed') ?? 0} removed`,
          },
          { key: 'date', title: 'Made', width: '120px', value: (file) => file.modifiedAt, render: (file) => formatDate(String(field(file, 'date') ?? '')) || formatAgo(file.modifiedAt) },
          {
            key: 'open',
            title: '',
            sortable: false,
            sticky: true,
            render: (file) => (
              <span className="flex justify-end gap-1" {...STOP}>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(event) => {
                    event.stopPropagation();
                    void openFile({ path: docx(file) });
                  }}
                >
                  Open in Word
                </Button>
                {isRedline(file) && <EmailRedline row={rowOf(file)} variant="ghost" size="sm" />}
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label="Show in folder"
                  title="Show in folder"
                  onClick={(event) => {
                    event.stopPropagation();
                    void revealFile({ path: docx(file) });
                  }}
                >
                  <FolderIcon aria-hidden />
                </Button>
              </span>
            ),
          },
        ]}
        empty={
          <EmptyState icon={FileDiffIcon} title="No redlines yet">
            Review a contract or triage an NDA, then Make redline writes the Word file with tracked changes here.
          </EmptyState>
        }
      />
      <Disclaimer />

      <Sheet
        open={open && shown !== null}
        onOpenChange={setOpen}
        size="lg"
        title={shown ? String(field(shown, 'title') ?? shown.path) : ''}
        description={shown ? `${nameOf(shown)} · ${formatDate(String(field(shown, 'date') ?? ''))}` : undefined}
        actions={
          shown ? (
            <div className="flex flex-wrap gap-2">
              <Button variant="primary" onClick={() => void openFile({ path: docx(shown) })}>
                Open in Word
              </Button>
              <Button variant="secondary" onClick={() => void revealFile({ path: docx(shown) })}>
                Show in folder
              </Button>
              {isRedline(shown) && <EmailRedline row={rowOf(shown)} />}
              {!isRedline(shown) &&
                (rowOf(shown) ? (
                  <WorkflowButton workflow="review-changes" collection="contracts" record={rowOf(shown)!} inputs={{ contract: contractOf(shown) }} variant="secondary">
                    Review their changes
                  </WorkflowButton>
                ) : (
                  <WorkflowButton workflow="review-changes" inputs={{ contract: contractOf(shown) }} variant="secondary">
                    Review their changes
                  </WorkflowButton>
                ))}
            </div>
          ) : undefined
        }
      >
        {shown && <Changes path={shown.path} />}
      </Sheet>

      <Sheet
        open={comparing}
        onOpenChange={(value) => {
          setComparing(value);
          if (!value) setContract('');
        }}
        title="Compare versions" description="What the other side changed between two versions, as a Word file with tracked changes.">
        {withVersions.length === 0 ? (
          <p className="text-body text-fg-secondary">No contract has two versions yet. Open a contract and add the other side's new version first.</p>
        ) : (
          <div className="flex flex-col gap-4">
            <Field id="compare-contract" label="Contract" hint="Compares the newest version with the one before.">
              <Select value={contract} onValueChange={setContract}>
                <SelectTrigger id="compare-contract" className="w-full">
                  <SelectValue placeholder="Choose a contract" />
                </SelectTrigger>
                <SelectContent>
                  {withVersions.map((row) => (
                    <SelectItem key={row.id} value={row.id}>
                      {contractLabel(row)}: {text(row, 'title')} ({String(row.fields.versions)} versions)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <div>
              {contract ? (
                <ActionButton name="compare-versions" inputs={{ contract }} variant="primary">
                  Compare
                </ActionButton>
              ) : (
                <Button variant="primary" disabled>
                  Compare
                </Button>
              )}
            </div>
          </div>
        )}
      </Sheet>
    </Page>
  );
}
