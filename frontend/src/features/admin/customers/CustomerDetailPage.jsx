import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  Mail,
  Phone,
  Calendar,
  Ticket,
  Clock,
  CheckCircle2,
  ShieldBan,
  ShieldCheck,
  Activity,
  MessageSquare,
  Star,
} from 'lucide-react';
import * as adminApi from '@/api/adminApi';
import useAuth from '@/hooks/useAuth';
import { ROLES } from '@/utils/constants';
import { formatDate, formatRelativeTime } from '@/utils/formatters';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import StatsCard from '@/components/common/StatsCard';
import DataTable from '@/components/common/DataTable';
import StatusBadge from '@/components/common/StatusBadge';
import PriorityBadge from '@/components/common/PriorityBadge';
import Loader from '@/components/common/Loader';
import ErrorState from '@/components/common/ErrorState';

export default function CustomerDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin =
    user?.role === ROLES.ADMIN;

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadDetails = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.getCustomerDetails(id);
      setData(res.data.data);
    } catch (err) {
      setError(err.message || 'Failed to load customer details');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  const handleToggleBlock = async () => {
    try {
      await adminApi.toggleUserStatus(id);
      toast.success(
        data.customer.isActive ? 'Customer blocked' : 'Customer unblocked'
      );
      loadDetails();
    } catch (err) {
      toast.error(err.message || 'Failed to update status');
    }
  };

  if (loading) {
    return (
      <div className="flex h-72 items-center justify-center">
        <Loader />
      </div>
    );
  }

  if (error || !data?.customer) {
    return (
      <ErrorState
        title="Customer unavailable"
        message={error || 'Customer not found'}
        onRetry={loadDetails}
      />
    );
  }

  const {
    customer,
    stats,
    recentTickets = [],
    recentActivities = [],
    recentComments = [],
    feedbackHistory = [],
  } = data;
  const ticketBasePath = isAdmin ? '/admin/tickets' : '/agent/tickets';

  const columns = [
    {
      key: 'ticketId',
      label: 'Ticket ID',
      render: (r) => (
        <span className="font-mono text-xs font-semibold text-[#22D3EE]">
          {r.ticketId}
        </span>
      ),
    },
    {
      key: 'subject',
      label: 'Subject',
      render: (r) => (
        <span className="font-medium text-foreground">{r.subject}</span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      key: 'priority',
      label: 'Priority',
      render: (r) => <PriorityBadge priority={r.priority} />,
    },
    {
      key: 'assignedAgent',
      label: 'Agent',
      render: (r) => r.assignedAgent?.name || 'Unassigned',
    },
    {
      key: 'createdAt',
      label: 'Created',
      render: (r) => (
        <span className="text-xs text-muted-foreground">
          {formatDate(r.createdAt)}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
          <ArrowLeft className="mr-1.5 h-4 w-4" />
          Back to Customers
        </Button>

        {isAdmin && (
          <Button
            variant={customer.isActive ? 'destructive' : 'default'}
            size="sm"
            onClick={handleToggleBlock}
          >
            {customer.isActive ? (
              <>
                <ShieldBan className="mr-1.5 h-4 w-4" />
                Block Customer
              </>
            ) : (
              <>
                <ShieldCheck className="mr-1.5 h-4 w-4" />
                Unblock Customer
              </>
            )}
          </Button>
        )}
      </div>

      {/* Customer Profile Header */}
      <Card className="rounded-xl border-border bg-card shadow-sm">
        <CardContent className="flex flex-wrap items-center justify-between gap-6 p-6">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-foreground">
                {customer.name}
              </h1>
              <Badge variant={customer.isActive ? 'success' : 'destructive'}>
                {customer.isActive ? 'Active' : 'Blocked'}
              </Badge>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Mail className="h-4 w-4 text-[#22D3EE]" />
                {customer.email}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Phone className="h-4 w-4 text-[#8B5CF6]" />
                {customer.phone || 'Not provided'}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                Registered {formatDate(customer.createdAt)}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Ticket Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatsCard
          title="Total Tickets"
          value={stats.totalTickets}
          subtitle="All submitted requests"
          icon={Ticket}
          iconClassName="bg-[#8B5CF6]/15 text-[#8B5CF6] border border-[#8B5CF6]/25"
        />
        <StatsCard
          title="Open Tickets"
          value={stats.openTickets}
          subtitle="Open, in progress & reopened"
          icon={Clock}
          iconClassName="bg-[#FBBF24]/15 text-[#FBBF24] border border-[#FBBF24]/25"
        />
        <StatsCard
          title="Resolved Tickets"
          value={stats.resolvedTickets}
          subtitle="Resolved & closed"
          icon={CheckCircle2}
          iconClassName="bg-[#34D399]/15 text-[#34D399] border border-[#34D399]/25"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Authorized Ticket History */}
        <div className="space-y-3 lg:col-span-2">
          <h2 className="text-base font-semibold text-foreground">
            {isAdmin ? 'Recent Ticket History' : 'Authorized Ticket History'}
          </h2>
          <DataTable
            columns={columns}
            data={recentTickets}
            emptyTitle="No tickets yet"
            emptyDescription={
              isAdmin
                ? 'This customer has not submitted any support tickets.'
                : 'No tickets from this customer are currently assigned to you.'
            }
            onRowClick={(r) => navigate(`${ticketBasePath}/${r._id}`)}
          />
        </div>

        {/* Recent Activities */}
        <Card className="rounded-xl border-border bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Activity className="h-4 w-4 text-[#8B5CF6]" />
              Recent Activities
            </CardTitle>
          </CardHeader>
          <CardContent>
            {recentActivities.length === 0 ? (
              <p className="text-sm text-muted-foreground">No recent activities</p>
            ) : (
              <ul className="space-y-3 text-xs">
                {recentActivities.map((act) => (
                  <li
                    key={act._id}
                    className="border-b border-border pb-2 last:border-0"
                  >
                    <p className="font-medium text-foreground">
                      {act.description}
                    </p>
                    <p className="mt-0.5 text-muted-foreground">
                      {formatRelativeTime(act.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Conversation History & Customer Feedback */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="rounded-xl border-border bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <MessageSquare className="h-4 w-4 text-[#22D3EE]" />
              Conversation History
            </CardTitle>
          </CardHeader>
          <CardContent>
            {recentComments.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No conversation messages on authorized tickets yet.
              </p>
            ) : (
              <ul className="space-y-3 text-xs">
                {recentComments.map((comment) => (
                  <li
                    key={comment._id}
                    onClick={() =>
                      comment.ticket?._id &&
                      navigate(`${ticketBasePath}/${comment.ticket._id}`)
                    }
                    className="cursor-pointer rounded-lg border border-border bg-background/50 p-3 transition-colors hover:border-[#22D3EE]/50"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-foreground">
                          {comment.author?.name || 'User'}
                        </span>
                        <span className="font-mono text-[11px] text-[#22D3EE]">
                          {comment.ticket?.ticketId}
                        </span>
                      </div>
                      <span className="text-muted-foreground">
                        {formatRelativeTime(comment.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-muted-foreground">
                      {comment.body}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-xl border-border bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Star className="h-4 w-4 text-[#FBBF24]" />
              Customer Feedback
            </CardTitle>
          </CardHeader>
          <CardContent>
            {feedbackHistory.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No customer satisfaction ratings submitted yet.
              </p>
            ) : (
              <ul className="space-y-3 text-xs">
                {feedbackHistory.map((fb) => (
                  <li
                    key={fb._id}
                    className="rounded-lg border border-border bg-background/50 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-semibold text-[#22D3EE]">
                        {fb.ticketId}
                      </span>
                      <div className="flex items-center gap-1 text-[#FBBF24]">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`h-3.5 w-3.5 ${
                              i < fb.rating
                                ? 'fill-[#FBBF24] text-[#FBBF24]'
                                : 'text-muted-foreground/30'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    <p className="mt-1 font-medium text-foreground">
                      {fb.subject}
                    </p>
                    {fb.feedback && (
                      <p className="mt-1 text-muted-foreground">
                        "{fb.feedback}"
                      </p>
                    )}
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      Submitted {formatRelativeTime(fb.submittedAt)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
