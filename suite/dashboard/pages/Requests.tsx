// Requests from the team, with their priority, status and approvals; and the matters they belong to.
import {
  Button,
  DocumentView,
  EmptyState,
  Field,
  InboxIcon,
  Input,
  Notice,
  Page,
  RecordTable,
  Section,
  Segmented,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Sheet,
  Textarea,
  upsertRecord,
  useCollection,
  useFiles,
  WorkflowButton,
  type RecordRow,
} from '@dashagent/dashboard';
import { useState } from 'react';
import { Disclaimer, Due } from '../components/Marks';
import { formatDate, sentence, text, todayIso } from '../lib';

const KINDS = ['contract review', 'nda', 'new contract', 'advice', 'compliance', 'dispute', 'other'];
const PRIORITIES = ['low', 'normal', 'high', 'urgent'];

function Approval({ row }: { row: RecordRow }) {
  const value = text(row, 'approval');
  if (value === 'pending') return <Due status="due soon" />;
  return <span className={value === 'approved' ? 'text-fg' : 'text-fg-tertiary'}>{sentence(value || 'not needed')}</span>;
}

function NewRequest({ onDone }: { onDone: () => void }) {
  const [form, setForm] = useState({ title: '', requester: '', team: '', kind: 'contract review', priority: 'normal', due: '', notes: '' });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<typeof form>) => setForm((current) => ({ ...current, ...patch }));
  async function save() {
    setBusy(true);
    setError(null);
    try {
      const id = `req-${Date.now().toString(36)}`;
      await upsertRecord({ collection: 'requests', id, fields: { id, ...form, due: form.due || null, status: 'new', approval: 'not needed' } });
      onDone();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flex flex-col gap-4">
      <Field id="req-title" label="What's needed">
        <Input id="req-title" value={form.title} onChange={(event) => set({ title: event.target.value })} placeholder="Review the new supplier contract before Friday" autoFocus />
      </Field>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field id="req-from" label="From">
          <Input id="req-from" value={form.requester} onChange={(event) => set({ requester: event.target.value })} />
        </Field>
        <Field id="req-team" label="Team">
          <Input id="req-team" value={form.team} onChange={(event) => set({ team: event.target.value })} />
        </Field>
        <Field id="req-kind" label="Kind">
          <Select value={form.kind} onValueChange={(kind) => set({ kind })}>
            <SelectTrigger id="req-kind" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {KINDS.map((kind) => (
                <SelectItem key={kind} value={kind}>
                  {sentence(kind)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field id="req-due" label="Needed by">
          <Input id="req-due" type="date" value={form.due} min={todayIso()} onChange={(event) => set({ due: event.target.value })} />
        </Field>
      </div>
      <Field id="req-priority" label="Priority">
        <Segmented aria-label="Priority" value={form.priority} onValueChange={(priority) => set({ priority })} options={PRIORITIES.map((value) => ({ value, label: sentence(value) }))} className="w-fit" />
      </Field>
      <Field id="req-notes" label="Details">
        <Textarea id="req-notes" rows={4} value={form.notes} onChange={(event) => set({ notes: event.target.value })} />
      </Field>
      {error && <Notice tone="failed">{error}</Notice>}
      <div>
        <Button variant="primary" disabled={!form.title.trim() || busy} onClick={() => void save()}>
          Add request
        </Button>
      </div>
    </div>
  );
}

export function Requests() {
  const [view, setView] = useState<'requests' | 'matters'>('requests');
  const [adding, setAdding] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const notes = useFiles('requests/*.md', { fields: true }).data ?? [];
  const pending = useCollection('requests', { where: { approval: 'pending' }, limit: 1 }).total ?? 0;
  const decide = (row: RecordRow, approval: 'approved' | 'rejected') => void upsertRecord({ collection: 'requests', id: row.id, fields: { approval } });
  const noteFor = (row: RecordRow) => notes.find((file) => file.path === `requests/${row.id}.md`);

  return (
    <Page
      title="Requests"
      description="What the team asks of legal: sorted by priority, with approvals where someone has to sign off."
      actions={
        <Button variant="primary" onClick={() => setAdding(true)}>
          New request
        </Button>
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented aria-label="View" value={view} onValueChange={setView} options={[{ value: 'requests', label: 'Requests' }, { value: 'matters', label: 'Matters' }]} />
        {pending > 0 && <p className="text-body text-fg-secondary">{pending} waiting for an approval</p>}
      </div>
      {view === 'requests' ? (
        <RecordTable
          collection="requests"
          fields={['title', 'kind', 'priority', 'due', 'status', 'approval']}
          render={{
            title: (row) => (
              <span className="flex min-w-0 max-w-xs flex-col">
                <span className="line-clamp-2" title={text(row, 'title')}>
                  {text(row, 'title')}
                </span>
                <span className="truncate text-caption text-fg-tertiary">{[text(row, 'requester'), text(row, 'team')].filter(Boolean).join(', ') || 'Unknown'}</span>
              </span>
            ),
            priority: (row) => (text(row, 'priority') === 'urgent' ? <Due status="urgent" /> : sentence(text(row, 'priority'))),
            due: (row) => formatDate(text(row, 'due')),
            status: (row) => sentence(text(row, 'status')),
            approval: (row) => <Approval row={row} />,
            kind: (row) => (text(row, 'kind') === 'nda' ? 'NDA' : sentence(text(row, 'kind'))),
          }}
          search={{ fields: ['title', 'requester', 'team', 'notes', 'matter'], placeholder: 'Search requests' }}
          filters={[{ field: 'status' }, { field: 'priority' }, { field: 'kind' }]}
          details="sheet"
          rowActions={(row) => (
            <>
              {text(row, 'approval') === 'pending' && (
                <>
                  <Button size="sm" variant="secondary" onClick={() => decide(row, 'approved')}>
                    Approve
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => decide(row, 'rejected')}>
                    Reject
                  </Button>
                </>
              )}
              {text(row, 'status') === 'new' && (
                <WorkflowButton workflow="triage-request" collection="requests" record={row} inputs={{ request: row.id }} size="sm">
                  Triage
                </WorkflowButton>
              )}
              {noteFor(row) && (
                <Button size="sm" variant="ghost" onClick={() => setNote(noteFor(row)!.path)}>
                  Read note
                </Button>
              )}
            </>
          )}
          empty={
            <EmptyState icon={InboxIcon} title="No requests yet" action={<Button onClick={() => setAdding(true)}>New request</Button>}>
              Log what the team asks for, and Triage sorts it and drafts the reply.
            </EmptyState>
          }
        />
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
        <NewRequest onDone={() => setAdding(false)} />
      </Sheet>
      <Sheet open={note !== null} onOpenChange={(value) => !value && setNote(null)} size="lg" title="Triage note">
        {note && <DocumentView path={note} />}
      </Sheet>
    </Page>
  );
}
