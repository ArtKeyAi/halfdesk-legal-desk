// The playbook: your standard position per clause type, which every review checks against. Edit any of them here.
import {
  BookIcon,
  Button,
  EmptyState,
  Field,
  Input,
  Notice,
  Page,
  RecordHistory,
  Segmented,
  Sheet,
  Table,
  Textarea,
  upsertRecord,
  useCollection,
  useJsonFile,
  type RecordRow,
} from '@halfdesk/dashboard';
import { useState, type FormEvent } from 'react';
import { Disclaimer } from '../components/Marks';
import { seedPlaybook } from '../components/Onboarding';
import { sentence, slug, text, useProfile } from '../lib';

interface PlaybookFile {
  positions: Array<Record<string, string>>;
}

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
  const playbook = useJsonFile<PlaybookFile>('playbook/default.json');
  const { profile } = useProfile();
  const [shown, setShown] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const rows = positions.data ?? [];
  const row = rows.find((item) => item.id === shown) ?? null;

  async function seed() {
    if (!playbook.data) return;
    setBusy(true);
    setError(null);
    try {
      const dials = { cap_months: String(profile?.cap_months ?? 12), nda_years: String(profile?.nda_years ?? 2), net_days: String(profile?.net_days ?? 30), notice_days: String(profile?.notice_days ?? 60), governing_law: String(profile?.jurisdictionLabel ?? 'your home jurisdiction') };
      await seedPlaybook(playbook.data, dials);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Page
      title="Playbook"
      description="Your standard positions. Every review and NDA triage checks contracts against them, and redlines use your preferred language."
      actions={
        <Button variant="primary" onClick={() => setCreating(true)}>
          Add position
        </Button>
      }
    >
      {(positions.error || error) && <Notice tone="failed">{positions.error ?? error}</Notice>}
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
              <Button onClick={() => void seed()} disabled={busy || !playbook.data}>
                {busy ? 'Writing…' : 'Start from the standard playbook'}
              </Button>
            }
          >
            Reviews check contracts against your positions. Start from the standard one (15 clause types) and edit it to fit.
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
