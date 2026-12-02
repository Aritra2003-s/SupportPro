import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { WifiOff, RefreshCw } from 'lucide-react';
import { THEME } from '@/theme/theme';
import { useSocketStatus } from '@/providers/SocketProvider';
import { cn } from '@/lib/utils';
import RoleSidebar from './RoleSidebar';
import RoleTopbar from './RoleTopbar';
import Breadcrumbs from '@/components/common/Breadcrumbs';
import ErrorBoundary from '@/components/common/ErrorBoundary';

export default function PortalShell({ navItems, roleLabel, user, basePath }) {
  const { isReconnecting } = useSocketStatus();
  const [isOnline, setIsOnline] = useState(
    () => (typeof navigator !== 'undefined' ? navigator.onLine : true)
  );
  const [collapsed, setCollapsed] = useState(
    () => typeof window !== 'undefined' && window.innerWidth >= 768 && window.innerWidth < 1024
  );
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setMobileOpen(false);
      }
      if (window.innerWidth >= 768 && window.innerWidth < 1024) {
        setCollapsed(true);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <div className={cn('flex h-screen overflow-hidden', THEME.colors.contentBg)}>
      {/* Persistent Desktop & Collapsible Tablet Sidebar */}
      <div className="hidden md:block">
        <RoleSidebar
          navItems={navItems}
          roleLabel={roleLabel}
          collapsed={collapsed}
          onToggle={() => setCollapsed((prev) => !prev)}
        />
      </div>

      {/* Mobile Drawer Navigation */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-[#080D1B]/75 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 h-full">
            <RoleSidebar
              navItems={navItems}
              roleLabel={roleLabel}
              onNavigate={() => setMobileOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <RoleTopbar
          user={user}
          basePath={basePath}
          onMenuToggle={() => setMobileOpen(true)}
        />

        {!isOnline ? (
          <div className="flex items-center justify-center gap-2 border-b border-rose-500/30 bg-rose-500/15 px-4 py-2 text-xs font-medium text-rose-300">
            <WifiOff className="h-3.5 w-3.5 shrink-0" />
            <span>You are currently offline. Changes may not sync until connection is restored.</span>
          </div>
        ) : isReconnecting ? (
          <div className="flex items-center justify-center gap-2 border-b border-amber-500/30 bg-amber-500/15 px-4 py-2 text-xs font-medium text-amber-300">
            <RefreshCw className="h-3.5 w-3.5 shrink-0 animate-spin" />
            <span>Reconnecting to live updates...</span>
          </div>
        ) : null}

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">
            <Breadcrumbs />
            <ErrorBoundary fallbackPath={`${basePath}/dashboard`}>
              <Outlet />
            </ErrorBoundary>
          </div>
        </main>
      </div>
    </div>
  );
}
