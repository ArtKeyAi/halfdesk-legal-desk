// One contract, opened from any page: its key terms, issues, documents and files, with the verbs for where it stands.
import {
  ActionButton,
  Button,
  DocumentView,
  formatAgo,
  formatBytes,
  Markdown,
  Notice,
  openFile,
  revealFile,
  Segmented,
  Sheet,
  Skeleton,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  useCollection,
  useDocument,
  useFiles,
  usePages,
  WorkflowButton,
  type DashboardFile,
  type RecordRow,
} from '@halfdesk/dashboard';
import { useMemo, useState, type ReactNode } from 'react';
import { daysUntil, formatDate, isIso, kindLabel, money, num, relativeDays, sentence, text, useToday } from '../lib';
import { useDeskState } from './DeskState';
import { DropZone } from './DropZone';
import { IssueCard } from './IssueCard';
import { ContractStatus, Disclaimer, Risk, Verdict } from './Marks';

function Term({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="text-caption text-fg-tertiary">{label}</dt>
      <dd className="min-w-0 text-body text-fg">{children}</dd>
    </div>
  );
}

/** The verb that moves the contract on, by where it stands. */
export function NextStep({ row, size }: { row: RecordRow; size?: 'sm' | 'md' }) {
  const status = text(row, 'status');
  const kind = text(row, 'kind');
  if (status === 'new') {
    return kind === 'nda' ? (
      <WorkflowButton workflow="triage-nda" collection="contracts" record={row} inputs={{ contract: row.id }} size={size}>
        Triage NDA
      </WorkflowButton>
    ) : (
      <WorkflowButton workflow="extract-terms" collection="contracts" record={row} inputs={{ contract: row.id }} size={size}>
        Read key terms
      </WorkflowButton>
    );
  }
  if (status === 'extracted' || status === 'in review') {
    return kind === 'nda' ? (
      <WorkflowButton workflow="triage-nda" collection="contracts" record={row} inputs={{ contract: row.id }} size={size}>
        Triage NDA
      </WorkflowButton>
    ) : (
      <WorkflowButton workflow="review-contract" collection="contracts" record={row} inputs={{ contract: row.id }} size={size}>
        Review contract
      </WorkflowButton>
    );
  }
  if (status === 'negotiating' && num(row, 'versions') !== null && (num(row, 'versions') ?? 0) > 1) {
    return (
      <WorkflowButton workflow="review-changes" collection="contracts" record={row} inputs={{ contract: row.id }} size={size}>
        Review changes
      </WorkflowButton>
    );
  }
  return null;
}

const DOCS: Array<[string, string]> = [
  ['review.md', 'Review'],
  ['nda-triage.md', 'NDA triage'],
  ['changes-review.md', 'Their changes'],
  ['negotiation-brief.md', 'Negotiation brief'],
  ['signature-check.md', 'Signature check'],
  ['draft.md', 'Draft'],
  ['notice-non-renewal.md', 'Non-renewal notice'],
  ['notice-termination.md', 'Termination notice'],
  ['text.md', 'Full text'],
];

function Documents({ id, files }: { id: string; files: DashboardFile[] }) {
  const present = DOCS.filter(([name]) => files.some((file) => file.path === `contracts/${id}/${name}`));
  const [shown, setShown] = useState<string>(present[0]?.[0] ?? 'text.md');
  const current = present.some(([name]) => name === shown) ? shown : (present[0]?.[0] ?? 'text.md');
  if (present.length === 0) return <p className="text-body text-fg-secondary">No documents yet. Read key terms or review the contract to write them.</p>;
  return (
    <div className="flex flex-col gap-4">
      {present.length > 1 && (
        <Segmented aria-label="Document" value={current} onValueChange={setShown} options={present.map(([value, label]) => ({ value, label }))} className="w-fit max-w-full overflow-x-auto" />
      )}
      <DocumentView path={`contracts/${id}/${current}`} />
    </div>
  );
}

