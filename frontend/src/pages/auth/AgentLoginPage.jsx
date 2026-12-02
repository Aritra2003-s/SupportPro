import { Headset } from 'lucide-react';
import LoginForm from '@/components/auth/LoginForm';
import { ROLES } from '@/utils/constants';

export default function AgentLoginPage() {
  return (
    <LoginForm
      role={ROLES.AGENT}
      icon={Headset}
      heading="Support Agent Login"
      subtitle="View your assigned queue, reply to customers, and resolve tickets."
      submitLabel="Sign In as Agent"
    />
  );
}
