import { AGENT_NAV_ITEMS } from '@/panels/agent';
import { MOCK_USERS } from '@/data/mockData';
import PortalShell from './PortalShell';

export default function AgentLayout() {
  return (
    <PortalShell
      navItems={AGENT_NAV_ITEMS}
      roleLabel="Agent Workspace"
      user={MOCK_USERS.agent}
      basePath="/agent"
    />
  );
}
