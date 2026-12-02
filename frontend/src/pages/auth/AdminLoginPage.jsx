import { ShieldCheck } from 'lucide-react';
import LoginForm from '@/components/auth/LoginForm';
import { ROLES } from '@/utils/constants';

export default function AdminLoginPage() {
  return (
    <LoginForm
      role={ROLES.ADMIN}
      icon={ShieldCheck}
      heading="Administrator Login"
      subtitle="Access platform analytics, agent management, and full system settings."
      submitLabel="Sign In as Admin"
    />
  );
}
