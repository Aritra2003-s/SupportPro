import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Bell, CheckCheck, Check } from 'lucide-react';
import {
  fetchNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from '@/features/notifications/notificationSlice';
import useAuth from '@/hooks/useAuth';
import { ROLES } from '@/utils/constants';
import { formatLabel, formatRelativeTime } from '@/utils/formatters';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Tabs } from '@/components/ui/tabs';
import EmptyState from '@/components/common/EmptyState';
import Loader from '@/components/common/Loader';

export default function NotificationsPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [filter, setFilter] = useState('all');
  const { items, unreadCount, isLoading } = useSelector(
    (state) => state.notifications
  );

  useEffect(() => {
    dispatch(fetchNotifications({ limit: 30 }));
  }, [dispatch]);

  const handleOpen = (n) => {
    if (!n.isRead) {
      dispatch(markNotificationRead(n._id));
    }
    if (n.reference && n.refModel === 'Ticket') {
      const basePath =
        user?.role === ROLES.ADMIN
          ? '/admin/tickets'
          : user?.role === ROLES.AGENT
          ? '/agent/tickets'
          : '/customer/tickets';
      navigate(`${basePath}/${n.reference}`);
    }
  };

  const visibleItems =
    filter === 'unread' ? items.filter((n) => !n.isRead) : items;

  if (isLoading && items.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Notifications</h1>
          <p className="text-sm text-muted-foreground">
            Chronological feed of ticket updates, escalations, SLA alerts, and replies.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Tabs
            value={filter}
            onChange={setFilter}
            items={[
              { id: 'all', label: `All (${items.length})` },
              { id: 'unread', label: `Unread (${unreadCount})` },
            ]}
          />
          {unreadCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => dispatch(markAllNotificationsRead())}
            >
              <CheckCheck className="mr-1.5 h-4 w-4" />
              Mark all as read
            </Button>
          )}
        </div>
      </div>

      {visibleItems.length === 0 ? (
        <EmptyState
          icon={Bell}
          title={filter === 'unread' ? 'No unread notifications' : 'All caught up'}
          description="You have no notifications matching this view."
        />
      ) : (
        <div className="divide-y divide-border rounded-xl border border-border bg-card shadow-sm">
          {visibleItems.map((n) => (
            <div
              key={n._id}
              onClick={() => handleOpen(n)}
              className={cn(
                'flex w-full cursor-pointer items-start justify-between gap-4 p-4 text-left transition-colors hover:bg-muted/40',
                !n.isRead && 'bg-[#8B5CF6]/5'
              )}
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-foreground">{n.title}</p>
                  {n.type && (
                    <span className="rounded-full border border-border bg-muted/60 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                      {formatLabel(n.type)}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {n.message}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {formatRelativeTime(n.createdAt)}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {!n.isRead && (
                  <>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs text-[#22D3EE]"
                      onClick={(e) => {
                        e.stopPropagation();
                        dispatch(markNotificationRead(n._id));
                      }}
                    >
                      <Check className="mr-1 h-3 w-3" />
                      Mark as read
                    </Button>
                    <span className="h-2.5 w-2.5 rounded-full bg-[#8B5CF6]" />
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
