import { ShieldCheck, Headset, UserRound } from 'lucide-react';
import RoleSelectionCard from './RoleSelectionCard';

const ROLE_CARDS = [
  {
    badge: 'ADMIN',
    icon: ShieldCheck,
    title: 'Administrator',
    description: 'Manage your support operations.',
    ctaLabel: 'Continue as Admin',
    to: '/login/admin',
  },
  {
    badge: 'AGENT',
    icon: Headset,
    title: 'Support Agent',
    description: 'Manage and resolve assigned tickets.',
    ctaLabel: 'Continue as Agent',
    to: '/login/agent',
  },
  {
    badge: 'CUSTOMER',
    icon: UserRound,
    title: 'Customer',
    description: 'Create and track support requests.',
    ctaLabel: 'Continue as Customer',
    to: '/login/customer',
  },
];

export default function RoleSelectionGrid() {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {ROLE_CARDS.map((card) => (
        <RoleSelectionCard key={card.badge} {...card} />
      ))}
    </div>
  );
}
