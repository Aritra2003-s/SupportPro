import { UserRound } from 'lucide-react';
import LoginForm from '@/components/auth/LoginForm';
import { ROLES } from '@/utils/constants';

export default function CustomerLoginPage() {
  return (
    <LoginForm
      role={ROLES.CUSTOMER}
      icon={UserRound}
      heading="Customer Login"
      subtitle="Create support requests, track ticket updates, and chat with support."
      submitLabel="Sign In as Customer"
    />
  );
}
