import { NavLink, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import {
  Headphones,
  LayoutDashboard,
  Ticket,
  UserCheck,
  Users,
  GitBranch,
  Clock,
  BarChart3,
  Sparkles,
  Webhook,
  Activity,
  ShieldCheck,
  Settings,
  MessageSquare,
  BookOpen,
  Bell,
  TrendingUp,
  UserCog,
  PlusCircle,
  User,
  LifeBuoy,
  Lock,
  Inbox,
  History,
  LogOut,
  ChevronsLeft,
  ChevronsRight,
} from 'lucide-react';
import { THEME } from '@/theme/theme';
import { cn } from '@/lib/utils';
import useAuth from '@/hooks/useAuth';
import { logoutUser } from '@/features/auth/authSlice';
import { getInitials } from '@/utils/formatters';

const ICONS = {
  LayoutDashboard,
  Ticket,
  UserCheck,
  Users,
  GitBranch,
  Clock,
  BarChart3,
  Sparkles,
  Webhook,
  Activity,
  ShieldCheck,
  Settings,
  MessageSquare,
  BookOpen,
  Bell,
  TrendingUp,
  UserCog,
  PlusCircle,
  User,
  LifeBuoy,
  Lock,
  Inbox,
  History,
};

export default function RoleSidebar({
  navItems = [],
  roleLabel = 'Portal',
  collapsed = false,
  onToggle,
  onNavigate,
}) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useAuth();

  const handleLogout = async () => {
    await dispatch(logoutUser());
    navigate('/login');
  };

  return (
    <aside
      className={cn(
        'flex h-full flex-col border-r transition-all duration-200',
        THEME.colors.sidebarBg,
        THEME.colors.sidebarBorder,
        collapsed ? THEME.layout.sidebarCollapsedWidth : THEME.layout.sidebarWidth
      )}
    >
      {/* Brand Header */}
      <div className="flex h-14 items-center gap-3 border-b border-[var(--sp-border)] px-4">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#8B5CF6] to-[#22D3EE] text-white shadow-sm shadow-[#8B5CF6]/25">
          <Headphones className="h-4 w-4" />
        </div>
        {!collapsed && (
          <div className="min-w-0">
            <span className="block truncate text-sm font-bold tracking-tight text-foreground">
              Support<span className="sp-gradient-text">Pro</span>
            </span>
            <span className="block truncate text-[10px] font-semibold uppercase tracking-wider text-[#22D3EE]">
              {roleLabel}
            </span>
          </div>
        )}
      </div>

      {/* Sectioned Navigation Links */}
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-3">
        {navItems.map((item, idx) => {
          const Icon = ICONS[item.icon] || LayoutDashboard;
          const prevSection = idx > 0 ? navItems[idx - 1].section : null;
          const showSection = !collapsed && item.section && item.section !== prevSection;
          return (
            <div key={item.to}>
              {showSection && (
                <p className="px-3 pb-1 pt-3 text-[10px] font-semibold uppercase tracking-wider text-[var(--sp-text-muted)]">
                  {item.section}
                </p>
              )}
              <NavLink
                to={item.to}
                end={Boolean(item.end)}
                onClick={onNavigate}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  cn(
                    'relative flex items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium transition-all duration-150',
                    isActive
                      ? cn(
                          THEME.colors.sidebarActive,
                          'before:absolute before:left-0 before:top-1.5 before:bottom-1.5 before:w-1 before:rounded-r-full before:bg-[#8B5CF6]'
                        )
                      : cn(THEME.colors.sidebarText, THEME.colors.sidebarHover),
                    collapsed && 'justify-center px-2'
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </NavLink>
            </div>
          );
        })}
      </nav>

      {/* User Profile & Logout Footer */}
      <div className="space-y-2 border-t border-[var(--sp-border)] p-3">
        {user && (
          <div
            className={cn(
              'flex items-center gap-2.5 rounded-lg border border-[var(--sp-border)] bg-[var(--sp-bg-card)] px-2.5 py-2',
              collapsed && 'justify-center px-1'
            )}
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#8B5CF6] to-[#7C3AED] text-xs font-semibold text-white">
              {getInitials(user.name)}
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-foreground">
                  {user.name}
                </p>
                <p className="truncate text-[10px] text-[var(--sp-text-muted)]">
                  {user.role}
                </p>
              </div>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={handleLogout}
          title={collapsed ? 'Sign Out' : undefined}
          className={cn(
            'flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#FB7185] transition-colors hover:bg-[#FB7185]/10',
            collapsed && 'justify-center px-2'
          )}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!collapsed && <span>Sign Out</span>}
        </button>

        {onToggle && (
          <button
            type="button"
            onClick={onToggle}
            className="flex w-full items-center justify-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium text-[var(--sp-text-muted)] transition-colors hover:bg-[var(--sp-bg-elevated)] hover:text-foreground"
          >
            {collapsed ? (
              <ChevronsRight className="h-4 w-4" />
            ) : (
              <>
                <ChevronsLeft className="h-4 w-4" />
                <span>Collapse Sidebar</span>
              </>
            )}
          </button>
        )}
      </div>
    </aside>
  );
}
