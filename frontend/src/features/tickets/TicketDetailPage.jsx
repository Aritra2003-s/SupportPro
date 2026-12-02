import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  FileText,
  Star,
  User,
  Mail,
  Calendar,
  Tag,
  Clock,
  ShieldAlert,
  CheckCircle2,
} from 'lucide-react';
import {
  fetchTicketById,
  fetchAgents,
  changeTicketStatus,
  changeTicketPriority,
  assignTicketToAgent,
  clearCurrentTicket,
  addRealtimeComment,
  updateRealtimeTicket,
} from './ticketSlice';
import {
  submitSatisfaction,
  reopenTicket,
  closeTicket,
  escalateTicket,
} from '@/api/ticketApi';
import useAuth from '@/hooks/useAuth';
import { useSocket, useOnlineAgents } from '@/providers/SocketProvider';
import { ROLES, TICKET_STATUS, TICKET_PRIORITY } from '@/utils/constants';
import { formatDateTime, formatLabel, formatRelativeTime } from '@/utils/formatters';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { ConfirmDialog, Modal } from '@/components/common/Modal';
import StatusBadge from '@/components/common/StatusBadge';
import PriorityBadge from '@/components/common/PriorityBadge';
import Loader from '@/components/common/Loader';
import TicketComments from './TicketComments';
import TicketTimeline from './TicketTimeline';
import AiSuggestionPanel from '@/features/ai/AiSuggestionPanel';

function getSlaCountdown(ticket) {
  if (!ticket?.dueDate) return { label: 'No SLA policy', tone: 'text-muted-foreground' };
  if (['RESOLVED', 'CLOSED'].includes(ticket.status)) {
    return { label: 'Completed', tone: 'text-[#34D399]' };
  }
  const diffMs = new Date(ticket.dueDate).getTime() - Date.now();
  if (ticket.isSlaBreached || diffMs <= 0) {
    return {
      label: `Overdue (${formatRelativeTime(ticket.dueDate)})`,
      tone: 'text-[#FB7185] font-semibold',
    };
  }
  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  const mins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
  return {
    label: `${hours}h ${mins}m remaining`,
    tone: hours < 4 ? 'text-[#FBBF24] font-semibold' : 'text-[#22D3EE] font-medium',
  };
}

