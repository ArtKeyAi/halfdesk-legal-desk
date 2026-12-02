// Settings: the organisation, email, schedules and the review's taste.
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
} from '@halfdesk/dashboard';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Disclaimer } from '../components/Marks';
import { JURISDICTIONS, saveProfile } from '../components/Onboarding';
import { useProfile, type Profile } from '../lib';

export function Settings() {
  const { profile, body } = useProfile();
  const [form, setForm] = useState<Profile>({});
  const [saved, setSaved] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const seeded = useRef(false);
  // Filled once from the profile: a background run touching it later never wipes what's being typed.
  useEffect(() => {
    if (!profile || seeded.current) return;
    seeded.current = true;
    setForm(profile);
  }, [profile]);
  const set = (patch: Partial<Profile>) => setForm((current) => ({ ...current, ...patch }));

  async function save(event?: FormEvent) {
    event?.preventDefault();
    setError(null);
    setSaved(null);
    try {
      const law = JURISDICTIONS.find((item) => item.value === form.jurisdiction)?.law;
      await saveProfile({ ...form, jurisdictionLabel: law ?? form.jurisdictionLabel, onboarding: form.onboarding ?? 'done' }, body);
      setSaved('Saved. Reviews and drafts use it from the next run.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    }
  }

  return (
    <Page title="Settings" description="Your organisation, email and schedules.">
      <Section title="Your organisation" description="Reviews take your side, and drafts carry your name and law." card>
        {profile === undefined ? (
          <Skeleton className="h-32 w-full" />
        ) : profile === null ? (
          <p className="text-body text-fg-secondary">Not set up yet: the Desk walks you through it.</p>
        ) : (
          <form className="flex flex-col gap-4" onSubmit={(event) => void save(event)}>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Field id="s-company" label="Company name">
                <Input id="s-company" value={String(form.company ?? '')} onChange={(event) => set({ company: event.target.value })} />
              </Field>
              <Field id="s-jurisdiction" label="Home jurisdiction">
                <Select value={String(form.jurisdiction ?? '')} onValueChange={(value) => set({ jurisdiction: value })}>
                  <SelectTrigger id="s-jurisdiction" className="w-full">
                    <SelectValue placeholder="Choose" />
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
              <Field id="s-side" label="Usually, you are the">
                <Select value={String(form.side ?? 'customer')} onValueChange={(value) => set({ side: value })}>
                  <SelectTrigger id="s-side" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="customer">Customer</SelectItem>
                    <SelectItem value="vendor">Vendor</SelectItem>
                    <SelectItem value="both">Both</SelectItem>
                  </SelectContent>
                </Select>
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
              <Button variant="ghost" onClick={() => void saveProfile({ ...form, onboarding: 'welcome' }, body)}>
                Run the setup again
              </Button>
            </div>
          </form>
        )}
      </Section>

      <Section title="Email" description="Optional. Lets you email redlines and contracts from the desk; every email waits for your approval." card>
        <div className="flex flex-col gap-3">
          <p className="text-body text-fg-secondary">Add your mail server, the address to send from, and its user name and password in More → Connect, at the top of this window. Only the send action ever gets the password.</p>
          <div>
            <ActionButton name="check-email">Check email settings</ActionButton>
          </div>
        </div>
      </Section>

      <Section title="Schedules" description="Runs on a timetable, each switched on by you in the app.">
        <Schedules />
      </Section>

      <Section title="How reviews read" description="Negotiation style, comment style and depth. Every review and redline follows them.">
        <Parameters />
      </Section>
      <Disclaimer />
    </Page>
  );
}
