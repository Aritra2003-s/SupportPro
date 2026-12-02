import { CUSTOMER_NAV_ITEMS } from '@/panels/customer';
import PortalShell from '@/components/layout/PortalShell';

export default function CustomerLayout() {
  return (
    <PortalShell
      navItems={CUSTOMER_NAV_ITEMS}
      roleLabel="Customer Portal"
      basePath="/user"
    />
  );
}
