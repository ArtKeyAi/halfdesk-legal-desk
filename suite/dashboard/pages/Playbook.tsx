// The playbook: your standard position per clause type, which every review checks against. Edit any of them here.
// It starts from the standard playbook (the seed-playbook action, set to your preferences) or from your own: a file
// you import, or the link you gave in the setup, which the import-playbook workflow turns into positions.
import {
  ActionButton,
  BookIcon,
  Button,
  EmptyState,
  Field,
  ImportButton,
  Input,
  Notice,
  Page,
  RecordHistory,
  Segmented,
  Sheet,
  startRun,
  Table,
  Textarea,
  upsertRecord,
  useCollection,
  WorkflowButton,
  type ImportedFile,
  type RecordRow,
} from '@halfdesk/dashboard';
import { useState, type FormEvent } from 'react';
import { Disclaimer } from '../components/Marks';
import { sentence, slug, text, usePreferences } from '../lib';

const PLAYBOOK_FILES = ['docx', 'pdf', 'md', 'txt'];

const FIELDS: Array<[string, string, string]> = [
  ['standard', 'Standard position', 'What you ask for, and accept without discussion.'],
  ['acceptable', 'Acceptable range', 'What you can agree to without escalating.'],
  ['escalate', 'Escalate when', 'What needs a lawyer or a business decision.'],
  ['preferred', 'Preferred language', 'The wording redlines put in.'],
  ['fallback', 'Fallback language', 'What you offer if they push back. Never shown to the other side.'],
];

