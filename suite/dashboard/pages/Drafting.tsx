// Drafting: the template library, a guided intake for each, and the drafts it makes (as contracts, status draft).
import {
  Button,
  DocumentView,
  Field,
  Input,
  Notice,
  openFile,
  Page,
  PenIcon,
  EmptyState,
  runAction,
  Section,
  Segmented,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Sheet,
  Switch,
  Table,
  Textarea,
  useCollection,
  useFiles,
  useJsonFile,
  WorkflowButton,
  writeFile,
  type DashboardFile,
  type RecordRow,
} from '@halfdesk/dashboard';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ContractSheet } from '../components/ContractSheet';
import { Disclaimer } from '../components/Marks';
import { STOP } from '../components/RowActions';
import { formatDate, kindLabel, money, text, todayIso, usePreferences, useProfile, type Profile } from '../lib';

interface IntakeField {
  id: string;
  label: string;
  type: 'text' | 'longText' | 'date' | 'number' | 'choice' | 'toggle';
  options?: string[];
  default?: string | number | boolean;
  help?: string;
  required?: boolean;
}
interface Intake {
  title: string;
  steps: Array<{ title: string; fields: IntakeField[] }>;
}

const idOf = (file: DashboardFile) => file.path.replace(/^templates\//, '').replace(/\.md$/, '');
const meta = (file: DashboardFile, name: string) => (file.fields?.[name] === undefined ? '' : String(file.fields[name]));

/** An intake default: `today`, `profile:<field>` (desk/profile.md, with the governing law from the preferences) or `playbook:<number>` (the preferences). */
function resolve(value: IntakeField['default'], profile: Profile | null | undefined): string | number | boolean | undefined {
  if (typeof value !== 'string') return value;
  if (value === 'today') return todayIso();
  const match = value.match(/^(profile|playbook):(\w+)$/);
  if (!match) return value;
  const found = profile?.[match[2]!];
  return found === undefined || found === null ? undefined : (found as string | number | boolean);
}

function IntakeForm({ template, title, onDone }: { template: string; title: string; onDone: (note: string) => void }) {
  const intake = useJsonFile<Intake>(`templates/${template}.intake.json`);
  const { profile: saved } = useProfile();
  const prefs = usePreferences();
  // The playbook's numbers and the governing law are preferences now; the intake's names for them stay.
  const profile: Profile | null | undefined =
    saved === undefined || !prefs.ready ? undefined : { ...(saved ?? {}), jurisdictionLabel: prefs.governingLaw || undefined, cap_months: prefs.capMonths, nda_years: prefs.ndaYears, net_days: prefs.netDays, notice_days: prefs.noticeDays };
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string | number | boolean>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const seeded = useRef(false);

  // Fill in the defaults once, when the questions and the profile have both loaded. A background run that touches
  // the profile or the template later must never reset the step or what was typed.
  useEffect(() => {
    if (seeded.current || !intake.data || profile === undefined) return;
    seeded.current = true;
    const start: Record<string, string | number | boolean> = {};
    for (const group of intake.data.steps) for (const item of group.fields) {
      const value = resolve(item.default, profile);
      if (value !== undefined) start[item.id] = value;
    }
    setAnswers((typed) => ({ ...start, ...typed }));
  }, [intake.data, profile]);

  if (intake.error) return <Notice tone="failed">{intake.error}</Notice>;
  if (!intake.data) return <p className="text-body text-fg-secondary">Loading the questions…</p>;
  const steps = intake.data.steps;
  const current = steps[step]!;
  const missing = current.fields.filter((item) => item.required && (answers[item.id] === undefined || answers[item.id] === ''));
  const last = step === steps.length - 1;

  async function generate() {
    setBusy(true);
    setError(null);
    try {
      const path = `inbox/answers-${template}-${Date.now()}.json`;
      await writeFile({ path, text: JSON.stringify(answers, null, 2) });
      const result = await runAction('generate-draft', { template, answers: path });
      if (result.kind === 'quick' && !result.ok) throw new Error(result.error ?? 'The draft could not be made.');
      onDone(`Drafting the ${title.toLowerCase()}. It appears under Drafts in a moment, ready to open in Word.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setBusy(false);
    }
  }

  const set = (id: string, value: string | number | boolean) => setAnswers((all) => ({ ...all, [id]: value }));
  // Enter goes on to the next step, or makes the draft on the last one, once the step is filled in.
  function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || missing.length > 0) return;
    if (last) void generate();
    else setStep(step + 1);
  }
  return (
    <form className="flex flex-col gap-6" onSubmit={submit}>
      <div className="flex flex-col gap-1">
        <p className="text-caption text-fg-tertiary tabular-nums">
          Step {step + 1} of {steps.length}
        </p>
        <h3 className="text-title-sm text-fg">{current.title}</h3>
      </div>
      <div className="flex flex-col gap-4">
        {current.fields.map((item) => {
          const value = answers[item.id];
          const label = `${item.label}${item.required ? '' : ''}`;
          if (item.type === 'toggle') {
            return (
              <label key={item.id} className="flex items-start gap-3">
                <Switch checked={value === true} onCheckedChange={(checked) => set(item.id, checked)} aria-label={item.label} />
                <span className="flex flex-col">
                  <span className="text-body text-fg">{item.label}</span>
                  {item.help && <span className="text-caption text-fg-tertiary">{item.help}</span>}
                </span>
              </label>
            );
          }
          if (item.type === 'choice' && item.options) {
            return (
              <Field key={item.id} id={item.id} label={label} hint={item.help}>
                <Segmented aria-label={item.label} value={String(value ?? item.options[0])} onValueChange={(next) => set(item.id, next)} options={item.options.map((option) => ({ value: option, label: option }))} className="w-fit max-w-full" />
              </Field>
            );
          }
          return (
            <Field key={item.id} id={item.id} label={label} hint={item.help}>
              {item.type === 'longText' ? (
                <Textarea id={item.id} value={String(value ?? '')} onChange={(event) => set(item.id, event.target.value)} rows={4} />
              ) : (
                <Input id={item.id} type={item.type === 'date' ? 'date' : item.type === 'number' ? 'number' : 'text'} value={String(value ?? '')} onChange={(event) => set(item.id, event.target.value)} />
              )}
            </Field>
          );
        })}
      </div>
      {error && <Notice tone="failed">{error}</Notice>}
      <div className="flex flex-wrap items-center gap-2">
        {step > 0 && (
          <Button variant="ghost" onClick={() => setStep(step - 1)} disabled={busy}>
            Back
          </Button>
        )}
        <Button type="submit" variant="primary" disabled={busy || missing.length > 0}>
          {last ? (busy ? 'Drafting…' : 'Generate draft') : 'Continue'}
        </Button>
        {missing.length > 0 && <span className="text-caption text-fg-tertiary">Fill in {missing.map((item) => item.label.toLowerCase()).join(', ')} to go on.</span>}
      </div>
      <Disclaimer />
    </form>
  );
}

export function Drafting() {
  const templates = useFiles('templates/*.md', { fields: true });
  const drafts = useCollection('contracts', { where: { status: 'draft' }, limit: 1000 });
  const [using, setUsing] = useState<DashboardFile | null>(null);
  const [preview, setPreview] = useState<DashboardFile | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [shown, setShown] = useState<string | null>(null);
  const list = (templates.data ?? []).filter((file) => !/README/i.test(file.path));

  return (
    <Page
      title="Drafting"
      description="Start a contract or a notice from a template: answer a few questions and get a first draft in Word that follows your playbook."
      actions={
        <Button variant="primary" onClick={() => list[0] && setUsing(list[0])} disabled={list.length === 0}>
          Draft from a template
        </Button>
      }
    >
      {note && <Notice>{note}</Notice>}
      <Section title="Templates" count={list.length}>
        {templates.error && <Notice tone="failed">{templates.error}</Notice>}
        <Table<DashboardFile>
          rows={list}
          loading={templates.loading}
          rowKey={(file) => file.path}
          onRowClick={(file) => setPreview(file)}
          selectedKey={preview?.path ?? null}
          caption="Templates"
          columns={[
            { key: 'title', title: 'Template', value: (file) => meta(file, 'title'), render: (file) => <span className="flex min-w-0 max-w-xs flex-col"><span className="truncate text-fg">{meta(file, 'title') || idOf(file)}</span><span className="line-clamp-2 text-caption text-fg-tertiary" title={meta(file, 'description')}>{meta(file, 'description')}</span></span> },
            { key: 'kind', title: 'Type', width: '110px', value: (file) => meta(file, 'kind'), render: (file) => kindLabel(meta(file, 'kind')) },
            { key: 'jurisdiction', title: 'Jurisdiction', width: '200px', render: (file) => <span className="line-clamp-2" title={meta(file, 'jurisdiction')}>{meta(file, 'jurisdiction') || '–'}</span> },
            { key: 'license', title: 'Source', width: '130px', value: (file) => meta(file, 'license'), render: (file) => (meta(file, 'license').startsWith('CC0') ? 'Public domain (CC0)' : 'Legal Desk') },
            {
              key: 'use',
              title: '',
              sortable: false,
              sticky: true,
              width: '140px',
              render: (file) => (
                <span {...STOP}>
                  <Button size="sm" variant="secondary" onClick={() => setUsing(file)}>
                    Use template
                  </Button>
                </span>
              ),
            },
          ]}
          empty="No templates found in templates/."
        />
      </Section>

      <Section title="Drafts" count={drafts.data?.length ?? 0} description="First drafts made from templates. Tailor one to the deal, then open it in Word.">
        <Table<RecordRow>
          rows={drafts.data}
          loading={drafts.loading}
          rowKey={(row) => row.id}
          onRowClick={(row) => setShown(row.id)}
          selectedKey={shown}
          caption="Drafts"
          columns={[
            { key: 'title', title: 'Draft', render: (row) => <span className="block max-w-xs truncate" title={text(row, 'title')}>{text(row, 'title') || row.id}</span> },
            { key: 'value', title: 'Value', numeric: true, width: '120px', value: (row) => Number(row.fields.value ?? 0), render: (row) => money(row) },
            { key: 'effective', title: 'Starts', width: '120px', render: (row) => formatDate(text(row, 'effective')) },
            {
              key: 'actions',
              title: '',
              sortable: false,
              sticky: true,
              width: '230px',
              render: (row) => (
                <span className="flex justify-end gap-1" style={{ minWidth: 200 }} {...STOP}>
                  <WorkflowButton workflow="tailor-draft" collection="contracts" record={row} inputs={{ contract: row.id }} size="sm">
                    Tailor
                  </WorkflowButton>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={(event) => {
                      event.stopPropagation();
                      void openFile({ path: `contracts/${row.id}/source.docx` });
                    }}
                  >
                    Open in Word
                  </Button>
                </span>
              ),
            },
          ]}
          empty={<EmptyState icon={PenIcon} title="No drafts yet">Pick a template above, answer its questions, and the draft lands here.</EmptyState>}
        />
      </Section>
      <Disclaimer />

      <Sheet open={using !== null} onOpenChange={(value) => !value && setUsing(null)} size="lg" title={using ? meta(using, 'title') || idOf(using) : ''} description={using ? meta(using, 'description') : undefined}>
        {using && (
          <div className="flex flex-col gap-6">
            {list.length > 1 && (
              <Field id="template-choice" label="Template">
                <Select value={using.path} onValueChange={(value) => setUsing(list.find((file) => file.path === value) ?? using)}>
                  <SelectTrigger id="template-choice" className="w-full max-w-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {list.map((file) => (
                      <SelectItem key={file.path} value={file.path}>
                        {meta(file, 'title') || idOf(file)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            )}
            <IntakeForm
              key={using.path}
              template={idOf(using)}
              title={meta(using, 'title') || idOf(using)}
              onDone={(message) => {
                setNote(message);
                setUsing(null);
              }}
            />
          </div>
        )}
      </Sheet>
      <Sheet
        open={preview !== null}
        onOpenChange={(value) => !value && setPreview(null)}
        size="lg"
        title={preview ? meta(preview, 'title') || idOf(preview) : ''}
        description={preview ? meta(preview, 'source') : undefined}
        actions={
          preview ? (
            <Button
              variant="primary"
              onClick={() => {
                setUsing(preview);
                setPreview(null);
              }}
            >
              Use template
            </Button>
          ) : undefined
        }
      >
        {preview && <DocumentView path={preview.path} />}
      </Sheet>
      <ContractSheet id={shown} open={shown !== null} onOpenChange={(value) => !value && setShown(null)} />
    </Page>
  );
}