export default function TicketDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useAuth();
  const socket = useSocket();
  const onlineAgentIds = useOnlineAgents();

  const { currentTicket: ticket, comments, activities, agents, isDetailLoading } =
    useSelector((state) => state.tickets);

  const [rating, setRating] = useState(5);
  const [feedback, setFeedback] = useState('');
  const [ratingSubmitting, setRatingSubmitting] = useState(false);

  const [escalateOpen, setEscalateOpen] = useState(false);
  const [escalateReason, setEscalateReason] = useState('');
  const [closeConfirmOpen, setCloseConfirmOpen] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);

  const isStaff = user?.role === ROLES.AGENT || user?.role === ROLES.ADMIN;
  const isAdmin = user?.role === ROLES.ADMIN;

  useEffect(() => {
    dispatch(fetchTicketById(id));
    if (isStaff) {
      dispatch(fetchAgents());
    }
    return () => {
      dispatch(clearCurrentTicket());
    };
  }, [dispatch, id, isStaff]);

  useEffect(() => {
    if (!socket || !id) return;

    socket.emit('join_ticket', id);

    const handleCommentAdded = ({ ticketId, comment }) => {
      if (ticketId === id) {
        if (user?.role === ROLES.CUSTOMER && comment.isInternal) return;
        dispatch(addRealtimeComment(comment));
      }
    };

    const handleTicketUpdated = (updatedTicket) => {
      if (updatedTicket._id === id) {
        dispatch(updateRealtimeTicket(updatedTicket));
      }
    };

    socket.on('message:new', handleCommentAdded);
    socket.on('comment:added', handleCommentAdded);
    socket.on('ticket:updated', handleTicketUpdated);
    socket.on('ticket:statusChanged', ({ ticket: updated }) => {
      if (updated) handleTicketUpdated(updated);
    });

    return () => {
      socket.emit('leave_ticket', id);
      socket.off('message:new', handleCommentAdded);
      socket.off('comment:added', handleCommentAdded);
      socket.off('ticket:updated', handleTicketUpdated);
      socket.off('ticket:statusChanged');
    };
  }, [socket, id, dispatch, user?.role]);

  const handleStatusChange = async (status) => {
    try {
      await dispatch(changeTicketStatus({ id, status })).unwrap();
      dispatch(fetchTicketById(id));
      toast.success(`Status updated to ${formatLabel(status)}`);
    } catch (err) {
      toast.error(err || 'Failed to update status');
    }
  };

  const handlePriorityChange = async (priority) => {
    try {
      await dispatch(changeTicketPriority({ id, priority })).unwrap();
      dispatch(fetchTicketById(id));
      toast.success(`Priority updated to ${formatLabel(priority)}`);
    } catch (err) {
      toast.error(err || 'Failed to update priority');
    }
  };

  const handleAssignAgent = async (assignedAgent) => {
    try {
      await dispatch(assignTicketToAgent({ id, assignedAgent })).unwrap();
      dispatch(fetchTicketById(id));
      toast.success('Agent assignment updated');
    } catch (err) {
      toast.error(err || 'Failed to assign agent');
    }
  };

  const handleSatisfactionSubmit = async (e) => {
    e.preventDefault();
    setRatingSubmitting(true);
    try {
      await submitSatisfaction(id, { rating, feedback });
      toast.success('Thank you for your feedback!');
      dispatch(fetchTicketById(id));
    } catch (err) {
      toast.error(err.message || 'Failed to submit rating');
    } finally {
      setRatingSubmitting(false);
    }
  };

  const handleCustomerReopen = async () => {
    try {
      await reopenTicket(id);
      toast.success('Ticket reopened');
      dispatch(fetchTicketById(id));
    } catch (err) {
      toast.error(err.message || 'Failed to reopen ticket');
    }
  };

  const handleConfirmClose = async () => {
    setActionBusy(true);
    try {
      if (isStaff) {
        await dispatch(changeTicketStatus({ id, status: TICKET_STATUS.CLOSED })).unwrap();
      } else {
        await closeTicket(id);
      }
      toast.success('Ticket closed');
      setCloseConfirmOpen(false);
      dispatch(fetchTicketById(id));
    } catch (err) {
      toast.error(err?.message || err || 'Failed to close ticket');
    } finally {
      setActionBusy(false);
    }
  };

  const handleConfirmEscalate = async (e) => {
    e.preventDefault();
    setActionBusy(true);
    try {
      await escalateTicket(id, escalateReason.trim());
      toast.success('Ticket escalated to URGENT');
      setEscalateOpen(false);
      setEscalateReason('');
      dispatch(fetchTicketById(id));
    } catch (err) {
      toast.error(err.message || 'Failed to escalate ticket');
    } finally {
      setActionBusy(false);
    }
  };

  if (isDetailLoading || !ticket) {
    return (
      <div className="flex h-72 items-center justify-center">
        <Loader />
      </div>
    );
  }

  const isCustomer = user?.role === ROLES.CUSTOMER;
  const canReopen = isCustomer && ['RESOLVED', 'CLOSED'].includes(ticket.status);
  const canClose = ticket.status !== 'CLOSED';
  const canRate =
    isCustomer &&
    ['RESOLVED', 'CLOSED'].includes(ticket.status) &&
    !ticket.satisfaction?.rating;
  const slaInfo = getSlaCountdown(ticket);

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
          <ArrowLeft className="mr-1.5 h-4 w-4" />
          Back to Tickets
        </Button>

        <div className="flex flex-wrap items-center gap-2">
          {isStaff && !['RESOLVED', 'CLOSED'].includes(ticket.status) && (
            <Button
              size="sm"
              className="bg-[#34D399] text-[#080D1B] hover:bg-[#34D399]/90"
              onClick={() => handleStatusChange('RESOLVED')}
            >
              <CheckCircle2 className="mr-1.5 h-4 w-4" />
              Resolve Ticket
            </Button>
          )}

          {isStaff && canReopen && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleStatusChange('OPEN')}
            >
              Reopen Ticket
            </Button>
          )}

          {isStaff && ticket.priority !== 'URGENT' && ticket.status !== 'CLOSED' && (
            <Button
              variant="destructive"
              size="sm"
              onClick={() => setEscalateOpen(true)}
            >
              <ShieldAlert className="mr-1.5 h-4 w-4" />
              Escalate Ticket
            </Button>
          )}

          {isStaff && canClose && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCloseConfirmOpen(true)}
            >
              <CheckCircle2 className="mr-1.5 h-4 w-4 text-[#34D399]" />
              Close Ticket
            </Button>
          )}

          {isCustomer && canReopen && (
            <Button variant="outline" size="sm" onClick={handleCustomerReopen}>
              Reopen Ticket
            </Button>
          )}
          {isCustomer && canClose && (
            <Button variant="outline" size="sm" onClick={() => setCloseConfirmOpen(true)}>
              Close Ticket
            </Button>
          )}
        </div>
      </div>

      {/* Customer Progress Indicator */}
      {isCustomer && (
        <Card className="border-border bg-card shadow-sm">
          <CardContent className="p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Request Progress
              </span>
              {ticket.status === 'PENDING' && (
                <span className="rounded-full border border-[#FBBF24]/40 bg-[#FBBF24]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#FBBF24]">
                  Pending — Waiting for additional details
                </span>
              )}
              {ticket.status === 'CLOSED' && (
                <span className="rounded-full border border-[#34D399]/40 bg-[#34D399]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#34D399]">
                  Closed
                </span>
              )}
            </div>
            {(() => {
              const isResolvedOrClosed = ['RESOLVED', 'CLOSED'].includes(ticket.status);
              const isInProgress =
                isResolvedOrClosed ||
                ['IN_PROGRESS', 'PENDING', 'ESCALATED', 'REOPENED'].includes(
                  ticket.status
                );
              const isAssigned = isInProgress || Boolean(ticket.assignedAgent);
              const steps = [
                { label: 'Ticket Submitted', done: true },
                { label: 'Assigned', done: isAssigned },
                {
                  label: ticket.status === 'PENDING' ? 'Pending' : 'In Progress',
                  done: isInProgress,
                },
                {
                  label: ticket.status === 'CLOSED' ? 'Closed' : 'Resolved',
                  done: isResolvedOrClosed,
                },
              ];

              return (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {steps.map((step, idx) => (
                    <div key={step.label} className="flex items-center gap-2.5">
                      <div
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
                          step.done
                            ? 'border-[#34D399] bg-[#34D399]/20 text-[#34D399]'
                            : 'border-border bg-muted/40 text-muted-foreground'
                        }`}
                      >
                        {step.done ? '✓' : idx + 1}
                      </div>
                      <span
                        className={`text-xs font-medium ${
                          step.done ? 'text-foreground' : 'text-muted-foreground'
                        }`}
                      >
                        {step.label}
                      </span>
                    </div>
                  ))}
                </div>
              );
            })()}
          </CardContent>
        </Card>
      )}

      {/* Three-Column Desktop Workspace */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* LEFT COLUMN: Ticket Information, Customer Details, Ticket History */}
        <div className="space-y-6 lg:col-span-3">
          <Card className="border-border bg-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Ticket Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <p className="whitespace-pre-wrap leading-relaxed text-foreground">
                {ticket.description}
              </p>

              {ticket.tags?.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <Tag className="h-3.5 w-3.5 text-muted-foreground" />
                  {ticket.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md border border-border bg-muted/50 px-2 py-0.5 text-[11px] text-muted-foreground"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}

              {ticket.attachments?.length > 0 && (
                <div className="space-y-2 border-t border-border pt-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Attachments ({ticket.attachments.length})
                  </p>
                  <div className="space-y-1.5">
                    {ticket.attachments.map((file) => (
                      <a
                        key={file._id}
                        href={file.fileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-1.5 rounded-md border border-border bg-muted/40 px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-accent"
                      >
                        <FileText className="h-3.5 w-3.5 shrink-0 text-[#22D3EE]" />
                        <span className="truncate">{file.fileName}</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-border bg-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Customer Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 text-xs">
              <div className="flex items-center gap-2 text-foreground">
                <User className="h-3.5 w-3.5 text-[#8B5CF6]" />
                <span className="font-medium">{ticket.customer?.name || 'Customer'}</span>
              </div>
              {ticket.customer?.email && (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Mail className="h-3.5 w-3.5 text-[#22D3EE]" />
                  <span className="truncate">{ticket.customer.email}</span>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-border bg-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Ticket History</CardTitle>
            </CardHeader>
            <CardContent>
              <TicketTimeline activities={activities} />
            </CardContent>
          </Card>
        </div>

        {/* CENTER COLUMN: Subject Header, Conversation Timeline, Public Replies & Internal Notes */}
        <div className="space-y-6 lg:col-span-6">
          <Card className="border-border bg-card">
            <CardHeader className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-sm font-semibold text-[#22D3EE]">
                  {ticket.ticketId}
                </span>
                <StatusBadge status={ticket.status} />
                <PriorityBadge priority={ticket.priority} />
                {ticket.isSlaBreached && (
                  <span className="rounded-full border border-[#FB7185]/35 bg-[#FB7185]/15 px-2.5 py-0.5 text-xs font-semibold text-[#FB7185]">
                    SLA Breached
                  </span>
                )}
                {ticket.category && (
                  <span className="rounded-md border border-border bg-muted/60 px-2 py-0.5 text-xs font-medium text-foreground">
                    {ticket.category.name}
                  </span>
                )}
              </div>
              <CardTitle className="text-xl leading-snug text-foreground">
                {ticket.subject}
              </CardTitle>
            </CardHeader>
          </Card>

          {canRate && (
            <Card className="border-[#34D399]/35 bg-[#34D399]/10">
              <CardHeader>
                <CardTitle className="text-base">How was our support?</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSatisfactionSubmit} className="space-y-3">
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        className="p-1"
                      >
                        <Star
                          className={`h-6 w-6 ${
                            star <= rating
                              ? 'fill-[#FBBF24] text-[#FBBF24]'
                              : 'text-muted-foreground'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                  <textarea
                    rows={2}
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    placeholder="Optional feedback..."
                    className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground"
                  />
                  <Button type="submit" size="sm" disabled={ratingSubmitting}>
                    Submit Feedback
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}

          <Card className="border-border bg-card">
            <CardHeader>
              <CardTitle className="text-base">
                Conversation ({comments.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <TicketComments ticketId={id} comments={comments} />
            </CardContent>
          </Card>
        </div>

        {/* RIGHT COLUMN: Priority, Status, Assigned Agent, Category, SLA Countdown, Timestamps, AI */}
        <div className="space-y-6 lg:col-span-3">
          <Card className="border-border bg-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Properties &amp; SLA</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">
                  Status
                </label>
                {isStaff ? (
                  <select
                    value={ticket.status}
                    onChange={(e) => handleStatusChange(e.target.value)}
                    className="flex h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground"
                  >
                    {Object.values(TICKET_STATUS).map((s) => (
                      <option key={s} value={s}>
                        {formatLabel(s)}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div>
                    <StatusBadge status={ticket.status} />
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">
                  Priority
                </label>
                {isStaff ? (
                  <select
                    value={ticket.priority}
                    onChange={(e) => handlePriorityChange(e.target.value)}
                    className="flex h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground"
                  >
                    {Object.values(TICKET_PRIORITY).map((p) => (
                      <option key={p} value={p}>
                        {formatLabel(p)}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div>
                    <PriorityBadge priority={ticket.priority} />
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">
                  Assigned Agent
                </label>
                {isAdmin ? (
                  <select
                    value={ticket.assignedAgent?._id || ''}
                    onChange={(e) => handleAssignAgent(e.target.value)}
                    className="flex h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground"
                  >
                    <option value="">Unassigned</option>
                    {agents.map((ag) => (
                      <option key={ag._id} value={ag._id}>
                        {ag.name} ({ag.department || ag.role})
                      </option>
                    ))}
                  </select>
                ) : (
                  <p className="flex items-center gap-2 text-xs font-medium text-foreground">
                    {ticket.assignedAgent && (
                      <span
                        title={
                          onlineAgentIds.includes(ticket.assignedAgent._id)
                            ? 'Online'
                            : 'Offline'
                        }
                        className={`h-2 w-2 rounded-full ${
                          onlineAgentIds.includes(ticket.assignedAgent._id)
                            ? 'bg-[#34D399]'
                            : 'bg-[#718096]'
                        }`}
                      />
                    )}
                    {ticket.assignedAgent?.name || 'Unassigned'}
                  </p>
                )}
              </div>

              <Separator />

              <div className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Category</span>
                  <span className="font-medium text-foreground">
                    {ticket.category?.name || 'Uncategorized'}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1 text-muted-foreground">
                    <Clock className="h-3.5 w-3.5" />
                    SLA Countdown
                  </span>
                  <span className={slaInfo.tone}>{slaInfo.label}</span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1 text-muted-foreground">
                    <Calendar className="h-3.5 w-3.5" />
                    Created
                  </span>
                  <span className="text-foreground">{formatDateTime(ticket.createdAt)}</span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1 text-muted-foreground">
                    <Calendar className="h-3.5 w-3.5" />
                    Last Updated
                  </span>
                  <span className="text-foreground">{formatDateTime(ticket.updatedAt)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {isStaff && (
            <AiSuggestionPanel
              ticketId={id}
              initialSuggestion={ticket.aiSuggestion}
              initialSentiment={ticket.sentiment}
            />
          )}
        </div>
      </div>

      {/* Escalate Confirmation Modal */}
      <Modal
        open={escalateOpen}
        onClose={() => setEscalateOpen(false)}
        title="Escalate Ticket to Urgent"
        description="This will immediately elevate the ticket priority to URGENT and notify assigned staff."
      >
        <form onSubmit={handleConfirmEscalate} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Escalation Reason (optional)
            </label>
            <textarea
              rows={3}
              value={escalateReason}
              onChange={(e) => setEscalateReason(e.target.value)}
              placeholder="Explain why this ticket requires urgent escalation..."
              className="w-full rounded-lg border border-border bg-background p-3 text-sm text-foreground focus:border-primary focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setEscalateOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="destructive" disabled={actionBusy}>
              {actionBusy ? 'Escalating...' : 'Confirm Escalation'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Close Ticket Confirmation Dialog */}
      <ConfirmDialog
        open={closeConfirmOpen}
        onClose={() => setCloseConfirmOpen(false)}
        onConfirm={handleConfirmClose}
        title="Close Support Ticket"
        message={`Are you sure you want to close ticket ${ticket.ticketId}?`}
        confirmLabel="Close Ticket"
        loading={actionBusy}
      />
    </div>
  );
}
