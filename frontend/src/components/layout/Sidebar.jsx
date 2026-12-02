import { NavLink } from 'react-router-dom';
import {
  Headphones,
  LayoutDashboard,
  MessageSquare,
  PlusCircle,
  User,
  TrendingUp,
  Users,
  UserCheck,
  BarChart3,
  GitBranch,
  Webhook,
  FolderTree,
  Settings,
  ChevronsLeft,
  ChevronsRight,
} from 'lucide-react';
import useAuth from '@/hooks/useAuth';
import { cn } from '@/lib/utils';

const NAV_MAP = {
  CUSTOMER: [
    { to: '/user/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/user/tickets', icon: MessageSquare, label: 'My Tickets' },
    { to: '/user/tickets/new', icon: PlusCircle, label: 'New Ticket' },
    { to: '/user/profile', icon: User, label: 'Profile' },
  ],
  AGENT: [
    { to: '/agent/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/agent/tickets', icon: MessageSquare, label: 'My Tickets' },
    { to: '/agent/performance', icon: TrendingUp, label: 'Performance' },
    { to: '/agent/profile', icon: User, label: 'Profile' },
  ],
  ADMIN: [
    { to: '/admin/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/admin/tickets', icon: MessageSquare, label: 'Tickets' },
    { to: '/admin/agents', icon: Users, label: 'Agents' },
    { to: '/admin/customers', icon: UserCheck, label: 'Customers' },
    { to: '/admin/analytics', icon: BarChart3, label: 'Analytics' },
    { to: '/admin/workflows', icon: GitBranch, label: 'Workflows' },
    { to: '/admin/webhooks', icon: Webhook, label: 'Webhooks' },
    { to: '/admin/categories', icon: FolderTree, label: 'Categories' },
    { to: '/admin/settings', icon: Settings, label: 'Settings' },
  ],
};

export default function Sidebar({ collapsed, onToggle }) {
  const { user } = useAuth();
  const role = user?.role || 'CUSTOMER';
  const navItems = NAV_MAP[role] || NAV_MAP.CUSTOMER;

  return (
    <div
      className={cn(
        'flex h-full flex-col border-r bg-card transition-all duration-200',
        collapsed ? 'w-[68px]' : 'w-64'
      )}
    >
      {/* Logo */}
      <div className="flex h-16 items-center gap-2 border-b px-4">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Headphones className="h-5 w-5" />
        </div>
        {!collapsed && (
          <span className="text-lg font-bold tracking-tight">SupportPro</span>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/user/dashboard' || item.to === '/agent' || item.to === '/admin'}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200',
                isActive
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
                collapsed && 'justify-center px-2'
              )
            }
          >
            <item.icon className="h-5 w-5 shrink-0" />
            {!collapsed && <span>{item.label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Collapse toggle */}
      <div className="border-t p-3">
        <button
          onClick={onToggle}
          className="flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
        >
          {collapsed ? (
            <ChevronsRight className="h-5 w-5" />
          ) : (
            <>
              <ChevronsLeft className="h-5 w-5" />
              <span>Collapse</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