// Keyed by the position, so it fills its form once: a background change to the playbook never wipes what's typed.
function Editor({ row, creating, onDone }: { row: RecordRow | null; creating: boolean; onDone: () => void }) {
  const [form, setForm] = useState<Record<string, string>>(() =>
    row ? Object.fromEntries(Object.entries(row.fields).map(([key, value]) => [key, value === null || value === undefined ? '' : String(value)])) : { priority: 'should-have' },
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (key: string, value: string) => setForm((current) => ({ ...current, [key]: value }));
  async function save(event?: FormEvent) {
    event?.preventDefault();
    if (busy || (creating && !(form.title ?? '').trim())) return;
    setBusy(true);
    setError(null);
    try {
      const clause = row?.id ?? slug(form.title ?? '').replace(/-/g, ' ');
      await upsertRecord({ collection: 'positions', id: clause, fields: { ...form, clause } });
      onDone();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flex flex-col gap-6">
      <form className="flex flex-col gap-4" onSubmit={(event) => void save(event)}>
      {creating && (
        <Field id="pos-title" label="Clause" hint="Such as: Audit rights">
          <Input id="pos-title" value={form.title ?? ''} onChange={(event) => set('title', event.target.value)} autoFocus />
        </Field>
      )}
      <Field id="pos-priority" label="Priority">
        <Segmented aria-label="Priority" value={form.priority || 'should-have'} onValueChange={(value) => set('priority', value)} options={['must-have', 'should-have', 'nice-to-have'].map((value) => ({ value, label: sentence(value) }))} className="w-fit" />
      </Field>
      {FIELDS.map(([key, label, hint]) => (
        <Field key={key} id={`pos-${key}`} label={label} hint={hint}>
          <Textarea id={`pos-${key}`} rows={key === 'preferred' || key === 'fallback' ? 4 : 3} value={form[key] ?? ''} onChange={(event) => set(key, event.target.value)} />
        </Field>
      ))}
      <Field id="pos-applies" label="Applies to">
        <Input id="pos-applies" value={form.appliesTo ?? ''} onChange={(event) => set('appliesTo', event.target.value)} placeholder="MSA, SaaS, services" />
      </Field>
      {error && <Notice tone="failed">{error}</Notice>}
      <div>
        <Button type="submit" variant="primary" disabled={busy || (creating && !(form.title ?? '').trim())}>
          Save position
        </Button>
      </div>
      </form>
      {row && (
        <section className="flex flex-col gap-2 border-t border-border pt-4">
          <h3 className="text-title-sm text-fg">Changes</h3>
          <RecordHistory collection="positions" id={row.id} />
        </section>
      )}
    </div>
  );
}

export function Playbook() {
  const positions = useCollection('positions', { limit: 1000 });
  const { playbookLink } = usePreferences();
  const [shown, setShown] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const rows = positions.data ?? [];
  const row = rows.find((item) => item.id === shown) ?? null;

  // An imported file lands in inbox/; the agent reads it and writes the positions.
  async function importFile(files: ImportedFile[]) {
    const file = files[0];
    if (!file) return;
    setError(null);
    try {
      await startRun({ workflow: 'import-playbook', inputs: { source: file.path } });
      setNote(`Reading ${file.name}: its positions appear here as they're written, and the standard ones you have stay.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    }
  }
  const importButton = (
    <ImportButton accept={PLAYBOOK_FILES} multiple={false} title="Import your playbook" onImport={importFile} variant="secondary">
      Import your playbook
    </ImportButton>
  );

  return (
    <Page
      title="Playbook"
      description="Your standard positions. Every review and NDA triage checks contracts against them, and redlines use your preferred language."
      actions={
        <>
          {importButton}
          <Button variant="primary" onClick={() => setCreating(true)}>
            Add position
          </Button>
        </>
      }
    >
      {(positions.error || error) && <Notice tone="failed">{positions.error ?? error}</Notice>}
      {note && <Notice>{note}</Notice>}
      {playbookLink && (
        <Notice
          action={
            <WorkflowButton workflow="import-playbook" inputs={{ source: playbookLink }} size="sm">
              Import from your link
            </WorkflowButton>
          }
        >
          <span className="block max-w-md truncate" title={playbookLink}>
            Your playbook's link: {playbookLink}
          </span>
        </Notice>
      )}
      <Table<RecordRow>
        rows={rows}
        loading={positions.loading}
        rowKey={(item) => item.id}
        onRowClick={(item) => setShown(item.id)}
        selectedKey={shown}
        initialSort={{ key: 'priority', direction: 'asc' }}
        caption="Playbook positions"
        minWidth={760}
        columns={[
          { key: 'title', title: 'Clause', width: '200px', value: (item) => text(item, 'title') || item.id, render: (item) => <span className="block max-w-xs truncate font-medium" title={text(item, 'title')}>{text(item, 'title') || sentence(item.id)}</span> },
          { key: 'standard', title: 'Standard position', render: (item) => <span className="line-clamp-2" title={text(item, 'standard')}>{text(item, 'standard') || '–'}</span> },
          { key: 'priority', title: 'Priority', width: '130px', value: (item) => ['must-have', 'should-have', 'nice-to-have'].indexOf(text(item, 'priority')), render: (item) => sentence(text(item, 'priority')) },
          { key: 'appliesTo', title: 'Applies to', width: '180px', render: (item) => <span className="line-clamp-2" title={text(item, 'appliesTo')}>{text(item, 'appliesTo') || '–'}</span> },
        ]}
        empty={
          <EmptyState
            icon={BookIcon}
            title="No playbook yet"
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <ActionButton name="seed-playbook" variant="primary">
                  Start from the standard playbook
                </ActionButton>
                {importButton}
              </div>
            }
          >
            Reviews check contracts against your positions. Start from the standard one (15 clause types, set to your preferences) and edit it to fit, or import your own.
          </EmptyState>
        }
      />
      <Disclaimer />
      <Sheet open={row !== null || creating} onOpenChange={(value) => !value && (setShown(null), setCreating(false))} size="lg" title={creating ? 'New position' : text(row ?? undefined, 'title') || 'Position'} description={creating ? 'A clause type every review will check.' : text(row ?? undefined, 'appliesTo')}>
        <Editor
          key={creating ? 'new' : (row?.id ?? 'none')}
          row={creating ? null : row}
          creating={creating}
          onDone={() => {
            setShown(null);
            setCreating(false);
          }}
        />
      </Sheet>
    </Page>
  );
}
