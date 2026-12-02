// Email redline: who it goes to and a note, for one contract named as people say it. The To field starts with an
// address the contract itself gives for the other side, when it has one. Share redline then writes the cover email and
// the send waits for your approval, as every email does.
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  Field,
  Input,
  MailIcon,
  Notice,
  startRun,
  Textarea,
  useDocument,
  type RecordRow,
} from '@halfdesk/dashboard';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { contractLabel, text, useProfile } from '../lib';

const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9-]+(?:\.[A-Z0-9-]+)*\.[A-Z]{2,}/gi;

/** The first address in the contract that isn't ours (our legal email, or anything at our domain). */
export function otherSideEmail(contractText: string, ours = ''): string {
  const domain = ours.includes('@') ? ours.split('@')[1]!.toLowerCase() : '';
  for (const found of contractText.match(EMAIL) ?? []) {
    const email = found.replace(/[.]+$/, '');
    const lower = email.toLowerCase();
    if (lower === ours.toLowerCase() || (domain && lower.endsWith(`@${domain}`))) continue;
    return email;
  }
  return '';
}

function EmailForm({ row, onDone }: { row: RecordRow; onDone: () => void }) {
  const contractText = useDocument(`contracts/${row.id}/text.md`).data?.body ?? '';
  const ours = String(useProfile().profile?.email ?? '');
  const suggested = otherSideEmail(contractText, ours);
  const [to, setTo] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const touched = useRef(false);
  useEffect(() => {
    if (!touched.current && suggested) setTo(suggested);
  }, [suggested]);

  async function send(event: FormEvent) {
    event.preventDefault();
    if (!to.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      await startRun({ workflow: 'share-redline', inputs: { contract: row.id, to: to.trim(), note: note.trim() }, record: { collection: 'contracts', id: row.id } });
      onDone();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
      setBusy(false);
    }
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={(event) => void send(event)}>
      <div className="flex flex-col gap-0.5">
        <span className="text-caption text-fg-tertiary">Contract</span>
        <span className="text-body text-fg">
          {contractLabel(row)}
          {text(row, 'title') && text(row, 'counterparty') ? ` · ${text(row, 'title')}` : ''}
        </span>
      </div>
      <Field id="email-to" label="To" hint={to && to === suggested ? 'Found in the contract. Change it if their counsel is someone else.' : undefined}>
        <Input
          id="email-to"
          type="email"
          value={to}
          onChange={(event) => {
            touched.current = true;
            setTo(event.target.value);
          }}
          placeholder="counsel@theircompany.com"
          autoFocus
        />
      </Field>
      <Field id="email-note" label="Anything to add" hint="Optional. Goes into the cover email.">
        <Textarea id="email-note" rows={3} value={note} onChange={(event) => setNote(event.target.value)} />
      </Field>
      {error && <Notice tone="failed">{error}</Notice>}
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="ghost" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" disabled={!to.trim() || busy}>
          {busy ? 'Starting…' : 'Write the email'}
        </Button>
      </div>
    </form>
  );
}

/** A button that opens the Email redline form for a contract. */
export function EmailRedline({ row, variant = 'secondary', size }: { row: RecordRow | undefined; variant?: 'primary' | 'secondary' | 'ghost'; size?: 'sm' | 'md' }) {
  const [open, setOpen] = useState(false);
  if (!row) return null;
  return (
    <>
      <Button
        variant={variant}
        size={size}
        onClick={(event) => {
          event.stopPropagation();
          setOpen(true);
        }}
      >
        <MailIcon aria-hidden />
        Email redline
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        {/* Opened from a table row: clicks and Enter in here mustn't reach the row and open its sheet too. */}
        <DialogContent
          className="overflow-y-auto"
          style={{ maxHeight: '85vh' }}
          onClick={(event) => event.stopPropagation()}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.stopPropagation();
          }}
        >
          <DialogTitle>Email the redline</DialogTitle>
          <DialogDescription>Legal Desk writes a short cover note with the newest redline attached. Nothing is sent until you approve it.</DialogDescription>
          <EmailForm row={row} onDone={() => setOpen(false)} />
        </DialogContent>
      </Dialog>
    </>
  );
}
