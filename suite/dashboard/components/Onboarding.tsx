// The first run, inside the Desk: welcome and the "not legal advice" note, the organisation, the playbook's five
// dials, email (optional), and a first quick win. Each step saves desk/profile.md, so a reload resumes it.
import {
  ActionButton,
  Approvals,
  Button,
  Field,
  Input,
  Notice,
  readFile,
  runAction,
  Segmented,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  upsertRecord,
  useApprovals,
  useJsonFile,
  writeFile,
} from '@halfdesk/dashboard';
import { useState, type ReactNode } from 'react';
import { frontmatter, PROFILE_PATH, todayIso, type Profile } from '../lib';
import { DropZone, ThenTriage } from './DropZone';

export const JURISDICTIONS: Array<{ value: string; label: string; law: string }> = [
  { value: 'US-Delaware', label: 'United States: Delaware', law: 'the State of Delaware' },
  { value: 'US-California', label: 'United States: California', law: 'the State of California' },
  { value: 'US-New York', label: 'United States: New York', law: 'the State of New York' },
  { value: 'US-Texas', label: 'United States: Texas', law: 'the State of Texas' },
  { value: 'US-Washington', label: 'United States: Washington', law: 'the State of Washington' },
  { value: 'US-Oregon', label: 'United States: Oregon', law: 'the State of Oregon' },
  { value: 'UK-England and Wales', label: 'United Kingdom: England and Wales', law: 'England and Wales' },
  { value: 'IE-Ireland', label: 'Ireland', law: 'Ireland' },
  { value: 'DE-Germany', label: 'Germany', law: 'the Federal Republic of Germany' },
  { value: 'NL-Netherlands', label: 'Netherlands', law: 'the Netherlands' },
  { value: 'CA-Ontario', label: 'Canada: Ontario', law: 'the Province of Ontario' },
  { value: 'AU-New South Wales', label: 'Australia: New South Wales', law: 'New South Wales' },
  { value: 'SG-Singapore', label: 'Singapore', law: 'Singapore' },
];

const STEPS = ['welcome', 'organisation', 'playbook', 'connect', 'start'] as const;
type Step = (typeof STEPS)[number];

interface PlaybookFile {
  positions: Array<Record<string, string>>;
}

export async function saveProfile(profile: Profile, body = '') {
  await writeFile({ path: PROFILE_PATH, text: `${frontmatter({ ...profile, updated: todayIso() })}\n${body || 'Your organisation, as Legal Desk and its agents see it. Edit it in Settings.'}\n` });
}

/** Writes the standard playbook into `positions`, with the dials filled in. */
export async function seedPlaybook(playbook: PlaybookFile, dials: Record<string, string>) {
  for (const position of playbook.positions) {
    const fields: Record<string, string> = {};
    for (const [key, value] of Object.entries(position)) fields[key] = typeof value === 'string' ? value.replace(/\{\{(\w+)\}\}/g, (_, name: string) => dials[name] ?? name) : value;
    await upsertRecord({ collection: 'positions', id: fields.clause, fields });
  }
}

function Choice<T extends string>({ id, label, value, onChange, options, hint }: { id: string; label: string; value: T; onChange: (value: T) => void; options: Array<{ value: T; label: string }>; hint?: string }) {
  return (
    <Field id={id} label={label} hint={hint}>
      <Segmented aria-label={label} value={value} onValueChange={onChange} options={options} className="w-fit max-w-full" />
    </Field>
  );
}

/** One step, as a form: Enter does what the step's primary button does (it's the submit button). */
function Frame({ step, title, intro, children, actions, onSubmit }: { step: Step; title: string; intro: ReactNode; children?: ReactNode; actions: ReactNode; onSubmit: () => void }) {
  const index = STEPS.indexOf(step);
  return (
    <form
      className="mx-auto flex w-full max-w-[640px] flex-col gap-8 py-8"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <div className="flex flex-col gap-3">
        <p className="text-caption text-fg-tertiary tabular-nums">
          Step {index + 1} of {STEPS.length}
        </p>
        <div className="flex gap-1" aria-hidden>
          {STEPS.map((name, i) => (
            <span key={name} className="h-1 flex-1 rounded-full" style={{ background: i <= index ? 'var(--fg)' : 'var(--border)' }} />
          ))}
        </div>
        <h1 className={index === 0 ? 'text-display text-fg' : 'text-title text-fg'}>{title}</h1>
        <div className="text-body text-fg-secondary">{intro}</div>
      </div>
      {children && <div className="flex flex-col gap-5">{children}</div>}
      <div className="flex flex-wrap items-center gap-2">{actions}</div>
    </form>
  );
}

