import { ADMIN_NAV_ITEMS } from '@/panels/admin';
import PortalShell from '@/components/layout/PortalShell';

export default function AdminLayout() {
  return (
    <PortalShell
      navItems={ADMIN_NAV_ITEMS}
      roleLabel="Admin Portal"
      basePath="/admin"
    />
  );
}
