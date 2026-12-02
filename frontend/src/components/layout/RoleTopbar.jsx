import { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Menu,
  Search,
  LogOut,
  User,
  Settings,
  MessageSquare,
  PlusCircle,
  LifeBuoy,
  Radio,
  Sun,
  Moon,
} from 'lucide-react';
import * as ticketApi from '@/api/ticketApi';
import { updateAgentAvailability } from '@/api/adminApi';
import toast from 'react-hot-toast';
import useAuth from '@/hooks/useAuth';
import useDebounce from '@/hooks/useDebounce';
import { useSocketStatus } from '@/providers/SocketProvider';
import { useTheme } from '@/providers/ThemeProvider';
import { logoutUser } from '@/features/auth/authSlice';
import NotificationDropdown from '@/components/common/NotificationDropdown';
import ThemeToggle from '@/components/common/ThemeToggle';
import { getPageTitle } from '@/components/common/Breadcrumbs';
import { getInitials } from '@/utils/formatters';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export default function RoleTopbar({
  user: fallbackUser,
  basePath = '/admin',
  onMenuToggle,
}) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user: authUser } = useAuth();
  const user = authUser || fallbackUser;
  const { isConnected, isReconnecting } = useSocketStatus();
  const { isDark, toggleTheme } = useTheme();
  const pageTitle = getPageTitle(pathname);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [availability, setAvailability] = useState(
    user?.agentAvailability || 'available'
  );
  const debouncedSearch = useDebounce(searchQuery, 250);

  const unreadMessages = useSelector(
    (state) => state.notifications?.unreadMessages || 0
  );

  useEffect(() => {
    const q = debouncedSearch.trim();
    if (!q) {
      setSearchResults([]);
      return;
    }
    let cancelled = false;
    ticketApi
      .getTickets({ search: q, limit: 5 })
      .then((res) => {
        if (!cancelled) {
          setSearchResults(res.data?.data?.tickets || []);
        }
      })
      .catch(() => {
        if (!cancelled) setSearchResults([]);
      });
    return () => {
      cancelled = true;
    };
  }, [debouncedSearch]);

  const handleLogout = async () => {
    await dispatch(logoutUser());
    navigate('/login');
  };

  const ticketBasePath =
    basePath === '/admin'
      ? '/admin/tickets'
      : basePath === '/agent'
      ? '/agent/tickets'
      : '/customer/tickets';

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-[var(--sp-bg-section)]/90 px-4 backdrop-blur-md sm:px-6">
      {/* Mobile Menu Toggle */}
      <Button
        variant="ghost"
        size="icon"
        className="md:hidden"
        onClick={onMenuToggle}
        aria-label="Open navigation menu"
      >
        <Menu className="h-5 w-5 text-foreground" />
      </Button>

      {/* Current Page Title */}
      <div className="hidden min-w-0 items-center gap-2 lg:flex">
        <h2 className="truncate text-sm font-semibold tracking-tight text-foreground">
          {pageTitle}
        </h2>
        <span className="h-4 w-px bg-border" aria-hidden="true" />
      </div>

      {/* Global Search Bar */}
      <div className="relative hidden max-w-md flex-1 sm:block">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search tickets by ID, subject, or customer..."
          className="h-9 border-border bg-card pl-9 text-sm text-foreground placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-primary/30"
        />
        {searchResults.length > 0 && (
          <div className="absolute left-0 right-0 top-11 z-40 rounded-xl border border-border bg-popover p-1.5 shadow-xl">
            {searchResults.map((t) => (
              <button
                key={t._id}
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSearchResults([]);
                  navigate(`${ticketBasePath}/${t._id}`);
                }}
                className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition-colors hover:bg-accent"
              >
                <span className="truncate font-medium text-foreground">
                  <span className="mr-2 font-mono font-semibold text-[#22D3EE]">
                    {t.ticketId}
                  </span>
                  {t.subject}
                </span>
                <span className="ml-2 text-[10px] uppercase tracking-wide text-muted-foreground">
                  {t.status}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex-1 sm:hidden" />

      {/* Real-time Socket.IO Connection Pill */}
      <div
        className="hidden items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-[11px] font-medium md:inline-flex"
        title={
          isConnected
            ? 'Connected to real-time updates'
            : isReconnecting
            ? 'Reconnecting to real-time server...'
            : 'Real-time updates offline'
        }
      >
        <Radio
          className={
            isConnected
              ? 'h-3 w-3 animate-pulse text-[#22D3EE]'
              : isReconnecting
              ? 'h-3 w-3 animate-spin text-[#FBBF24]'
              : 'h-3 w-3 text-muted-foreground'
          }
        />
        <span
          className={
            isConnected
              ? 'text-[#22D3EE]'
              : isReconnecting
              ? 'text-[#FBBF24]'
              : 'text-muted-foreground'
          }
        >
          {isConnected ? 'Live' : isReconnecting ? 'Reconnecting' : 'Offline'}
        </span>
      </div>

      {/* Quick Create Ticket */}
      {(basePath === '/admin' || basePath === '/user') && (
        <Button
          size="sm"
          className="hidden gap-1.5 bg-[#8B5CF6] text-white hover:bg-[#7C3AED] sm:inline-flex"
          onClick={() => navigate(`${ticketBasePath}/new`)}
        >
          <PlusCircle className="h-4 w-4" />
          New Ticket
        </Button>
      )}

      {/* Help Center Quick Button (Customer Portal) */}
      {basePath === '/user' && (
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate('/customer/help-center')}
          aria-label="Help Center"
          title="Knowledge Base & Help"
        >
          <LifeBuoy className="h-4 w-4 text-muted-foreground hover:text-foreground" />
        </Button>
      )}

      {/* Agent Availability Selector */}
      {basePath === '/agent' && user?._id && (
        <select
          value={availability}
          onChange={async (e) => {
            const nextVal = e.target.value;
            setAvailability(nextVal);
            try {
              await updateAgentAvailability(user._id, nextVal);
              toast.success(`Availability set to ${nextVal}`);
            } catch (err) {
              toast.error(err.message || 'Failed to update availability');
            }
          }}
          aria-label="Agent availability"
          className="hidden h-9 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-foreground focus:border-primary focus:outline-none sm:block"
        >
          <option value="available">Available</option>
          <option value="busy">Busy</option>
          <option value="offline">Offline</option>
        </select>
      )}

      {/* Theme Toggle */}
      <ThemeToggle />

      {/* Unread Messages Counter + Live Notifications Dropdown */}
      {unreadMessages > 0 && (
        <Link
          to={basePath === '/admin' ? '/admin/tickets' : `${basePath}/conversations`}
          className="relative inline-flex items-center rounded-lg border border-[#22D3EE]/30 bg-[#22D3EE]/10 px-2 py-1.5 text-xs font-medium text-[#22D3EE] transition-colors hover:bg-[#22D3EE]/20"
          title="Unread Ticket Messages"
        >
          <MessageSquare className="h-4 w-4" />
          <span className="ml-1 rounded-full bg-[#22D3EE] px-1.5 py-0.5 text-[10px] font-bold text-[#080D1B]">
            {unreadMessages}
          </span>
        </Link>
      )}
      <NotificationDropdown />

      {/* User Profile Dropdown */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            className="flex items-center gap-2.5 rounded-full pl-1.5 pr-2.5 hover:bg-accent"
          >
            <Avatar className="h-8 w-8 border border-[#8B5CF6]/40">
              <AvatarFallback className="bg-gradient-to-br from-[#8B5CF6] to-[#22D3EE] text-xs font-semibold text-white">
                {getInitials(user?.name)}
              </AvatarFallback>
            </Avatar>
            <div className="hidden text-left sm:block">
              <p className="text-xs font-semibold leading-none text-foreground">
                {user?.name}
              </p>
              <p className="mt-0.5 text-[10px] text-muted-foreground">
                {user?.role || 'User'}
              </p>
            </div>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56 border-border bg-popover">
          <DropdownMenuLabel>
            <p className="text-sm font-medium text-foreground">{user?.name}</p>
            <p className="text-xs font-normal text-muted-foreground">
              {user?.email}
            </p>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link
              to={
                basePath === '/admin'
                  ? '/admin/security'
                  : `${basePath}/profile`
              }
              className="flex cursor-pointer items-center gap-2"
            >
              <User className="h-4 w-4" />
              {basePath === '/admin' ? 'Security & Profile' : 'Profile'}
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link
              to={
                basePath === '/agent' ? '/agent/profile' : `${basePath}/settings`
              }
              className="flex cursor-pointer items-center gap-2"
            >
              <Settings className="h-4 w-4" />
              Account Settings
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={toggleTheme}
            className="flex cursor-pointer items-center justify-between gap-2"
          >
            <span className="flex items-center gap-2">
              {isDark ? (
                <Sun className="h-4 w-4 text-[#FBBF24]" />
              ) : (
                <Moon className="h-4 w-4 text-[#8B5CF6]" />
              )}
              Theme Preferences
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {isDark ? 'Dark' : 'Light'}
            </span>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={handleLogout}
            className="flex cursor-pointer items-center gap-2 text-[#FB7185] focus:text-[#FB7185]"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