export function Onboarding({ profile }: { profile: Profile | null }) {
  const start = STEPS.includes(profile?.onboarding as Step) ? (profile!.onboarding as Step) : 'welcome';
  const [step, setStep] = useState<Step>(start);
  const [draft, setDraft] = useState<Profile>({
    company: '',
    role: 'in-house team',
    side: 'customer',
    jurisdiction: 'US-Delaware',
    currency: 'USD',
    email: '',
    signatory: '',
    signatoryTitle: '',
    cap_months: 12,
    nda_years: 2,
    net_days: 30,
    notice_days: 60,
    acknowledged: false,
    ...(profile ?? {}),
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sample, setSample] = useState<{ runId: string } | null>(null);
  const [sampleNote, setSampleNote] = useState<string | null>(null);
  const playbook = useJsonFile<PlaybookFile>('playbook/default.json');
  const asking = (useApprovals().data ?? []).length > 0;
  const set = (patch: Partial<Profile>) => setDraft((current) => ({ ...current, ...patch }));
  const jurisdiction = JURISDICTIONS.find((item) => item.value === draft.jurisdiction);

  async function next(to: Step, work?: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await work?.();
      await saveProfile({ ...draft, jurisdictionLabel: jurisdiction?.law ?? String(draft.jurisdiction ?? ''), onboarding: to });
      setStep(to);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setBusy(false);
    }
  }

  async function trySample() {
    setError(null);
    setSampleNote(null);
    try {
      const { text } = await readFile({ path: 'samples/sample-nda.docx.b64' });
      const path = 'inbox/Sample NDA - Acme Robotics.docx.b64';
      await writeFile({ path, text });
      const result = await runAction('add-contract', { file: path, id: 'sample-acme-nda' });
      if (result.kind === 'run') setSample({ runId: result.run.id });
      setSampleNote('Filing the sample NDA from Acme Robotics, then triaging it against your playbook. The verdict and a redline appear on NDAs.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    }
  }

  const back = (to: Step) => (
    <Button variant="ghost" onClick={() => setStep(to)} disabled={busy}>
      Back
    </Button>
  );

  if (step === 'welcome') {
    return (
      <Frame
        step={step}
        onSubmit={() => draft.acknowledged && !busy && void next('organisation')}
        title="Your legal desk"
        intro={
          <div className="flex flex-col gap-3">
            <p>Legal Desk files your contracts and reads their terms, checks them against your own playbook, triages NDAs, writes redlines in Word and keeps every renewal on time.</p>
            <p>Your contracts stay on this computer. Only the agent you choose reads them, and nothing is sent anywhere without your approval.</p>
          </div>
        }
        actions={
          <Button type="submit" variant="primary" disabled={!draft.acknowledged || busy}>
            Set up my desk
          </Button>
        }
      >
        <label className="flex items-start gap-3 rounded-md border border-border p-4">
          <input type="checkbox" className="mt-1" checked={draft.acknowledged === true} onChange={(event) => set({ acknowledged: event.target.checked })} />
          <span className="flex flex-col gap-1">
            <span className="text-body font-medium text-fg">I understand Legal Desk gives information, not legal advice</span>
            <span className="text-caption text-fg-secondary">Its reviews, redlines and drafts are a strong first pass. Have a qualified lawyer check anything you rely on, especially before you sign.</span>
          </span>
        </label>
      </Frame>
    );
  }

  if (step === 'organisation') {
    return (
      <Frame
        step={step}
        onSubmit={() => String(draft.company ?? '').trim() && !busy && void next('playbook')}
        title="Your organisation"
        intro="Reviews take your side, drafts carry your name, and the playbook uses your law."
        actions={
          <>
            {back('welcome')}
            <Button type="submit" variant="primary" disabled={!String(draft.company ?? '').trim() || busy}>
              Continue
            </Button>
          </>
        }
      >
        <Field id="company" label="Company name" hint="Your legal name, as it appears in contracts.">
          <Input id="company" value={String(draft.company ?? '')} onChange={(event) => set({ company: event.target.value })} placeholder="Harbor & Pine Coffee Co." autoFocus />
        </Field>
        <Choice id="role" label="Who uses Legal Desk" value={String(draft.role) as string} onChange={(role) => set({ role })} options={[{ value: 'in-house team', label: 'An in-house team' }, { value: 'solo lawyer', label: 'A solo lawyer' }, { value: 'founder', label: 'A founder or operator' }]} />
        <Choice id="side" label="Usually, you are the" value={String(draft.side) as string} onChange={(side) => set({ side })} options={[{ value: 'customer', label: 'Customer' }, { value: 'vendor', label: 'Vendor' }, { value: 'both', label: 'Both' }]} hint="Reviews use it when a contract doesn't make your side obvious." />
        <Field id="jurisdiction" label="Home jurisdiction" hint="Your preferred governing law. Every checklist says which jurisdiction it covers.">
          <Select value={String(draft.jurisdiction)} onValueChange={(value) => set({ jurisdiction: value })}>
            <SelectTrigger id="jurisdiction" className="w-full max-w-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {JURISDICTIONS.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field id="signatory" label="Who signs contracts">
            <Input id="signatory" value={String(draft.signatory ?? '')} onChange={(event) => set({ signatory: event.target.value })} placeholder="Name" />
          </Field>
          <Field id="signatoryTitle" label="Their title">
            <Input id="signatoryTitle" value={String(draft.signatoryTitle ?? '')} onChange={(event) => set({ signatoryTitle: event.target.value })} placeholder="Head of Operations" />
          </Field>
          <Field id="currency" label="Currency">
            <Input id="currency" value={String(draft.currency ?? 'USD')} maxLength={3} onChange={(event) => set({ currency: event.target.value.toUpperCase() })} />
          </Field>
          <Field id="email" label="Legal email (optional)" hint="Shown as the notice address in drafts.">
            <Input id="email" type="email" value={String(draft.email ?? '')} onChange={(event) => set({ email: event.target.value })} placeholder="legal@yourcompany.com" />
          </Field>
        </div>
        {error && <Notice tone="failed">{error}</Notice>}
      </Frame>
    );
  }

  if (step === 'playbook') {
    const dials = { cap_months: String(draft.cap_months ?? 12), nda_years: String(draft.nda_years ?? 2), net_days: String(draft.net_days ?? 30), notice_days: String(draft.notice_days ?? 60), governing_law: jurisdiction?.law ?? 'your home jurisdiction' };
    return (
      <Frame
        step={step}
        onSubmit={() => !busy && playbook.data && void next('connect', () => seedPlaybook(playbook.data!, dials))}
        title="Your playbook"
        intro="Every review checks contracts against your positions. Start from the standard playbook (15 clause types) and set the five positions that matter most. You can edit any of them later on Playbook."
        actions={
          <>
            {back('organisation')}
            <Button type="submit" variant="primary" disabled={busy || !playbook.data}>
              {busy ? 'Writing your playbook…' : 'Use this playbook'}
            </Button>
          </>
        }
      >
        <Choice id="cap" label="Liability cap" hint="The most either side can claim, in months of fees." value={dials.cap_months} onChange={(value) => set({ cap_months: Number(value) })} options={['6', '12', '24'].map((value) => ({ value, label: `${value} months` }))} />
        <Choice id="nda" label="NDA term" value={dials.nda_years} onChange={(value) => set({ nda_years: Number(value) })} options={['1', '2', '3', '5'].map((value) => ({ value, label: `${value} ${value === '1' ? 'year' : 'years'}` }))} />
        <Choice id="net" label="Payment terms" value={dials.net_days} onChange={(value) => set({ net_days: Number(value) })} options={['15', '30', '45', '60'].map((value) => ({ value, label: `Net ${value}` }))} />
        <Choice id="notice" label="Notice you need to stop a renewal" value={dials.notice_days} onChange={(value) => set({ notice_days: Number(value) })} options={['30', '60', '90'].map((value) => ({ value, label: `${value} days` }))} />
        <p className="text-caption text-fg-tertiary">Preferred governing law: {dials.governing_law}, from your home jurisdiction.</p>
        {playbook.error && <Notice tone="failed">{playbook.error}</Notice>}
        {error && <Notice tone="failed">{error}</Notice>}
      </Frame>
    );
  }

  if (step === 'connect') {
    return (
      <Frame
        step={step}
        onSubmit={() => !busy && void next('start')}
        title="Email, if you want it"
        intro="Legal Desk works fully without it. With your mail server connected, you can email a redline or a contract for signature from the desk, and every email waits for your approval first."
        actions={
          <>
            {back('playbook')}
            <Button type="submit" variant="primary" disabled={busy}>
              Continue
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3 rounded-md border border-border p-4">
          <p className="text-body text-fg">To connect it, open More → Connect at the top of this window and add your mail server, the address to send from, and its user name and password. Only the send action ever gets the password.</p>
          <div>
            <ActionButton name="check-email">Check email settings</ActionButton>
          </div>
        </div>
      </Frame>
    );
  }

  return (
    <Frame
      step={step}
      onSubmit={() => !busy && void next('done' as Step)}
      title="Start with one contract"
      intro="Drop a contract you're working on, or try the sample NDA to see a verdict and a redline in a minute."
      actions={
        <>
          {back('connect')}
          <Button variant="secondary" onClick={() => void trySample()} disabled={sample !== null}>
            Try a sample NDA
          </Button>
          <Button type="submit" variant="primary" disabled={busy}>
            Go to my desk
          </Button>
        </>
      }
    >
      <DropZone compact />
      {sampleNote && <Notice>{sampleNote}</Notice>}
      {asking && <Approvals />}
      {sample && <ThenTriage runId={sample.runId} contract="sample-acme-nda" onDone={() => undefined} />}
      {error && <Notice tone="failed">{error}</Notice>}
    </Frame>
  );
}
