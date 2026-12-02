import { CUSTOMER_NAV_ITEMS } from '@/panels/customer';
import { MOCK_USERS } from '@/data/mockData';
import PortalShell from './PortalShell';

export default function UserLayout() {
  return (
    <PortalShell
      navItems={CUSTOMER_NAV_ITEMS}
      roleLabel="Customer Portal"
      user={MOCK_USERS.customer}
      basePath="/user"
    />
  );
}
