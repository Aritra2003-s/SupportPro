import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Send,
  MessageSquare,
  Search,
  Lock,
  User,
  Clock,
  ExternalLink,
  Paperclip,
  FileText,
} from 'lucide-react';
import * as ticketApi from '@/api/ticketApi';
import useAuth from '@/hooks/useAuth';
import { useSocket } from '@/providers/SocketProvider';
import { formatDateTime, formatRelativeTime, getInitials } from '@/utils/formatters';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import StatusBadge from '@/components/common/StatusBadge';
import PriorityBadge from '@/components/common/PriorityBadge';
import Loader from '@/components/common/Loader';
import EmptyState from '@/components/common/EmptyState';
import FileUploader from '@/components/common/FileUploader';

const STATUS_OPTIONS = ['OPEN', 'IN_PROGRESS', 'PENDING', 'RESOLVED', 'CLOSED', 'ESCALATED'];
const PRIORITY_OPTIONS = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];

const isImageFile = (file) =>
  (file?.mimeType || file?.fileType || '').startsWith('image/') ||
  /\.(png|jpe?g|gif|webp)$/i.test(file?.fileName || file?.fileUrl || '');

export default function ConversationsPage() {
  const { user } = useAuth();
  const socket = useSocket();
  const isStaff = ['AGENT', 'ADMIN'].includes(user?.role);

  const [tickets, setTickets] = useState([]);
  const [selected, setSelected] = useState(null);
  const [comments, setComments] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [reply, setReply] = useState('');
  const [isInternal, setIsInternal] = useState(false);
  const [attachments, setAttachments] = useState([]);
  const [showUploader, setShowUploader] = useState(false);
  const [unreadMap, setUnreadMap] = useState({});
  const [typingUser, setTypingUser] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const loadTickets = async () => {
      try {
        const { data } = await ticketApi.getTickets({ limit: 30 });
        const list = data.data?.tickets || [];
        setTickets(list);
        if (list.length > 0) setSelected(list[0]);
      } catch (err) {
        toast.error(err.message || 'Failed to load conversations');
      } finally {
        setLoading(false);
      }
    };
    loadTickets();
  }, []);

  useEffect(() => {
    if (!selected?._id) return;
    const loadComments = async () => {
      try {
        const { data } = await ticketApi.getTicketComments(selected._id);
        setComments(data.data?.comments || []);
      } catch {
        setComments([]);
      }
    };
    loadComments();

    if (socket) {
      socket.emit('join_ticket', selected._id);
      const onNewMsg = (payload) => {
        if (!payload?.comment) return;
        if (!isStaff && payload.comment.isInternal) return;
        if (payload.ticketId === selected._id) {
          setComments((prev) =>
            prev.some((c) => c._id === payload.comment._id)
              ? prev
              : [...prev, payload.comment]
          );
        } else if (payload.ticketId) {
          setUnreadMap((prev) => ({
            ...prev,
            [payload.ticketId]: (prev[payload.ticketId] || 0) + 1,
          }));
        }
      };
      const onTypingStart = (payload) => {
        if (payload?.ticketId === selected._id && payload?.userId !== user?._id) {
          setTypingUser(payload.userName || 'Someone');
        }
      };
      const onTypingStop = (payload) => {
        if (payload?.ticketId === selected._id && payload?.userId !== user?._id) {
          setTypingUser('');
        }
      };
      socket.on('message:new', onNewMsg);
      socket.on('typing:start', onTypingStart);
      socket.on('typing:stop', onTypingStop);
      return () => {
        socket.emit('leave_ticket', selected._id);
        socket.off('message:new', onNewMsg);
        socket.off('typing:start', onTypingStart);
        socket.off('typing:stop', onTypingStop);
      };
    }
  }, [selected?._id, socket, isStaff]);

  const filteredTickets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tickets.filter((t) => {
      const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
      const matchesPriority =
        priorityFilter === 'all' || t.priority === priorityFilter;
      const matchesQuery =
        !q ||
        t.ticketId?.toLowerCase().includes(q) ||
        t.subject?.toLowerCase().includes(q) ||
        t.customer?.name?.toLowerCase().includes(q);
      return matchesStatus && matchesPriority && matchesQuery;
    });
  }, [tickets, search, statusFilter, priorityFilter]);

  const handleSelectTicket = (ticket) => {
    setSelected(ticket);
    setUnreadMap((prev) => {
      if (!prev[ticket._id]) return prev;
      const next = { ...prev };
      delete next[ticket._id];
      return next;
    });
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!reply.trim() || !selected?._id) return;
    setSending(true);
    try {
      const { data } = await ticketApi.addTicketComment(selected._id, {
        body: reply.trim(),
        isInternal: isStaff ? isInternal : false,
        attachments: attachments.map((a) => a._id),
      });
      setComments((prev) =>
        prev.some((c) => c._id === data.data.comment._id)
          ? prev
          : [...prev, data.data.comment]
      );
      setReply('');
      setAttachments([]);
      setShowUploader(false);
      toast.success(isInternal ? 'Internal note added' : 'Reply sent');
    } catch (err) {
      toast.error(err.message || 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const handleStatusChange = async (nextStatus) => {
    if (!selected?._id || nextStatus === selected.status) return;
    try {
      const { data } = await ticketApi.updateTicketStatus(selected._id, nextStatus);
      const updated = data.data?.ticket || { ...selected, status: nextStatus };
      setSelected(updated);
      setTickets((prev) =>
        prev.map((t) => (t._id === selected._id ? { ...t, status: updated.status } : t))
      );
      toast.success(`Status updated to ${nextStatus}`);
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

  if (tickets.length === 0) {
    return (
      <EmptyState
        icon={MessageSquare}
        title="No conversations yet"
        description="Tickets and customer replies will appear here."
      />
    );
  }

  const detailPrefix =
    user?.role === 'ADMIN'
      ? '/admin/tickets'
      : user?.role === 'AGENT'
      ? '/agent/tickets'
      : '/customer/tickets';

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          {isStaff ? 'Ticket Workspace' : 'Conversations'}
        </h1>
        <p className="text-sm text-muted-foreground">
          {isStaff
            ? 'Three-pane workspace for rapid triage, replies, internal notes, and SLA inspection.'
            : 'View and reply to your active support ticket threads.'}
        </p>
      </div>

      <div className="grid overflow-hidden rounded-xl border bg-card shadow-sm lg:grid-cols-12">
        {/* LEFT PANE: Ticket Queue */}
        <div className="flex max-h-[640px] flex-col border-b lg:col-span-3 lg:border-b-0 lg:border-r">
          <div className="space-y-2 border-b p-3">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search queue..."
                className="h-8 pl-8 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-8 w-full rounded-md border border-input bg-background px-2 text-xs"
              >
                <option value="all">All Statuses</option>
                {STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="h-8 w-full rounded-md border border-input bg-background px-2 text-xs"
              >
                <option value="all">All Priorities</option>
                {PRIORITY_OPTIONS.map((pr) => (
                  <option key={pr} value={pr}>
                    {pr}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex-1 divide-y overflow-y-auto">
            {filteredTickets.length === 0 ? (
              <p className="p-4 text-center text-xs text-muted-foreground">
                No matching tickets.
              </p>
            ) : (
              filteredTickets.map((t) => {
                const unreadCount = unreadMap[t._id] || 0;
                return (
                  <button
                    key={t._id}
                    type="button"
                    onClick={() => handleSelectTicket(t)}
                    className={cn(
                      'w-full p-3.5 text-left transition-colors hover:bg-muted/40',
                      selected?._id === t._id && 'border-l-2 border-l-primary bg-primary/5'
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold text-[#22D3EE]">
                        {t.ticketId}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {unreadCount > 0 && (
                          <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#8B5CF6] px-1 text-[10px] font-bold text-white">
                            {unreadCount}
                          </span>
                        )}
                        <PriorityBadge priority={t.priority} />
                      </div>
                    </div>
                    <p className="mt-1 truncate text-xs font-semibold">
                      {t.subject}
                    </p>
                    {!isStaff && (
                      <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                        Agent: {t.assignedAgent?.name || 'Awaiting assignment'}
                      </p>
                    )}
                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-muted-foreground">
                      <StatusBadge status={t.status} />
                      <span>{formatRelativeTime(t.updatedAt)}</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* CENTER PANE: Conversation & Composer */}
        <div
          className={cn(
            'flex max-h-[640px] flex-col',
            isStaff ? 'lg:col-span-6 lg:border-r' : 'lg:col-span-9'
          )}
        >
          {selected && (
            <>
              <div className="border-b px-5 py-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-primary">
                        {selected.ticketId}
                      </span>
                      <StatusBadge status={selected.status} />
                      <PriorityBadge priority={selected.priority} />
                    </div>
                    <h2 className="mt-1 truncate text-sm font-semibold">
                      {selected.subject}
                    </h2>
                  </div>
                  <Link
                    to={`${detailPrefix}/${selected._id}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    Full View <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>
                {selected.description && (
                  <p className="mt-2 line-clamp-2 rounded-md bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                    {selected.description}
                  </p>
                )}
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto p-4">
                {comments.length === 0 ? (
                  <p className="py-12 text-center text-sm text-muted-foreground">
                    No messages on this ticket yet.
                  </p>
                ) : (
                  comments.map((c) => {
                    const author = c.author || c.sender;
                    const staffMsg = ['AGENT', 'ADMIN'].includes(author?.role);
                    return (
                      <div
                        key={c._id}
                        className={cn(
                          'flex gap-2.5',
                          staffMsg && !c.isInternal ? 'justify-end' : 'justify-start'
                        )}
                      >
                        <div
                          className={cn(
                            'max-w-[82%] rounded-xl px-4 py-2.5 text-sm',
                            c.isInternal
                              ? 'w-full border border-amber-300 bg-amber-50/80 text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/30 dark:text-amber-100'
                              : staffMsg
                              ? 'bg-primary text-primary-foreground'
                              : 'bg-muted'
                          )}
                        >
                          <div className="mb-1 flex items-center gap-2 text-[11px] opacity-80">
                            <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-black/15 text-[9px] font-bold">
                              {getInitials(author?.name)}
                            </span>
                            <span className="font-semibold">
                              {author?.name || 'User'}
                            </span>
                            {c.isInternal && (
                              <Badge
                                variant="outline"
                                className="h-4 border-amber-500 px-1.5 text-[9px] text-amber-800 dark:text-amber-200"
                              >
                                <Lock className="mr-1 h-2.5 w-2.5" /> Internal Note
                              </Badge>
                            )}
                            <span>· {formatRelativeTime(c.createdAt)}</span>
                          </div>
                          <p className="whitespace-pre-wrap leading-relaxed">
                            {c.body}
                          </p>
                          {c.attachments?.length > 0 && (
                            <div className="mt-2.5 flex flex-wrap gap-2">
                              {c.attachments.map((file) =>
                                isImageFile(file) ? (
                                  <a
                                    key={file._id}
                                    href={file.fileUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="overflow-hidden rounded-md border border-border/70 bg-background/80"
                                  >
                                    <img
                                      src={file.fileUrl}
                                      alt={file.fileName}
                                      className="h-16 w-24 object-cover"
                                    />
                                  </a>
                                ) : (
                                  <a
                                    key={file._id}
                                    href={file.fileUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 rounded border border-border/70 bg-background/80 px-2 py-1 text-[11px] text-foreground hover:border-[#22D3EE]"
                                  >
                                    <FileText className="h-3 w-3 text-[#22D3EE]" />
                                    {file.fileName}
                                  </a>
                                )
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <form onSubmit={handleSend} className="space-y-2 border-t p-3">
                {typingUser && (
                  <p className="text-[11px] italic text-muted-foreground">
                    {typingUser} is typing...
                  </p>
                )}
                {isStaff && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsInternal(false)}
                      className={cn(
                        'rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                        !isInternal
                          ? 'bg-primary text-primary-foreground'
                          : 'text-muted-foreground hover:bg-muted'
                      )}
                    >
                      Public Reply
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsInternal(true)}
                      className={cn(
                        'inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                        isInternal
                          ? 'bg-amber-500 text-white'
                          : 'text-muted-foreground hover:bg-muted'
                      )}
                    >
                      <Lock className="h-3 w-3" />
                      Internal Note
                    </button>
                  </div>
                )}

                {showUploader && (
                  <FileUploader
                    attachments={attachments}
                    onChange={setAttachments}
                    ticketId={selected._id}
                  />
                )}

                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => setShowUploader((prev) => !prev)}
                    title="Attach files"
                  >
                    <Paperclip className="h-4 w-4" />
                  </Button>
                  <input
                    value={reply}
                    onChange={(e) => {
                      setReply(e.target.value);
                      if (socket && selected?._id) {
                        socket.emit(
                          e.target.value ? 'typing:start' : 'typing:stop',
                          { ticketId: selected._id, userName: user?.name }
                        );
                      }
                    }}
                    onBlur={() => {
                      if (socket && selected?._id) {
                        socket.emit('typing:stop', { ticketId: selected._id });
                      }
                    }}
                    placeholder={
                      isInternal
                        ? 'Write a private internal note (hidden from customer)...'
                        : 'Write a reply...'
                    }
                    className={cn(
                      'flex-1 rounded-lg border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring',
                      isInternal && 'border-amber-400 bg-amber-50/40 dark:bg-amber-950/20'
                    )}
                  />
                  <Button type="submit" disabled={sending || !reply.trim()}>
                    <Send className="mr-1.5 h-4 w-4" />
                    {isInternal ? 'Save Note' : 'Send'}
                  </Button>
                </div>
              </form>
            </>
          )}
        </div>

        {/* RIGHT PANE: Customer & Ticket Properties Inspector (Staff only) */}
        {isStaff && selected && (
          <div className="space-y-4 bg-muted/20 p-4 text-xs lg:col-span-3">
            <div>
              <h3 className="mb-2 flex items-center gap-1.5 font-semibold uppercase tracking-wider text-muted-foreground">
                <User className="h-3.5 w-3.5" /> Customer
              </h3>
              <div className="rounded-lg border bg-card p-3 space-y-1">
                <p className="text-sm font-semibold">
                  {selected.customer?.name || 'Unknown Customer'}
                </p>
                <p className="text-muted-foreground">
                  {selected.customer?.email || 'No email'}
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              <h3 className="font-semibold uppercase tracking-wider text-muted-foreground">
                Ticket Properties
              </h3>

              <div className="space-y-1">
                <span className="text-muted-foreground">Status</span>
                <select
                  value={selected.status}
                  onChange={(e) => handleStatusChange(e.target.value)}
                  className="h-8 w-full rounded-md border border-input bg-card px-2 text-xs font-medium"
                >
                  {STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-between rounded-lg border bg-card p-2.5">
                <span className="text-muted-foreground">Priority</span>
                <PriorityBadge priority={selected.priority} />
              </div>

              <div className="flex items-center justify-between rounded-lg border bg-card p-2.5">
                <span className="text-muted-foreground">Category</span>
                <span className="font-medium">
                  {selected.category?.name || 'Uncategorized'}
                </span>
              </div>

              <div className="flex items-center justify-between rounded-lg border bg-card p-2.5">
                <span className="text-muted-foreground">Assigned Agent</span>
                <span className="font-medium">
                  {selected.assignedAgent?.name || 'Unassigned'}
                </span>
              </div>

              <div className="rounded-lg border bg-card p-2.5">
                <div className="flex items-center gap-1 text-muted-foreground">
                  <Clock className="h-3 w-3" /> SLA Due Date
                </div>
                <p className="mt-1 font-medium">
                  {selected.dueDate ? formatDateTime(selected.dueDate) : 'Not set'}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
