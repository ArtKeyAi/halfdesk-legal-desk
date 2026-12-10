// Legal Desk: the desk, the contract pages, and the run panel.
import {
  ActivityIcon,
  BookIcon,
  CalendarIcon,
  ClipboardCheckIcon,
  DocumentIcon,
  EyeIcon,
  FileDiffIcon,
  HomeIcon,
  InboxIcon,
  LayersIcon,
  Pages,
  PenIcon,
  RunPanel,
  SettingsIcon,
  StatusDot,
  useApprovals,
  useSuite,
} from '@halfdesk/dashboard';
import { DeskStateProvider } from './components/DeskState';
import { useProfile } from './lib';
import { Activity } from './pages/Activity';
import { Compliance } from './pages/Compliance';
import { Contracts } from './pages/Contracts';
import { Desk } from './pages/Desk';
import { Drafting } from './pages/Drafting';
import { Ndas } from './pages/Ndas';
import { Playbook } from './pages/Playbook';
import { Redlines } from './pages/Redlines';
import { Renewals } from './pages/Renewals';
import { Requests } from './pages/Requests';
import { Review } from './pages/Review';
import { Settings } from './pages/Settings';

export default function App() {
  const name = useSuite().data?.name ?? 'Legal Desk';
  const company = useProfile().profile?.company;
  const approvals = useApprovals().data ?? [];
  // The waiting dot sits where the decision is: an email to send on Review, a removal on Contracts.
  const send = approvals.some((item) => item.type === 'gate' && item.gate.spec.kind === 'send');
  const remove = approvals.some((item) => item.type === 'gate' && item.gate.spec.kind === 'delete');
  const other = approvals.some((item) => item.type !== 'gate');
  return (
    <DeskStateProvider>
      <Pages
        layout="sidebar"
        header={{ title: name, subtitle: company ? String(company) : undefined }}
        pages={[
          { id: 'desk', title: 'Desk', icon: <HomeIcon />, content: <Desk /> },
          { id: 'contracts', title: 'Contracts', icon: <DocumentIcon />, content: <Contracts />, badge: remove ? <StatusDot tone="waiting" /> : undefined },
          { id: 'review', title: 'Review', icon: <ClipboardCheckIcon />, content: <Review />, badge: send ? <StatusDot tone="waiting" /> : undefined },
          { id: 'ndas', title: 'NDAs', icon: <EyeIcon />, content: <Ndas /> },
          { id: 'redlines', title: 'Redlines', icon: <FileDiffIcon />, content: <Redlines /> },
          { id: 'drafting', title: 'Drafting', icon: <PenIcon />, content: <Drafting /> },
          { id: 'renewals', title: 'Renewals', icon: <CalendarIcon />, content: <Renewals /> },
          { id: 'compliance', title: 'Compliance', icon: <LayersIcon />, content: <Compliance /> },
          { id: 'requests', title: 'Requests', icon: <InboxIcon />, content: <Requests /> },
          { id: 'playbook', title: 'Playbook', icon: <BookIcon />, content: <Playbook /> },
          { id: 'activity', title: 'Activity', icon: <ActivityIcon />, group: 'secondary', content: <Activity />, badge: other ? <StatusDot tone="waiting" /> : undefined },
          { id: 'settings', title: 'Settings', icon: <SettingsIcon />, group: 'secondary', content: <Settings /> },
        ]}
      />
      <RunPanel
        labels={{
          'add-contract': 'Filing the contract',
          'make-redline': 'Writing the redline',
          'compare-versions': 'Comparing versions',
          'generate-draft': 'Drafting',
          'scan-deadlines': 'Checking deadlines',
          'send-email': 'Sending the email',
          'remove-contract': 'Removing the contract',
          'seed-playbook': 'Writing the standard playbook',
          'read-document': 'Reading the document',
        }}
        outputs={{ contracts: 'contract' }}
      />
    </DeskStateProvider>
  );
}
