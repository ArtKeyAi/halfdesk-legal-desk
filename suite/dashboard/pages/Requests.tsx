// Requests from the team, with their priority, status and approvals; and the matters they belong to. A request opens
// in a sheet where every field can be changed by hand, without an agent.
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
  Button,
  deleteRecord,
  DocumentView,
  EmptyState,
  Field,
  formatAgo,
  InboxIcon,
  Input,
  Notice,
  Page,
  RecordHistory,
  RecordTable,
  SearchInput,
  Section,
  Segmented,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Sheet,
  StatusDot,
  Table,
  Textarea,
  Toolbar,
  upsertRecord,
  useCollection,
  useFiles,
  WorkflowButton,
  type RecordRow,
} from '@halfdesk/dashboard';
import { useMemo, useState, type FormEvent } from 'react';
import { Filter } from '../components/Filter';
import { DateCell, Disclaimer, Due, WRAP } from '../components/Marks';
import { STOP } from '../components/RowActions';
import { contractLabel, isIso, sentence, text, todayIso } from '../lib';

const KINDS = ['contract review', 'nda', 'new contract', 'advice', 'compliance', 'dispute', 'other'];
const PRIORITIES = ['low', 'normal', 'high', 'urgent'];
const STATUSES = ['new', 'triaged', 'in progress', 'waiting', 'done', 'declined'];
const APPROVALS = ['not needed', 'pending', 'approved', 'rejected'];
const RANK: Record<string, number> = { urgent: 0, high: 1, normal: 2, low: 3 };
const CLOSED = new Set(['done', 'declined']);

const kindText = (kind: string) => (kind === 'nda' ? 'NDA' : sentence(kind || 'other'));
const options = (values: string[], label: (value: string) => string = sentence) => values.map((value) => ({ value, label: label(value) }));

function Approval({ row }: { row: RecordRow }) {
  const value = text(row, 'approval');
  if (value === 'pending') {
    return (
      <span className="inline-flex items-center gap-2">
        <StatusDot tone="waiting" />
        Pending
      </span>
    );
  }
  if (value === 'approved') return <span className="text-fg">Approved</span>;
  if (value === 'rejected') return <span className="text-fg-secondary">Rejected</span>;
  return <span className="text-fg-tertiary">Not needed</span>;
}

