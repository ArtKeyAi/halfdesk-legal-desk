// Adds contracts: drop DOCX or PDF files here, choose them, or put them in the inbox folder. Each file is written to
// inbox/ (as base64 text: the frame writes text only) and filed by the add-contract action, which reads its text and
// the terms it can find without an agent. In "nda" mode, a dropped or pasted NDA goes straight on to Triage NDA.
// Each file's filing shows here until it's done, with a way to open the contract it became.
import {
  ActionButton,
  Button,
  Field,
  formatBytes,
  InboxIcon,
  Input,
  Notice,
  revealFile,
  runAction,
  Spinner,
  startRun,
  Textarea,
  useCollection,
  useFiles,
  useRun,
  writeFile,
  type DashboardFile,
  type RunInfo,
} from '@halfdesk/dashboard';
import { useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react';
import { contractLabel, formatDate, slug } from '../lib';

const ACCEPT = '.docx,.pdf,.md,.txt';
const LIMIT = 3_600_000; // base64 grows a file by a third; the frame writes at most 5 MB at once
const readable = (name: string) => /\.(docx|pdf|md|txt)$/i.test(name);

function asDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error(`Couldn't read ${file.name}.`));
    reader.readAsDataURL(file);
  });
}

/**
 * The contract an add-contract run filed: the id it was given (an NDA, a new version), else what its summary says
 * ("Added … as <id>: …"), else the one row that wasn't there before.
 */
export function filedId(run: RunInfo | undefined, before: ReadonlySet<string>, now: ReadonlyArray<{ id: string }>, known?: string): string | null {
  if (known) return known;
  const summary = [...(run?.steps ?? [])].reverse().find((step) => step.summary)?.summary ?? '';
  const named = summary.match(/\bas ([a-z0-9][a-z0-9-]*):/)?.[1];
  if (named && now.some((row) => row.id === named)) return named;
  const added = now.filter((row) => !before.has(row.id));
  return added.length === 1 ? added[0]!.id : null;
}

interface Filing {
  runId: string;
  name: string;
  before: Set<string>;
  id?: string;
}

/** One file being filed: working, then "Filed: <contract>" with Open contract, or what went wrong. */
function FilingRow({ filing, onOpen }: { filing: Filing; onOpen?: (id: string) => void }) {
  const run = useRun(filing.runId).data;
  const contracts = useCollection('contracts', { limit: 1000 }).data ?? [];
  const status = run?.status;
  const done = status === 'completed';
  const failed = status === 'failed' || status === 'stopped';
  const id = done ? filedId(run, filing.before, contracts, filing.id) : null;
  const row = id ? contracts.find((item) => item.id === id) : undefined;
  const error = failed ? ([...(run?.steps ?? [])].reverse().find((step) => step.error)?.error ?? 'It could not be filed.') : null;
  const facts = row ? [String(row.fields.title ?? ''), row.fields.end ? `ends ${formatDate(row.fields.end)}` : ''].filter(Boolean).join(' · ') : '';
  return (
    <div className="flex min-w-0 items-center justify-between gap-3 px-3 py-2">
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-body text-fg" title={filing.name}>
          {done ? `Filed: ${row ? contractLabel(row) : filing.name}` : failed ? `Not filed: ${filing.name}` : filing.name}
        </span>
        <span className="truncate text-caption text-fg-tertiary" title={error ?? undefined}>
          {done ? facts || 'Filed with its text and the terms found in it.' : failed ? error : 'Filing: reading its text and dates…'}
        </span>
      </span>
      <span className="flex shrink-0 items-center gap-2">
        {!done && !failed && <Spinner />}
        {id && onOpen && (
          <Button variant="secondary" size="sm" onClick={() => onOpen(id)}>
            Open contract
          </Button>
        )}
      </span>
    </div>
  );
}

/** Starts Triage NDA once the add-contract run that files it has finished. */
export function ThenTriage({ runId, contract, onDone }: { runId: string; contract: string; onDone: () => void }) {
  const run = useRun(runId).data;
  const started = useRef(false);
  useEffect(() => {
    if (!run || started.current) return;
    if (run.status === 'completed') {
      started.current = true;
      void startRun({ workflow: 'triage-nda', inputs: { contract }, record: { collection: 'contracts', id: contract } }).finally(onDone);
    } else if (run.status === 'failed' || run.status === 'stopped') {
      started.current = true;
      onDone();
    }
  }, [run, contract, onDone]);
  return null;
}

