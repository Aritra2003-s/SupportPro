import { ADMIN_NAV_ITEMS } from '@/panels/admin';
import { MOCK_USERS } from '@/data/mockData';
import PortalShell from './PortalShell';

export default function AdminLayout() {
  return (
    <PortalShell
      navItems={ADMIN_NAV_ITEMS}
      roleLabel="Admin Portal"
      user={MOCK_USERS.admin}
      basePath="/admin"
    />
  );
}