function Files({ files }: { files: DashboardFile[] }) {
  const shown = files
    .filter((file) => /\.(docx|pdf|md|txt)$/i.test(file.path) && !/\/terms\.md$|\/redline-\d+\.md$|\/compare-[^/]+\.md$/.test(file.path))
    .sort((a, b) => b.modifiedAt - a.modifiedAt);
  const describe = (path: string) => {
    const name = path.split('/').pop() ?? path;
    if (/^source\./.test(name)) return 'The original (newest version)';
    if (/^source-rebuilt/.test(name)) return 'Rebuilt from the PDF for redlining';
    if (/^redline-\d+\.docx$/.test(name)) return 'Redline with tracked changes';
    if (/^compare-/.test(name)) return 'Comparison of two versions';
    if (/\/versions\//.test(path)) return `Version ${name.match(/^v(\d+)/)?.[1] ?? ''} as received`;
    return 'Document';
  };
  return (
    <div className="flex flex-col divide-y divide-border rounded-md border border-border">
      {shown.map((file) => (
        <div key={file.path} className="flex min-w-0 items-center justify-between gap-3 px-3 py-2">
          <div className="flex min-w-0 flex-col">
            <span className="truncate text-body" title={file.path}>
              {file.path.split('/').pop()}
            </span>
            <span className="text-caption text-fg-tertiary">
              {describe(file.path)} · {formatBytes(file.size)} · {formatAgo(file.modifiedAt)}
            </span>
          </div>
          <span className="flex shrink-0 gap-1">
            <Button variant="ghost" size="sm" onClick={() => void openFile({ path: file.path })}>
              Open
            </Button>
            <Button variant="ghost" size="sm" onClick={() => void revealFile({ path: file.path })}>
              Show in folder
            </Button>
          </span>
        </div>
      ))}
    </div>
  );
}

function Overview({ row, terms }: { row: RecordRow; terms: string | null }) {
  const noticeBy = text(row, 'noticeBy');
  const today = useToday();
  const left = isIso(noticeBy) ? daysUntil(noticeBy, today) : null;
  const end = text(row, 'end');
  return (
    <div className="flex flex-col gap-6">
      {text(row, 'summary') && <p className="text-body text-fg">{text(row, 'summary')}</p>}
      {row.fields.autoRenew === true && left !== null && left >= 0 && left <= 90 && (
        <Notice>
          Renews automatically unless notice arrives by {formatDate(noticeBy)} ({relativeDays(left)}).
        </Notice>
      )}
      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 lg:grid-cols-3">
        <Term label="Counterparty">{text(row, 'counterparty') || '–'}</Term>
        <Term label="Type">{kindLabel(text(row, 'kind'))}</Term>
        <Term label="We are">{sentence(text(row, 'side') || 'other')}</Term>
        <Term label="Value">{money(row)}</Term>
        <Term label="Effective">{formatDate(text(row, 'effective'))}</Term>
        <Term label="Ends">{formatDate(end)}</Term>
        <Term label="Term">{text(row, 'term') || '–'}</Term>
        <Term label="Renewal">{row.fields.autoRenew === true ? `Automatic${text(row, 'renewalTerm') ? `, ${text(row, 'renewalTerm')}` : ''}` : row.fields.autoRenew === false ? 'None' : '–'}</Term>
        <Term label="Notice by">{noticeBy ? `${formatDate(noticeBy)}${num(row, 'noticeDays') ? ` (${num(row, 'noticeDays')} days)` : ''}` : '–'}</Term>
        <Term label="Governing law">{text(row, 'governingLaw') || '–'}</Term>
        <Term label="Owner">{text(row, 'owner') || '–'}</Term>
        <Term label="Tags">{text(row, 'tags') || '–'}</Term>
      </dl>
      {terms && (
        <section className="flex flex-col gap-2">
          <h3 className="text-title-sm text-fg">Key terms and clauses</h3>
          <Markdown>{terms}</Markdown>
        </section>
      )}
    </div>
  );
}

export function ContractSheet({ id, open, onOpenChange }: { id: string | null; open: boolean; onOpenChange: (open: boolean) => void }) {
  const contracts = useCollection('contracts', { limit: 1000 });
  const row = contracts.data?.find((item) => item.id === id);
  const issues = useCollection('issues', { limit: 1000 }).data?.filter((issue) => issue.fields.contract === id) ?? [];
  const files = useFiles(id ? `contracts/${id}/**` : 'contracts/__none__/*').data ?? [];
  const terms = useDocument(id ? `contracts/${id}/terms.md` : null).data;
  const [tab, setTab] = useState('overview');
  const [adding, setAdding] = useState(false);
  const { go } = usePages();
  const { setFocus } = useDeskState();
  const open_ = issues.filter((issue) => !['accepted', 'resolved', 'rejected'].includes(String(issue.fields.status ?? 'open')));
  const redlines = useMemo(() => files.filter((file) => /\/redline-\d+\.docx$/.test(file.path)).sort((a, b) => b.modifiedAt - a.modifiedAt), [files]);
  const termsBody = terms?.body?.replace(/^>\s*Information, not legal advice.*$/m, '').trim() || null;

  return (
    <Sheet
      open={open && id !== null}
      onOpenChange={onOpenChange}
      size="lg"
      title={row ? text(row, 'title') || row.id : 'Contract'}
      description={
        row ? (
          <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>{text(row, 'counterparty') || 'No counterparty yet'}</span>
            <ContractStatus row={row} />
            {text(row, 'kind') === 'nda' ? <Verdict value={text(row, 'nda')} /> : <Risk value={text(row, 'risk')} />}
          </span>
        ) : undefined
      }
      actions={
        row ? (
          <div className="flex flex-wrap items-center gap-2">
            <NextStep row={row} />
            {open_.length > 0 && (
              <Button
                variant="secondary"
                onClick={() => {
                  setFocus(row.id);
                  onOpenChange(false);
                  go('review');
                }}
              >
                Open in Review
              </Button>
            )}
            {redlines[0] && (
              <Button variant="ghost" onClick={() => void openFile({ path: redlines[0]!.path })}>
                Open redline in Word
              </Button>
            )}
          </div>
        ) : undefined
      }
    >
      {!row ? (
        contracts.loading ? (
          <Skeleton className="h-32 w-full" />
        ) : (
          <Notice tone="failed">This contract isn't in the repository any more.</Notice>
        )
      ) : (
        <div className="flex flex-col gap-6">
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList>
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="issues">Issues{open_.length > 0 ? ` (${open_.length})` : ''}</TabsTrigger>
              <TabsTrigger value="documents">Documents</TabsTrigger>
              <TabsTrigger value="files">Files</TabsTrigger>
            </TabsList>
            <TabsContent value="overview" className="pt-4">
              <Overview row={row} terms={termsBody} />
            </TabsContent>
            <TabsContent value="issues" className="flex flex-col gap-3 pt-4">
              {issues.length === 0 ? (
                <p className="text-body text-fg-secondary">No issues yet. Review the contract to check it against your playbook.</p>
              ) : (
                issues
                  .sort((a, b) => ['escalate', 'negotiate', 'acceptable'].indexOf(String(a.fields.severity)) - ['escalate', 'negotiate', 'acceptable'].indexOf(String(b.fields.severity)))
                  .map((issue) => <IssueCard key={issue.id} row={issue} compact />)
              )}
            </TabsContent>
            <TabsContent value="documents" className="pt-4">
              <Documents id={row.id} files={files} />
            </TabsContent>
            <TabsContent value="files" className="flex flex-col gap-4 pt-4">
              <Files files={files} />
            </TabsContent>
          </Tabs>
          <section className="flex flex-col gap-3 border-t border-border pt-4">
            <h3 className="text-title-sm text-fg">More</h3>
            <div className="flex flex-wrap items-start gap-2">
              <Button variant="secondary" size="sm" onClick={() => setAdding((value) => !value)}>
                {adding ? 'Close' : 'Add their new version'}
              </Button>
              {(num(row, 'versions') ?? 1) > 1 && (
                <ActionButton name="compare-versions" inputs={{ contract: row.id }} size="sm">
                  Compare versions
                </ActionButton>
              )}
              {open_.length > 0 && (
                <WorkflowButton workflow="prep-negotiation" collection="contracts" record={row} inputs={{ contract: row.id }} size="sm" variant="secondary">
                  Prep negotiation
                </WorkflowButton>
              )}
              {text(row, 'counterparty') && (
                <WorkflowButton workflow="vendor-check" inputs={{ counterparty: text(row, 'counterparty') }} size="sm" variant="secondary">
                  Counterparty overview
                </WorkflowButton>
              )}
              {row.fields.autoRenew === true && (
                <WorkflowButton workflow="draft-notice" collection="contracts" record={row} inputs={{ contract: row.id, kind: 'non-renewal' }} size="sm" variant="secondary">
                  Draft non-renewal notice
                </WorkflowButton>
              )}
              <ActionButton name="remove-contract" inputs={{ contract: row.id }} size="sm" variant="ghost">
                Remove contract
              </ActionButton>
            </div>
            {adding && <DropZone compact version={row.id} />}
          </section>
          <Disclaimer />
        </div>
      )}
    </Sheet>
  );
}
