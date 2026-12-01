// Small marks that carry state with the status colours only: severity, risk, NDA verdicts and statuses.
import { StatusDot, type RecordRow } from '@dashagent/dashboard';
import { DISCLAIMER, sentence, text } from '../lib';

type Tone = 'running' | 'waiting' | 'failed' | 'idle';

function Mark({ tone, label }: { tone: Tone | null; label: string }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      {tone && <StatusDot tone={tone} />}
      <span className="truncate" title={label}>
        {label}
      </span>
    </span>
  );
}

const SEVERITY: Record<string, { tone: Tone | null; label: string }> = {
  escalate: { tone: 'failed', label: 'Escalate' },
  negotiate: { tone: 'waiting', label: 'Negotiate' },
  acceptable: { tone: null, label: 'Acceptable' },
};
export function Severity({ value }: { value: string }) {
  const mark = SEVERITY[value] ?? { tone: null, label: sentence(value) };
  return <Mark tone={mark.tone} label={mark.label} />;
}

const RISK: Record<string, Tone | null> = { critical: 'failed', high: 'failed', medium: 'waiting', low: null };
export function Risk({ value }: { value: string }) {
  if (!value) return <span className="text-fg-tertiary">Not reviewed</span>;
  return <Mark tone={RISK[value] ?? null} label={sentence(value)} />;
}

const VERDICT: Record<string, { tone: Tone | null; label: string }> = {
  standard: { tone: 'running', label: 'Standard: sign' },
  'needs changes': { tone: 'waiting', label: 'Needs changes' },
  escalate: { tone: 'failed', label: 'Escalate' },
};
export function Verdict({ value }: { value: string }) {
  if (!value) return <span className="text-fg-tertiary">Not triaged</span>;
  const mark = VERDICT[value] ?? { tone: null, label: sentence(value) };
  return <Mark tone={mark.tone} label={mark.label} />;
}

/** A contract's status: green once it's in force, grey otherwise. */
export function ContractStatus({ row }: { row: RecordRow }) {
  const status = text(row, 'status');
  const tone: Tone | null = status === 'signed' || status === 'active' ? 'running' : status === 'expired' || status === 'terminated' || status === 'declined' ? 'idle' : null;
  return <Mark tone={tone} label={sentence(status || 'new')} />;
}

/** An obligation's or request's state. */
export function Due({ status }: { status: string }) {
  const tone: Tone | null = status === 'overdue' ? 'failed' : status === 'due soon' || status === 'urgent' ? 'waiting' : status === 'done' ? 'running' : null;
  return <Mark tone={tone} label={sentence(status)} />;
}

export function Disclaimer() {
  return <p className="text-caption text-fg-tertiary">{DISCLAIMER}</p>;
}
