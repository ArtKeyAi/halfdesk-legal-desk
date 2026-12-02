// The repository: every contract, searchable by counterparty, title, tag or governing law, filtered by type, status
// and risk; a row opens the contract.
import {
  Button,
  EmptyState,
  DocumentIcon,
  Notice,
  Page,
  SearchInput,
  Sheet,
  Table,
  Toolbar,
  useCollection,
  type RecordRow,
} from '@halfdesk/dashboard';
import { useMemo, useState } from 'react';
import { ContractSheet, NextStep } from '../components/ContractSheet';
import { useDeskState } from '../components/DeskState';
import { DropZone } from '../components/DropZone';
import { Filter } from '../components/Filter';
import { ContractStatus, DateCell, Disclaimer, Risk, Verdict, WRAP } from '../components/Marks';
import { STOP } from '../components/RowActions';
import { isIso, KIND_LABEL, kindLabel, money, num, sentence, text } from '../lib';

const STATUSES = ['new', 'extracted', 'in review', 'reviewed', 'negotiating', 'draft', 'signed', 'active', 'expired', 'terminated', 'declined'];

export function Contracts() {
  const contracts = useCollection('contracts', { limit: 1000 });
  const { openContract, setOpenContract } = useDeskState();
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState('all');
  const [status, setStatus] = useState('all');
  const [risk, setRisk] = useState('all');
  const [tag, setTag] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const rows = contracts.data ?? [];

  const tags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const row of rows) for (const item of text(row, 'tags').split(',').map((t) => t.trim()).filter(Boolean)) counts.set(item, (counts.get(item) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12);
  }, [rows]);

  const shown = rows.filter((row) => {
    if (kind !== 'all' && text(row, 'kind') !== kind) return false;
    if (status !== 'all' && text(row, 'status') !== status) return false;
    if (risk !== 'all' && text(row, 'risk') !== risk) return false;
    if (tag && !text(row, 'tags').split(',').map((t) => t.trim()).includes(tag)) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return ['title', 'counterparty', 'tags', 'governingLaw', 'parties', 'summary', 'owner', 'matter'].some((key) => text(row, key).toLowerCase().includes(q)) || row.id.includes(q);
  });
  const filtered = query || kind !== 'all' || status !== 'all' || risk !== 'all' || tag;

  return (
    <Page
      title="Contracts"
      description="Every contract, from the moment it arrives to its renewal. Files stay on this computer."
      actions={
        <Button variant="primary" onClick={() => setAdding(true)}>
          Add contracts
        </Button>
      }
    >
      <Toolbar
        end={
          filtered ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setQuery('');
                setKind('all');
                setStatus('all');
                setRisk('all');
                setTag(null);
              }}
            >
              Clear filters
            </Button>
          ) : undefined
        }
      >
        <SearchInput value={query} onChange={setQuery} placeholder="Search counterparty, title, law" className="w-72 max-w-full" />
        <Filter label="Type" value={kind} onChange={setKind} options={Object.entries(KIND_LABEL).map(([value, label]) => ({ value, label }))} />
        <Filter label="Status" value={status} onChange={setStatus} options={STATUSES.map((value) => ({ value, label: sentence(value) }))} />
        <Filter label="Risk" value={risk} onChange={setRisk} options={['critical', 'high', 'medium', 'low'].map((value) => ({ value, label: sentence(value) }))} />
      </Toolbar>
      {tags.length > 0 && (
        <div className="flex min-w-0 flex-wrap items-center gap-2" aria-label="Tags">
          {tags.map(([item, n]) => (
            <button
              key={item}
              type="button"
              aria-pressed={tag === item}
              onClick={() => setTag(tag === item ? null : item)}
              title={item}
              className={`inline-flex max-w-60 min-w-0 items-center gap-1 rounded-sm border px-2 py-0.5 text-caption transition-colors duration-120 ease-out ${tag === item ? 'border-border-strong bg-bg-emphasis text-fg' : 'border-border bg-bg text-fg-secondary hover:bg-bg-muted'}`}
            >
              <span className="truncate">{item}</span>
              <span className="shrink-0 tabular-nums text-fg-tertiary">{n}</span>
            </button>
          ))}
        </div>
      )}
      {contracts.error && <Notice tone="failed">{contracts.error}</Notice>}
      <Table<RecordRow>
        rows={shown}
        loading={contracts.loading}
        rowKey={(row) => row.id}
        initialSort={{ key: 'end', direction: 'asc' }}
        onRowClick={(row) => setOpenContract(row.id)}
        selectedKey={openContract}
        minWidth={860}
        caption="Contracts"
        columns={[
          {
            key: 'counterparty',
            title: 'Counterparty',
            value: (row) => text(row, 'counterparty') || text(row, 'title'),
            render: (row) => (
              // Clamped, not truncated: the column narrows at 1024px (the words wrap) and widens when there's room.
              <span className="flex min-w-0 max-w-96 flex-col">
                <span className="line-clamp-2 text-fg" style={WRAP} title={text(row, 'counterparty') || row.id}>
                  {text(row, 'counterparty') || '–'}
                </span>
                <span className="line-clamp-1 text-caption text-fg-tertiary" style={WRAP} title={[text(row, 'title'), text(row, 'governingLaw') && `Governing law: ${text(row, 'governingLaw')}`].filter(Boolean).join(' · ')}>
                  {[text(row, 'title') || row.id, text(row, 'governingLaw')].filter(Boolean).join(' · ')}
                </span>
              </span>
            ),
          },
          { key: 'kind', title: 'Type', width: '95px', value: (row) => kindLabel(text(row, 'kind')), render: (row) => kindLabel(text(row, 'kind')) },
          { key: 'status', title: 'Status', width: '120px', render: (row) => <ContractStatus row={row} /> },
          { key: 'risk', title: 'Risk', width: '120px', value: (row) => ['critical', 'high', 'medium', 'low'].indexOf(text(row, 'risk')), render: (row) => (text(row, 'kind') === 'nda' && text(row, 'nda') ? <Verdict value={text(row, 'nda')} /> : <Risk value={text(row, 'risk')} />) },
          { key: 'value', title: 'Value', numeric: true, width: '100px', value: (row) => num(row, 'value') ?? -1, render: (row) => money(row) },
          { key: 'end', title: 'Ends', width: '115px', value: (row) => (isIso(text(row, 'end')) ? text(row, 'end') : 'No date'), render: (row) => <DateCell value={text(row, 'end')} /> },
          { key: 'next', title: '', sortable: false, sticky: true, render: (row) => <span className="inline-flex justify-end" {...STOP}><NextStep row={row} size="sm" /></span> },
        ]}
        empty={
          filtered ? (
            'No contracts match. Clear the filters to see them all.'
          ) : (
            <EmptyState icon={DocumentIcon} title="No contracts yet" action={<Button onClick={() => setAdding(true)}>Add contracts</Button>}>
              Drop DOCX or PDF files to file them here, with their dates and terms read for you.
            </EmptyState>
          )
        }
      />
      <Disclaimer />
      <ContractSheet id={openContract} open={openContract !== null} onOpenChange={(open) => !open && setOpenContract(null)} />
      <Sheet open={adding} onOpenChange={setAdding} title="Add contracts" description="Each file is filed with its text and the dates and terms found in it.">
        <DropZone
          onOpen={(id) => {
            setAdding(false);
            setOpenContract(id);
          }}
        />
      </Sheet>
    </Page>
  );
}