function Choice({ id, label, value, onChange, values, display = sentence }: { id: string; label: string; value: string; onChange: (value: string) => void; values: string[]; display?: (value: string) => string }) {
  return (
    <Field id={id} label={label}>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {values.map((item) => (
            <SelectItem key={item} value={item}>
              {display(item)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}

/** A link to another row (a contract, a matter) by its name, or none. */
function Link({ id, label, value, onChange, items }: { id: string; label: string; value: string; onChange: (value: string) => void; items: Array<{ id: string; label: string }> }) {
  const known = items.some((item) => item.id === value);
  return (
    <Field id={id} label={label}>
      <Select value={value || 'none'} onValueChange={(next) => onChange(next === 'none' ? '' : next)}>
        <SelectTrigger id={id} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="none">None</SelectItem>
          {!known && value && <SelectItem value={value}>{value}</SelectItem>}
          {items.map((item) => (
            <SelectItem key={item.id} value={item.id}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}

/**
 * A new request, or one being changed by hand. It fills itself once from the row (it's keyed by the request), so a
 * background run touching the row never wipes what's being typed. Enter saves.
 */
function RequestForm({ row, onDone }: { row?: RecordRow; onDone: () => void }) {
  const [form, setForm] = useState(() => ({
    title: text(row, 'title'),
    requester: text(row, 'requester'),
    team: text(row, 'team'),
    kind: text(row, 'kind') || 'contract review',
    priority: text(row, 'priority') || 'normal',
    due: text(row, 'due'),
    status: text(row, 'status') || 'new',
    approval: text(row, 'approval') || 'not needed',
    approver: text(row, 'approver'),
    contract: text(row, 'contract'),
    matter: text(row, 'matter'),
    notes: text(row, 'notes'),
  }));
  const contracts = useCollection('contracts', { limit: 1000 }).data ?? [];
  const matters = useCollection('matters', { limit: 1000 }).data ?? [];
  const [initial] = useState(form);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<typeof form>) => setForm((current) => ({ ...current, ...patch }));
  const editing = row !== undefined;

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!form.title.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      const fields = { ...form, title: form.title.trim(), due: form.due || null, approver: form.approver || null, contract: form.contract || null, matter: form.matter || null };
      if (row) {
        // Only what was changed here, so a triage that ran meanwhile keeps its own changes.
        const changed = Object.fromEntries(Object.entries(fields).filter(([key]) => form[key as keyof typeof form] !== initial[key as keyof typeof form]));
        if (Object.keys(changed).length > 0) await upsertRecord({ collection: 'requests', id: row.id, fields: changed });
      } else {
        const id = `req-${Date.now().toString(36)}`;
        await upsertRecord({ collection: 'requests', id, fields: { id, ...fields, status: 'new', approval: 'not needed' } });
      }
      onDone();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={(event) => void save(event)}>
      <Field id="req-title" label="What's needed">
        <Input id="req-title" value={form.title} onChange={(event) => set({ title: event.target.value })} placeholder="Review the new supplier contract before Friday" autoFocus={!editing} />
      </Field>
      <Field id="req-priority" label="Priority">
        <Segmented aria-label="Priority" value={form.priority} onValueChange={(priority) => set({ priority })} options={options(PRIORITIES)} className="w-fit max-w-full" />
      </Field>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {editing && <Choice id="req-status" label="Status" value={form.status} onChange={(status) => set({ status })} values={STATUSES} />}
        <Field id="req-due" label="Needed by">
          <Input id="req-due" type="date" value={form.due} min={editing ? undefined : todayIso()} onChange={(event) => set({ due: event.target.value })} />
        </Field>
        <Choice id="req-kind" label="Kind" value={form.kind} onChange={(kind) => set({ kind })} values={KINDS} display={kindText} />
        {editing && <Choice id="req-approval" label="Approval" value={form.approval} onChange={(approval) => set({ approval })} values={APPROVALS} />}
        {editing && form.approval !== 'not needed' && (
          <Field id="req-approver" label="Approver">
            <Input id="req-approver" value={form.approver} onChange={(event) => set({ approver: event.target.value })} />
          </Field>
        )}
        <Field id="req-from" label="From">
          <Input id="req-from" value={form.requester} onChange={(event) => set({ requester: event.target.value })} />
        </Field>
        <Field id="req-team" label="Team">
          <Input id="req-team" value={form.team} onChange={(event) => set({ team: event.target.value })} />
        </Field>
        <Link id="req-contract" label="Contract" value={form.contract} onChange={(contract) => set({ contract })} items={contracts.map((item) => ({ id: item.id, label: [contractLabel(item), text(item, 'title')].filter(Boolean).join(' · ') }))} />
        <Link id="req-matter" label="Matter" value={form.matter} onChange={(matter) => set({ matter })} items={matters.map((item) => ({ id: item.id, label: text(item, 'name') || item.id }))} />
      </div>
      <Field id="req-notes" label="Details">
        <Textarea id="req-notes" rows={4} value={form.notes} onChange={(event) => set({ notes: event.target.value })} />
      </Field>
      {error && <Notice tone="failed">{error}</Notice>}
      <div>
        <Button type="submit" variant="primary" disabled={!form.title.trim() || busy}>
          {editing ? (busy ? 'Saving…' : 'Save changes') : 'Add request'}
        </Button>
      </div>
    </form>
  );
}

function RemoveRequest({ row, onDone }: { row: RecordRow; onDone: () => void }) {
  const [error, setError] = useState<string | null>(null);
  async function remove() {
    setError(null);
    try {
      await deleteRecord({ collection: 'requests', id: row.id });
      onDone();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    }
  }
  return (
    <div className="flex flex-col gap-2">
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="ghost" size="sm" className="w-fit">
            Remove request
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogTitle>Remove this request?</AlertDialogTitle>
          <AlertDialogDescription>“{text(row, 'title')}” leaves Requests. Its triage note, if any, stays in the requests folder.</AlertDialogDescription>
          <div className="flex justify-end gap-2 pt-2">
            <AlertDialogCancel asChild>
              <Button variant="secondary">Keep it</Button>
            </AlertDialogCancel>
            <AlertDialogAction asChild>
              <Button variant="primary" onClick={() => void remove()}>
                Remove
              </Button>
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>
      {error && <Notice tone="failed">{error}</Notice>}
    </div>
  );
}

export function Requests() {
  const [view, setView] = useState<'requests' | 'matters'>('requests');
  const [adding, setAdding] = useState(false);
  const [addKey, setAddKey] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [priority, setPriority] = useState('all');
  const [kind, setKind] = useState('all');
  const requests = useCollection('requests', { limit: 1000 });
  const notes = useFiles('requests/*.md', { fields: true }).data ?? [];
  const rows = requests.data ?? [];
  const pending = rows.filter((row) => text(row, 'approval') === 'pending').length;
  const decide = (row: RecordRow, approval: 'approved' | 'rejected') => void upsertRecord({ collection: 'requests', id: row.id, fields: { approval } });
  const noteFor = (row: RecordRow) => notes.find((file) => file.path === `requests/${row.id}.md`);
  const open = rows.find((row) => row.id === openId);

  // Open ones first, by priority, then by the date they're needed.
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows
      .filter((row) => {
        if (status !== 'all' && text(row, 'status') !== status) return false;
        if (priority !== 'all' && text(row, 'priority') !== priority) return false;
        if (kind !== 'all' && text(row, 'kind') !== kind) return false;
        return !q || ['title', 'requester', 'team', 'notes', 'matter'].some((key) => text(row, key).toLowerCase().includes(q));
      })
      .sort(
        (a, b) =>
          Number(CLOSED.has(text(a, 'status'))) - Number(CLOSED.has(text(b, 'status'))) ||
          (RANK[text(a, 'priority')] ?? 2) - (RANK[text(b, 'priority')] ?? 2) ||
          (text(a, 'due') || '9999').localeCompare(text(b, 'due') || '9999'),
      );
  }, [rows, query, status, priority, kind]);
  const filtered = query || status !== 'all' || priority !== 'all' || kind !== 'all';

  const startAdding = () => {
    setAddKey((key) => key + 1);
    setAdding(true);
  };

  return (
    <Page
      title="Requests"
      description="What the team asks of legal: sorted by priority, with approvals where someone has to sign off."
      actions={
        <Button variant="primary" onClick={startAdding}>
          New request
        </Button>
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented aria-label="View" value={view} onValueChange={setView} options={[{ value: 'requests', label: 'Requests' }, { value: 'matters', label: 'Matters' }]} />
        {pending > 0 && <p className="text-body text-fg-secondary">{pending} waiting for an approval</p>}
      </div>
      {view === 'requests' ? (
        <>
          <Toolbar
            end={
              filtered ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setQuery('');
                    setStatus('all');
                    setPriority('all');
                    setKind('all');
                  }}
                >
                  Clear filters
                </Button>
              ) : undefined
            }
          >
            <SearchInput value={query} onChange={setQuery} placeholder="Search requests" className="w-64 max-w-full" />
            <Filter label="Status" value={status} onChange={setStatus} options={options(STATUSES)} className="w-36" />
            <Filter label="Priority" value={priority} onChange={setPriority} options={options(PRIORITIES)} className="w-36" />
            <Filter label="Kind" value={kind} onChange={setKind} options={options(KINDS, kindText)} className="w-44" />
          </Toolbar>
          {requests.error && <Notice tone="failed">{requests.error}</Notice>}
          <Table<RecordRow>
            rows={shown}
            loading={requests.loading}
            rowKey={(row) => row.id}
            onRowClick={(row) => setOpenId(row.id)}
            selectedKey={openId}
            caption="Requests"
            columns={[
              {
                key: 'title',
                title: 'Request',
                render: (row) => (
                  <span className="flex min-w-0 max-w-96 flex-col">
                    <span className="line-clamp-2 text-fg" style={WRAP} title={text(row, 'title')}>
                      {text(row, 'title')}
                    </span>
                    <span className="line-clamp-1 text-caption text-fg-tertiary" style={WRAP}>{[kindText(text(row, 'kind')), [text(row, 'requester'), text(row, 'team')].filter(Boolean).join(', ')].filter(Boolean).join(' · ')}</span>
                  </span>
                ),
              },
              { key: 'priority', title: 'Priority', width: '100px', value: (row) => RANK[text(row, 'priority')] ?? 2, render: (row) => (text(row, 'priority') === 'urgent' ? <Due status="urgent" /> : sentence(text(row, 'priority') || 'normal')) },
              { key: 'due', title: 'Needed by', width: '120px', value: (row) => (isIso(text(row, 'due')) ? text(row, 'due') : 'No date'), render: (row) => <DateCell value={text(row, 'due')} /> },
              { key: 'status', title: 'Status', width: '110px', render: (row) => sentence(text(row, 'status') || 'new') },
              { key: 'approval', title: 'Approval', width: '110px', value: (row) => APPROVALS.indexOf(text(row, 'approval')), render: (row) => <Approval row={row} /> },
              {
                key: 'actions',
                title: '',
                sortable: false,
                sticky: true,
                render: (row) => (
                  <span className="flex justify-end gap-1" {...STOP}>
                    {text(row, 'approval') === 'pending' ? (
                      <>
                        <Button size="sm" variant="secondary" onClick={() => decide(row, 'approved')}>
                          Approve
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => decide(row, 'rejected')}>
                          Reject
                        </Button>
                      </>
                    ) : text(row, 'status') === 'new' ? (
                      <WorkflowButton workflow="triage-request" collection="requests" record={row} inputs={{ request: row.id }} size="sm">
                        Triage
                      </WorkflowButton>
                    ) : noteFor(row) ? (
                      <Button size="sm" variant="ghost" onClick={() => setNote(noteFor(row)!.path)}>
                        Read note
                      </Button>
                    ) : null}
                  </span>
                ),
              },
            ]}
            empty={
              filtered ? (
                'No requests match. Clear the filters to see them all.'
              ) : (
                <EmptyState icon={InboxIcon} title="No requests yet" action={<Button onClick={startAdding}>New request</Button>}>
                  Log what the team asks for, and Triage sorts it and drafts the reply.
                </EmptyState>
              )
            }
          />
        </>
      ) : (
        <Section title="Matters" description="Files of related work: a client, a deal, a dispute.">
          <RecordTable
            collection="matters"
            fields={['name', 'kind', 'status', 'client', 'owner', 'nextStep']}
            render={{ kind: (row) => sentence(text(row, 'kind')), status: (row) => sentence(text(row, 'status')), nextStep: (row) => <span className="line-clamp-2" title={text(row, 'nextStep')}>{text(row, 'nextStep') || '–'}</span> }}
            search={{ fields: ['name', 'client', 'owner', 'nextStep'], placeholder: 'Search matters' }}
            filters={[{ field: 'status' }, { field: 'kind' }]}
            details="sheet"
            empty="No matters yet. Matters group requests and contracts by client, deal or dispute."
          />
        </Section>
      )}
      <Disclaimer />

      <Sheet open={adding} onOpenChange={setAdding} title="New request" description="Log it here; Triage sorts it and drafts a reply.">
        <RequestForm key={addKey} onDone={() => setAdding(false)} />
      </Sheet>
      <Sheet
        open={open !== undefined}
        onOpenChange={(value) => !value && setOpenId(null)}
        size="lg"
        title={open ? text(open, 'title') || 'Request' : ''}
        description={open ? [kindText(text(open, 'kind')), [text(open, 'requester'), text(open, 'team')].filter(Boolean).join(', '), `logged ${formatAgo(open.createdAt)}`].filter(Boolean).join(' · ') : undefined}
        actions={
          open && (text(open, 'status') === 'new' || noteFor(open)) ? (
            <div className="flex flex-wrap gap-2">
              {text(open, 'status') === 'new' && (
                <WorkflowButton workflow="triage-request" collection="requests" record={open} inputs={{ request: open.id }} variant="secondary">
                  Triage
                </WorkflowButton>
              )}
              {noteFor(open) && (
                <Button variant="secondary" onClick={() => setNote(noteFor(open)!.path)}>
                  Read triage note
                </Button>
              )}
            </div>
          ) : undefined
        }
      >
        {open && (
          <div className="flex flex-col gap-6">
            <RequestForm key={open.id} row={open} onDone={() => setOpenId(null)} />
            <section className="flex flex-col gap-2 border-t border-border pt-4">
              <h3 className="text-title-sm text-fg">Changes</h3>
              <RecordHistory collection="requests" id={open.id} />
            </section>
            <RemoveRequest row={open} onDone={() => setOpenId(null)} />
          </div>
        )}
      </Sheet>
      <Sheet open={note !== null} onOpenChange={(value) => !value && setNote(null)} size="lg" title="Triage note">
        {note && <DocumentView path={note} />}
      </Sheet>
    </Page>
  );
}
