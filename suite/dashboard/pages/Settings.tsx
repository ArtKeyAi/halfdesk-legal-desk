// Settings: the organisation, email, schedules and your preferences. Setup itself is Halfdesk's setup chat: Open setup
// and the email buttons open it, and keys go in only there.
import {
  ActionButton,
  Button,
  Field,
  Input,
  Notice,
  Page,
  Parameters,
  Schedules,
  Section,
  Skeleton,
  useSetup,
} from '@halfdesk/dashboard';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Disclaimer } from '../components/Marks';
import { saveProfile, useProfile, type Profile } from '../lib';

export function Settings() {
  const { profile, body } = useProfile();
  const setup = useSetup();
  const [form, setForm] = useState<Profile>({});
  const [saved, setSaved] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const seeded = useRef(false);
  // Filled once from the profile (empty on a new desk): a background run touching it later never wipes what's typed.
  useEffect(() => {
    if (profile === undefined || seeded.current) return;
    seeded.current = true;
    setForm(profile ?? { currency: 'USD' });
  }, [profile]);
  const set = (patch: Partial<Profile>) => setForm((current) => ({ ...current, ...patch }));
  const [setupError, setSetupError] = useState<string | null>(null);
  // The app's setup chat, at one thing (`service:gmail`, `service:smtp`) or where it left off.
  const openSetup = (item?: string) => {
    setSetupError(null);
    void setup.open(item).catch((reason: unknown) => setSetupError(reason instanceof Error ? reason.message : String(reason)));
  };

  async function save(event?: FormEvent) {
    event?.preventDefault();
    setError(null);
    setSaved(null);
    try {
      await saveProfile(form, body);
      setSaved('Saved. Reviews and drafts use it from the next run.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    }
  }

  return (
    <Page title="Settings" description="Your organisation, email, schedules and preferences.">
      {setupError && <Notice tone="failed">{setupError}</Notice>}
      <Section title="Your organisation" description="Drafts and redlines carry your legal name, and drafts your signatory." card>
        {profile === undefined ? (
          <Skeleton className="h-32 w-full" />
        ) : (
          <form className="flex flex-col gap-4" onSubmit={(event) => void save(event)}>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Field id="s-company" label="Company's legal name" hint="As it appears in contracts.">
                <Input id="s-company" value={String(form.company ?? '')} onChange={(event) => set({ company: event.target.value })} placeholder="Harbor & Pine Coffee Co." />
              </Field>
              <Field id="s-currency" label="Currency">
                <Input id="s-currency" maxLength={3} value={String(form.currency ?? '')} onChange={(event) => set({ currency: event.target.value.toUpperCase() })} />
              </Field>
              <Field id="s-signatory" label="Who signs">
                <Input id="s-signatory" value={String(form.signatory ?? '')} onChange={(event) => set({ signatory: event.target.value })} />
              </Field>
              <Field id="s-title" label="Their title">
                <Input id="s-title" value={String(form.signatoryTitle ?? '')} onChange={(event) => set({ signatoryTitle: event.target.value })} />
              </Field>
              <Field id="s-email" label="Legal email">
                <Input id="s-email" type="email" value={String(form.email ?? '')} onChange={(event) => set({ email: event.target.value })} />
              </Field>
            </div>
            {error && <Notice tone="failed">{error}</Notice>}
            {saved && <Notice>{saved}</Notice>}
            <div className="flex flex-wrap gap-2">
              <Button type="submit" variant="primary">
                Save
              </Button>
              <Button variant="ghost" onClick={() => openSetup()}>
                Open setup
              </Button>
            </div>
          </form>
        )}
      </Section>

      <Section title="Email" description="Optional. Lets you email redlines and contracts from the desk; every email waits for your approval." card>
        <div className="flex flex-col gap-3">
          <p className="text-body text-fg-secondary">Connect Gmail or your own mail server in Halfdesk's setup. Only the send action ever gets the password.</p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => openSetup('service:gmail')}>Connect Gmail</Button>
            <Button variant="ghost" onClick={() => openSetup('service:smtp')}>
              Use a mail server
            </Button>
            <ActionButton name="check-email">Check email settings</ActionButton>
          </div>
        </div>
      </Section>

      <Section title="Schedules" description="Runs on a timetable, each switched on by you in the app.">
        <Schedules />
      </Section>

      <Section title="Your preferences" description="Your usual side, governing law, the standard playbook's numbers, and how reviews read. Every review, redline and draft follows them.">
        <Parameters />
      </Section>
      <Disclaimer />
    </Page>
  );
}
