import { AGENT_NAV_ITEMS } from '@/panels/agent';
import PortalShell from '@/components/layout/PortalShell';

export default function AgentLayout() {
  return (
    <PortalShell
      navItems={AGENT_NAV_ITEMS}
      roleLabel="Agent Workspace"
      basePath="/agent"
    />
  );
}