export function DropZone({ mode = 'add', compact = false, version, onOpen }: { mode?: 'add' | 'nda'; compact?: boolean; version?: string; onOpen?: (id: string) => void }) {
  const [over, setOver] = useState(false);
  const [filings, setFilings] = useState<Filing[]>([]);
  const [pasting, setPasting] = useState(false);
  const [pasted, setPasted] = useState({ name: '', text: '' });
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [chains, setChains] = useState<Array<{ runId: string; contract: string }>>([]);
  const input = useRef<HTMLInputElement>(null);
  const contracts = useCollection('contracts', { limit: 1000 }).data;
  const inbox = useFiles('inbox/*').data?.filter((file: DashboardFile) => readable(file.path) && !/^(\.|README\.md$)/.test(file.path.split('/').pop() ?? '')) ?? [];

  async function add(files: File[]) {
    setError(null);
    setNote(null);
    const usable = files.filter((file) => readable(file.name));
    const skipped = files.length - usable.length;
    if (usable.length === 0) {
      setError('Add DOCX or PDF files (Markdown and plain text work too).');
      return;
    }
    setBusy(true);
    const taken = new Set((contracts ?? []).map((row) => row.id));
    let added = 0;
    try {
      for (const file of usable.slice(0, version ? 1 : 10)) {
        if (file.size > LIMIT) {
          setError(`${file.name} is over 3.5 MB, too big to drop here. Put it in the inbox folder instead, then add it.`);
          continue;
        }
        const name = file.name.replace(/[^\w .()&-]+/g, '-').slice(-120);
        const path = `inbox/${name}.b64`;
        await writeFile({ path, text: await asDataUrl(file) });
        let id: string | undefined;
        if (mode === 'nda' && !version) {
          const base = slug(name.replace(/\.[^.]+$/, ''));
          id = base;
          for (let n = 2; taken.has(id); n += 1) id = `${base}-${n}`;
          taken.add(id);
        }
        const before = new Set((contracts ?? []).map((row) => row.id));
        const result = await runAction('add-contract', { file: path, ...(version ? { contract: version } : {}), ...(id ? { id } : {}) });
        if (result.kind === 'run') {
          setFilings((current) => [...current, { runId: result.run.id, name: file.name, before, id: version ?? id }]);
          if (id) setChains((current) => [...current, { runId: result.run.id, contract: id! }]);
        }
        added += 1;
      }
      if (added > 0) {
        setNote(
          version
            ? 'Adding the new version. Review their changes once it’s filed.'
            : mode === 'nda'
              ? `Filing ${added === 1 ? 'the NDA' : `${added} NDAs`}, then triaging ${added === 1 ? 'it' : 'them'} against your playbook.`
              : `Filing ${added === 1 ? 'the contract' : `${added} contracts`}: the dates and terms show in a moment. Read new contracts fills in the rest.`,
        );
      }
      if (skipped > 0) setError(`${skipped === 1 ? 'One file was' : `${skipped} files were`} skipped: only DOCX, PDF, Markdown and text files can be added.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setBusy(false);
    }
  }

  // A pasted NDA (from an email or a chat) is filed as a text file, then triaged like a dropped one.
  async function addPasted(event: FormEvent) {
    event.preventDefault();
    if (!pasted.text.trim() || busy) return;
    const name = `${(pasted.name.trim() || 'Pasted NDA').replace(/[\\/:*?"<>|]+/g, '-').slice(0, 80)}.txt`;
    await add([new File([pasted.text], name, { type: 'text/plain' })]);
    setPasted({ name: '', text: '' });
    setPasting(false);
  }

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setOver(false);
    void add([...event.dataTransfer.files]);
  };

  async function openInbox() {
    setError(null);
    try {
      if (!inbox.length) await writeFile({ path: 'inbox/README.md', text: '# Inbox\n\nPut DOCX or PDF contracts here, then add them in Legal Desk.\n' });
      await revealFile({ path: 'inbox/README.md' });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div
        role="button"
        tabIndex={0}
        aria-label={version ? 'Drop the new version here, or choose the file' : 'Drop contracts here, or choose files'}
        onClick={() => input.current?.click()}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            input.current?.click();
          }
        }}
        onDragOver={(event) => {
          event.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
        className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-md border px-6 text-center transition-colors duration-180 ease-out ${compact ? 'py-6' : 'py-10'} ${over ? 'bg-bg-muted border-border-strong' : 'bg-bg-subtle border-border'}`}
        style={{ borderStyle: 'dashed' }}
      >
        <InboxIcon className="size-5 text-fg-tertiary" aria-hidden />
        <p className="text-body font-medium text-fg">{busy ? 'Adding…' : version ? 'Drop the new version here' : mode === 'nda' ? 'Drop an NDA here' : 'Drop contracts here'}</p>
        <p className="text-caption text-fg-tertiary">DOCX or PDF, up to 3.5 MB each, or click to choose. Files stay on this computer.</p>
        <input
          ref={input}
          type="file"
          accept={ACCEPT}
          multiple={!version}
          className="hidden"
          onChange={(event) => {
            const files = [...(event.target.files ?? [])];
            event.target.value = '';
            void add(files);
          }}
        />
      </div>
      {mode === 'nda' &&
        !version &&
        (pasting ? (
          <form className="flex flex-col gap-3 rounded-md border border-border p-4" onSubmit={(event) => void addPasted(event)}>
            <Field id="paste-name" label="Whose NDA" hint="The other party, or a short name for it.">
              <Input id="paste-name" value={pasted.name} onChange={(event) => setPasted((current) => ({ ...current, name: event.target.value }))} placeholder="Acme Robotics NDA" autoFocus />
            </Field>
            <Field id="paste-text" label="The NDA's text">
              <Textarea id="paste-text" rows={8} value={pasted.text} onChange={(event) => setPasted((current) => ({ ...current, text: event.target.value }))} placeholder="Paste the whole NDA here, from an email or a chat." />
            </Field>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" variant="primary" disabled={!pasted.text.trim() || busy}>
                Triage this text
              </Button>
              <Button variant="ghost" onClick={() => setPasting(false)}>
                Cancel
              </Button>
            </div>
          </form>
        ) : (
          <div>
            <Button variant="ghost" size="sm" onClick={() => setPasting(true)}>
              Paste the text instead
            </Button>
          </div>
        ))}
      {note && <Notice>{note}</Notice>}
      {error && <Notice tone="failed">{error}</Notice>}
      {filings.length > 0 && (
        <div className="flex flex-col divide-y divide-border rounded-md border border-border" aria-live="polite">
          {filings.map((filing) => (
            <FilingRow key={filing.runId} filing={filing} onOpen={onOpen} />
          ))}
        </div>
      )}
      {!version && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-caption text-fg-tertiary">Bigger files, or many at once: put them in the inbox folder.</p>
          <Button variant="ghost" size="sm" onClick={() => void openInbox()}>
            Open inbox folder
          </Button>
        </div>
      )}
      {!version && inbox.length > 0 && (
        <div className="flex flex-col divide-y divide-border rounded-md border border-border">
          {inbox.map((file) => (
            <div key={file.path} className="flex min-w-0 items-center justify-between gap-3 px-3 py-2">
              <span className="min-w-0 truncate text-body" title={file.path}>
                {file.path.replace(/^inbox\//, '')}
              </span>
              <span className="flex shrink-0 items-center gap-3">
                <span className="text-caption text-fg-tertiary tabular-nums">{formatBytes(file.size)}</span>
                <ActionButton name="add-contract" inputs={{ file: file.path }} size="sm">
                  Add
                </ActionButton>
              </span>
            </div>
          ))}
        </div>
      )}
      {chains.map((chain) => (
        <ThenTriage key={chain.runId} runId={chain.runId} contract={chain.contract} onDone={() => setChains((current) => current.filter((item) => item.runId !== chain.runId))} />
      ))}
    </div>
  );
}
