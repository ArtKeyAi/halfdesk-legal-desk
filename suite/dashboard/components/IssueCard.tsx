// One review finding: the risk in plain words, their text against ours, the fallback, and the decisions on it.
import { Badge, Button, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, Switch, TextDiff, upsertRecord, type RecordRow } from '@dashagent/dashboard';
import { useState } from 'react';
import { flag, sentence, text } from '../lib';
import { Severity } from './Marks';

const CLAUSE: Record<string, string> = { ip: 'Intellectual property', nda: 'NDA terms' };
export const clauseLabel = (clause: string) => CLAUSE[clause] ?? sentence(clause || 'other');

export function IssueCard({ row, compact = false }: { row: RecordRow; compact?: boolean }) {
  const [error, setError] = useState<string | null>(null);
  const status = text(row, 'status') || 'open';
  const include = row.fields.include !== false;
  const placed = row.fields.placed;
  const current = text(row, 'current');
  const proposed = text(row, 'proposed');
  const done = status === 'accepted' || status === 'resolved' || status === 'rejected';

  async function set(fields: Record<string, string | boolean>) {
    setError(null);
    try {
      await upsertRecord({ collection: 'issues', id: row.id, fields });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    }
  }

  return (
    <article className={`flex flex-col gap-3 rounded-md border border-border p-4 ${done ? 'bg-bg-subtle' : 'bg-bg'}`}>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-fg-secondary">
            <Severity value={text(row, 'severity')} />
            <span>{clauseLabel(text(row, 'clause'))}</span>
            {text(row, 'priority') && <span className="text-fg-tertiary">{sentence(text(row, 'priority'))}</span>}
          </div>
          <h3 className="text-title-sm text-fg line-clamp-2" title={text(row, 'title')}>
            {text(row, 'title') || 'Issue'}
          </h3>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {done && <Badge>{status === 'accepted' ? 'They accepted' : status === 'rejected' ? 'Dropped' : 'Resolved'}</Badge>}
          <label className="flex items-center gap-2 text-caption text-fg-secondary">
            <Switch checked={include} disabled={done} onCheckedChange={(checked) => void set({ include: checked })} aria-label="In the redline" />
            In the redline
          </label>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" aria-label="Decide this issue">
                Mark
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => void set({ status: 'accepted' })}>They accepted our change</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => void set({ status: 'resolved' })}>Resolved another way</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => void set({ status: 'rejected', include: false })}>Drop it: we accept their text</DropdownMenuItem>
              {done && <DropdownMenuItem onSelect={() => void set({ status: 'open' })}>Reopen</DropdownMenuItem>}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>
      {text(row, 'risk') && <p className="text-body text-fg-secondary">{text(row, 'risk')}</p>}
      {!compact && current && (
        <TextDiff before={current} after={proposed} label={proposed ? 'Their text, with our change' : 'Their text, which we delete'} />
      )}
      {!compact && (text(row, 'fallback') || text(row, 'rationale')) && (
        <dl className="grid grid-cols-1 gap-2 text-caption md:grid-cols-2">
          {text(row, 'rationale') && (
            <div className="min-w-0">
              <dt className="text-fg-tertiary">Comment they see</dt>
              <dd className="text-fg-secondary">{text(row, 'rationale')}</dd>
            </div>
          )}
          {text(row, 'fallback') && (
            <div className="min-w-0">
              <dt className="text-fg-tertiary">Our fallback (not shared)</dt>
              <dd className="text-fg-secondary">{text(row, 'fallback')}</dd>
            </div>
          )}
        </dl>
      )}
      {placed === false && include && !done && (
        <p className="text-caption text-fg-secondary">The last redline couldn’t find their text word for word, so this change is still to make by hand.</p>
      )}
      {flag(row, 'placed') && !done && compact && <p className="text-caption text-fg-tertiary">In the latest redline.</p>}
      {error && <p className="text-caption text-status-failed">{error}</p>}
    </article>
  );
}
