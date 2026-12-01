// The gates of some kinds, as decision cards on the page where the decision is ("Ready to send" on Review).
import { GateCard, Section, useApprovals, type GateKind } from '@dashagent/dashboard';

export function Waiting({ kinds, title, description }: { kinds: GateKind[]; title: string; description?: string }) {
  const gates = (useApprovals().data ?? []).flatMap((approval) => (approval.type === 'gate' && kinds.includes(approval.gate.spec.kind) ? [approval] : []));
  if (gates.length === 0) return null;
  return (
    <Section title={title} description={description} count={gates.length}>
      <div className="flex flex-col gap-3">
        {gates.map((approval) => (
          <GateCard key={approval.key} run={approval.run} gate={approval.gate} stepTitle={approval.stepTitle} />
        ))}
      </div>
    </Section>
  );
}
