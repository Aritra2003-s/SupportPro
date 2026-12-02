import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import {
  PlusCircle,
  MessageSquare,
  LayoutList,
  Columns3,
  Eye,
  Pencil,
  Trash2,
  UserPlus,
  RefreshCw,
  Download,
  Bookmark,
} from 'lucide-react';
import {
  fetchTickets,
  fetchCategories,
  fetchAgents,
  editTicket,
  removeTicket,
  assignTicketToAgent,
  changeTicketStatus,
} from './ticketSlice';
import * as ticketApi from '@/api/ticketApi';
import { exportReport } from '@/api/analyticsApi';
import useAuth from '@/hooks/useAuth';
import useDebounce from '@/hooks/useDebounce';
import { useSocket } from '@/providers/SocketProvider';
import { ROLES, TICKET_STATUS, TICKET_PRIORITY } from '@/utils/constants';
import { formatDate, formatLabel } from '@/utils/formatters';
import { Button } from '@/components/ui/button';
import { Tabs } from '@/components/ui/tabs';
import StatusBadge from '@/components/common/StatusBadge';
import PriorityBadge from '@/components/common/PriorityBadge';
import Pagination from '@/components/common/Pagination';
import EmptyState from '@/components/common/EmptyState';
import { TableSkeleton } from '@/components/common/Skeleton';
import { Modal, ConfirmDialog } from '@/components/common/Modal';
import FormField from '@/components/common/FormField';
import TicketFilters from './TicketFilters';

export default function TicketListPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useAuth();
  const socket = useSocket();
  const { items, meta, categories, agents, isLoading } = useSelector(
    (state) => state.tickets
  );

  const isAdmin =
    user?.role === ROLES.ADMIN;
  const isAgent = user?.role === ROLES.AGENT;
  const isStaff = isAdmin || isAgent;

  const [viewMode, setViewMode] = useState('table'); // 'table' | 'kanban'
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkStatus, setBulkStatus] = useState('');
  const [bulkAgent, setBulkAgent] = useState('');

  const [editTarget, setEditTarget] = useState(null);
  const [assignTarget, setAssignTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [filters, setFilters] = useState({
    search: '',
    status: 'all',
    priority: 'all',
    category: 'all',
    assignedAgent: 'all',
    slaStatus: 'all',
    createdFrom: '',
    updatedFrom: '',
    sortBy: 'createdAt',
    sortOrder: 'desc',
    page: 1,
  });
  const [activeSavedView, setActiveSavedView] = useState('all');
  const [exporting, setExporting] = useState(false);

  const debouncedSearch = useDebounce(filters.search, 350);

  const agentQueueTab =
    filters.priority === 'URGENT'
      ? 'urgent'
      : filters.status === 'OPEN'
      ? 'open'
      : filters.status === 'IN_PROGRESS'
      ? 'in_progress'
      : filters.status === 'PENDING'
      ? 'pending'
      : filters.status === 'RESOLVED'
      ? 'resolved'
      : 'all';

  const handleAgentTabChange = (tabId) => {
    setFilters((prev) => {
      const next = { ...prev, page: 1 };
      if (tabId === 'all') {
        return { ...next, status: 'all', priority: 'all' };
      }
      if (tabId === 'open') {
        return { ...next, status: 'OPEN', priority: 'all' };
      }
      if (tabId === 'in_progress') {
        return { ...next, status: 'IN_PROGRESS', priority: 'all' };
      }
      if (tabId === 'pending') {
        return { ...next, status: 'PENDING', priority: 'all' };
      }
      if (tabId === 'resolved') {
        return { ...next, status: 'RESOLVED', priority: 'all' };
      }
      if (tabId === 'urgent') {
        return { ...next, status: 'all', priority: 'URGENT' };
      }
      return next;
    });
  };

  useEffect(() => {
    dispatch(fetchCategories());
    if (isStaff) dispatch(fetchAgents());
  }, [dispatch, isStaff]);

  const reloadTickets = () => {
    dispatch(
      fetchTickets({
        page: filters.page,
        limit: viewMode === 'kanban' ? 50 : 10,
        status: filters.status,
        priority: filters.priority,
        category: filters.category,
        assignedAgent: filters.assignedAgent,
        slaStatus: filters.slaStatus,
        createdFrom: filters.createdFrom || undefined,
        updatedFrom: filters.updatedFrom || undefined,
        sortBy: filters.sortBy,
        sortOrder: filters.sortOrder,
        search: debouncedSearch,
      })
    );
  };

  useEffect(() => {
    reloadTickets();
  }, [
    dispatch,
    viewMode,
    filters.page,
    filters.status,
    filters.priority,
    filters.category,
    filters.assignedAgent,
    filters.slaStatus,
    filters.createdFrom,
    filters.updatedFrom,
    filters.sortBy,
    filters.sortOrder,
    debouncedSearch,
  ]);

  useEffect(() => {
    if (!socket) return;
    const refresh = () => reloadTickets();
    socket.on('ticket:created', refresh);
    socket.on('ticket:assigned', refresh);
    socket.on('ticket:updated', refresh);
    socket.on('ticket:resolved', refresh);
    return () => {
      socket.off('ticket:created', refresh);
      socket.off('ticket:assigned', refresh);
      socket.off('ticket:updated', refresh);
      socket.off('ticket:resolved', refresh);
    };
  }, [socket]);

  const handleFilterChange = (key, value) => {
    setActiveSavedView('custom');
    setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));
  };

  const handleReset = () => {
    setActiveSavedView('all');
    setFilters({
      search: '',
      status: 'all',
      priority: 'all',
      category: 'all',
      assignedAgent: 'all',
      slaStatus: 'all',
      createdFrom: '',
      updatedFrom: '',
      sortBy: 'createdAt',
      sortOrder: 'desc',
      page: 1,
    });
  };

  const applySavedView = (viewId) => {
    setActiveSavedView(viewId);
    const base = {
      search: '',
      status: 'all',
      priority: 'all',
      category: 'all',
      assignedAgent: 'all',
      slaStatus: 'all',
      createdFrom: '',
      updatedFrom: '',
      sortBy: 'createdAt',
      sortOrder: 'desc',
      page: 1,
    };
    if (viewId === 'unassigned') {
      setFilters({ ...base, assignedAgent: 'unassigned' });
    } else if (viewId === 'urgent') {
      setFilters({ ...base, priority: 'URGENT', status: 'OPEN' });
    } else if (viewId === 'sla_breached') {
      setFilters({ ...base, slaStatus: 'breached' });
    } else {
      setFilters(base);
    }
  };

  const handleExportTickets = async () => {
    setExporting(true);
    try {
      const res = await exportReport('tickets', 'csv');
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'supportpro-tickets.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Tickets exported');
    } catch {
      toast.error('Failed to export tickets');
    } finally {
      setExporting(false);
    }
  };

  const basePath = isAdmin
    ? '/admin/tickets'
    : user?.role === ROLES.AGENT
    ? '/agent/tickets'
    : '/customer/tickets';

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === items.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(items.map((t) => t._id));
    }
  };

  const handleBulkStatus = async () => {
    if (!bulkStatus || selectedIds.length === 0) return;
    try {
      await ticketApi.bulkUpdateStatus(selectedIds, bulkStatus);
      toast.success(`Updated ${selectedIds.length} ticket(s)`);
      setSelectedIds([]);
      setBulkStatus('');
      reloadTickets();
    } catch (err) {
      toast.error(err.message || 'Bulk status update failed');
    }
  };

  const handleBulkAssign = async () => {
    if (selectedIds.length === 0) return;
    try {
      await ticketApi.bulkAssignTickets(selectedIds, bulkAgent);
      toast.success(`Updated assignment on ${selectedIds.length} ticket(s)`);
      setSelectedIds([]);
      setBulkAgent('');
      reloadTickets();
    } catch (err) {
      toast.error(err.message || 'Bulk assignment failed');
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    try {
      await dispatch(
        editTicket({
          id: editTarget._id,
          data: {
            subject: editTarget.subject,
            priority: editTarget.priority,
            status: editTarget.status,
          },
        })
      ).unwrap();
      toast.success('Ticket updated');
      setEditTarget(null);
    } catch (err) {
      toast.error(err || 'Failed to update ticket');
    }
  };

  const handleConfirmAssign = async (e) => {
    e.preventDefault();
    try {
      await dispatch(
        assignTicketToAgent({
          id: assignTarget._id,
          assignedAgent: assignTarget.agentId,
        })
      ).unwrap();
      toast.success('Agent assigned');
      setAssignTarget(null);
    } catch (err) {
      toast.error(err || 'Failed to assign agent');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await dispatch(removeTicket(deleteTarget._id)).unwrap();
      toast.success(`Deleted ${deleteTarget.ticketId}`);
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err || 'Failed to delete ticket');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {isAdmin
              ? 'Ticket Management'
              : isAgent
              ? 'My Support Queue'
              : 'My Support Requests'}
          </h1>
          <p className="text-sm text-muted-foreground">
            {user?.role === ROLES.CUSTOMER
              ? 'View and track your submitted support requests'
              : isAgent
              ? 'Manage, prioritize, and resolve customer requests assigned to you.'
              : 'Manage, prioritize, assign, and resolve customer support requests.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={reloadTickets}
            disabled={isLoading}
          >
            <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>

          {isAdmin && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportTickets}
              disabled={exporting}
            >
              <Download className="mr-1.5 h-3.5 w-3.5" />
              {exporting ? 'Exporting...' : 'Export'}
            </Button>
          )}

          <div className="flex rounded-lg border border-border bg-card p-1">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                viewMode === 'table'
                  ? 'bg-[#8B5CF6] text-white'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <LayoutList className="h-3.5 w-3.5" />
              Table
            </button>
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                viewMode === 'kanban'
                  ? 'bg-[#8B5CF6] text-white'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Columns3 className="h-3.5 w-3.5" />
              Kanban
            </button>
          </div>

          {user?.role !== ROLES.AGENT && (
            <Button asChild>
              <Link to={`${basePath}/new`}>
                <PlusCircle className="mr-2 h-4 w-4" />
                New Ticket
              </Link>
            </Button>
          )}
        </div>
      </div>

      {/* Agent Queue Tabs */}
      {isAgent && (
        <Tabs
          value={agentQueueTab}
          onChange={handleAgentTabChange}
          items={[
            { id: 'all', label: 'All Assigned' },
            { id: 'open', label: 'Open' },
            { id: 'in_progress', label: 'In Progress' },
            { id: 'pending', label: 'Pending' },
            { id: 'resolved', label: 'Resolved' },
            { id: 'urgent', label: 'Urgent' },
          ]}
        />
      )}

      {/* Saved Views */}
      {isAdmin && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
            <Bookmark className="h-3.5 w-3.5 text-[#8B5CF6]" />
            Saved Views:
          </span>
          {[
            { id: 'all', label: 'All Tickets' },
            { id: 'unassigned', label: 'Unassigned' },
            { id: 'urgent', label: 'Urgent Open' },
            { id: 'sla_breached', label: 'SLA Breached' },
          ].map((view) => (
            <button
              key={view.id}
              type="button"
              onClick={() => applySavedView(view.id)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                activeSavedView === view.id
                  ? 'border-[#8B5CF6] bg-[#8B5CF6]/15 text-[#8B5CF6]'
                  : 'border-border bg-card text-muted-foreground hover:border-[#22D3EE]/50 hover:text-foreground'
              }`}
            >
              {view.label}
            </button>
          ))}
        </div>
      )}

      <TicketFilters
        filters={filters}
        categories={categories}
        agents={agents}
        isAdmin={isAdmin}
        onFilterChange={handleFilterChange}
        onReset={handleReset}
      />

      {/* Bulk Action Bar */}
      {isStaff && selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#8B5CF6]/40 bg-[#8B5CF6]/10 px-4 py-3 text-sm">
          <span className="font-semibold text-foreground">
            {selectedIds.length} ticket(s) selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={bulkStatus}
              onChange={(e) => setBulkStatus(e.target.value)}
              className="h-8 rounded border border-border bg-background px-2 text-xs text-foreground"
            >
              <option value="">Bulk Status...</option>
              {Object.values(TICKET_STATUS).map((s) => (
                <option key={s} value={s}>
                  {formatLabel(s)}
                </option>
              ))}
            </select>
            <Button size="sm" variant="outline" onClick={handleBulkStatus}>
              Apply Status
            </Button>

            {isAdmin && (
              <>
                <select
                  value={bulkAgent}
                  onChange={(e) => setBulkAgent(e.target.value)}
                  className="h-8 rounded border border-border bg-background px-2 text-xs text-foreground"
                >
                  <option value="">Unassign / Select Agent...</option>
                  {agents.map((ag) => (
                    <option key={ag._id} value={ag._id}>
                      {ag.name}
                    </option>
                  ))}
                </select>
                <Button size="sm" onClick={handleBulkAssign}>
                  Assign Selected
                </Button>
              </>
            )}
          </div>
        </div>
      )}

      {isLoading ? (
        <TableSkeleton rows={6} cols={8} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No tickets found"
          description="Try adjusting your search or filters, or create a new support ticket."
          action={
            user?.role !== ROLES.AGENT && (
              <Button asChild>
                <Link to={`${basePath}/new`}>Create Ticket</Link>
              </Button>
            )
          }
        />
      ) : viewMode === 'kanban' ? (
        <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-5">
          {Object.values(TICKET_STATUS).map((colStatus) => {
            const colTickets = items.filter((t) => t.status === colStatus);
            return (
              <div
                key={colStatus}
                className="flex flex-col rounded-xl border border-border bg-[var(--sp-bg-section)] p-3"
              >
                <div className="mb-3 flex items-center justify-between px-1">
                  <StatusBadge status={colStatus} />
                  <span className="text-xs font-semibold text-muted-foreground">
                    {colTickets.length}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {colTickets.map((t) => (
                    <div
                      key={t._id}
                      className="rounded-lg border border-border bg-card p-3 shadow-sm transition-all hover:border-primary/40"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => navigate(`${basePath}/${t._id}`)}
                          className="font-mono text-xs font-semibold text-[#22D3EE] hover:underline"
                        >
                          {t.ticketId}
                        </button>
                        <PriorityBadge priority={t.priority} />
                      </div>
                      <p
                        onClick={() => navigate(`${basePath}/${t._id}`)}
                        className="mt-1.5 cursor-pointer text-sm font-medium text-foreground line-clamp-2"
                      >
                        {t.subject}
                      </p>
                      <p className="mt-2 text-xs text-muted-foreground">
                        {t.customer?.name} ·{' '}
                        {t.assignedAgent?.name || 'Unassigned'}
                      </p>

                      {isStaff && (
                        <select
                          value={t.status}
                          onChange={(e) =>
                            dispatch(
                              changeTicketStatus({
                                id: t._id,
                                status: e.target.value,
                              })
                            )
                          }
                          className="mt-2 h-7 w-full rounded border border-border bg-background px-2 text-[11px] text-foreground"
                        >
                          {Object.values(TICKET_STATUS).map((s) => (
                            <option key={s} value={s}>
                              Move to {formatLabel(s)}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-muted/60 text-xs uppercase text-muted-foreground">
                <tr>
                  {isStaff && (
                    <th className="px-3 py-3">
                      <input
                        type="checkbox"
                        checked={
                          items.length > 0 &&
                          selectedIds.length === items.length
                        }
                        onChange={toggleSelectAll}
                      />
                    </th>
                  )}
                  <th className="px-4 py-3 font-medium">Ticket ID</th>
                  <th className="px-4 py-3 font-medium">Subject</th>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium">Priority</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">SLA</th>
                  <th className="px-4 py-3 font-medium">Assigned Agent</th>
                  <th className="px-4 py-3 font-medium">Created</th>
                  <th className="px-4 py-3 font-medium">Updated</th>
                  <th className="px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {items.map((ticket) => (
                  <tr key={ticket._id} className="transition-colors hover:bg-primary/5">
                    {isStaff && (
                      <td className="px-3 py-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(ticket._id)}
                          onChange={() => toggleSelect(ticket._id)}
                        />
                      </td>
                    )}
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-semibold text-[#22D3EE]">
                      {ticket.ticketId}
                    </td>
                    <td
                      onClick={() => navigate(`${basePath}/${ticket._id}`)}
                      className="max-w-[200px] cursor-pointer truncate px-4 py-3 font-medium text-foreground hover:text-primary"
                    >
                      {ticket.subject}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                      {ticket.customer?.name || '—'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                      {ticket.category?.name || 'Uncategorized'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <PriorityBadge priority={ticket.priority} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <StatusBadge status={ticket.status} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs">
                      {['RESOLVED', 'CLOSED'].includes(ticket.status) ? (
                        <span className="rounded-full border border-[#34D399]/30 bg-[#34D399]/10 px-2 py-0.5 font-medium text-[#34D399]">
                          Met
                        </span>
                      ) : ticket.isSlaBreached ||
                        (ticket.dueDate && new Date(ticket.dueDate) < new Date()) ? (
                        <span className="rounded-full border border-[#FB7185]/30 bg-[#FB7185]/10 px-2 py-0.5 font-medium text-[#FB7185]">
                          Breached
                        </span>
                      ) : ticket.dueDate ? (
                        <span className="rounded-full border border-[#22D3EE]/30 bg-[#22D3EE]/10 px-2 py-0.5 font-medium text-[#22D3EE]">
                          On Track
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                      {ticket.assignedAgent?.name || (
                        <span className="italic text-muted-foreground/70">
                          Unassigned
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                      {formatDate(ticket.createdAt)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                      {formatDate(ticket.updatedAt)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          title="View"
                          onClick={() => navigate(`${basePath}/${ticket._id}`)}
                        >
                          <Eye className="h-4 w-4 text-slate-600" />
                        </Button>
                        {isStaff && (
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Edit"
                            onClick={() =>
                              setEditTarget({
                                _id: ticket._id,
                                subject: ticket.subject,
                                priority: ticket.priority,
                                status: ticket.status,
                              })
                            }
                          >
                            <Pencil className="h-4 w-4 text-blue-600" />
                          </Button>
                        )}
                        {isAdmin && (
                          <>
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Assign Agent"
                              onClick={() =>
                                setAssignTarget({
                                  _id: ticket._id,
                                  ticketId: ticket.ticketId,
                                  agentId: ticket.assignedAgent?._id || '',
                                })
                              }
                            >
                              <UserPlus className="h-4 w-4 text-indigo-600" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Delete"
                              onClick={() => setDeleteTarget(ticket)}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="px-4 pb-4">
            <Pagination
              page={meta.page}
              totalPages={meta.totalPages}
              total={meta.total}
              onPageChange={(page) =>
                setFilters((prev) => ({ ...prev, page }))
              }
            />
          </div>
        </div>
      )}

      {/* Edit Ticket Modal */}
      <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Edit Ticket"
      >
        {editTarget && (
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <FormField
              label="Subject"
              name="subject"
              required
              value={editTarget.subject}
              onChange={(e) =>
                setEditTarget({ ...editTarget, subject: e.target.value })
              }
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label="Status"
                name="status"
                type="select"
                value={editTarget.status}
                onChange={(e) =>
                  setEditTarget({ ...editTarget, status: e.target.value })
                }
                options={Object.values(TICKET_STATUS).map((s) => ({
                  value: s,
                  label: formatLabel(s),
                }))}
              />
              <FormField
                label="Priority"
                name="priority"
                type="select"
                value={editTarget.priority}
                onChange={(e) =>
                  setEditTarget({ ...editTarget, priority: e.target.value })
                }
                options={Object.values(TICKET_PRIORITY).map((p) => ({
                  value: p,
                  label: formatLabel(p),
                }))}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditTarget(null)}
              >
                Cancel
              </Button>
              <Button type="submit">Save Changes</Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Assign Agent Modal */}
      <Modal
        open={Boolean(assignTarget)}
        onClose={() => setAssignTarget(null)}
        title={`Assign Agent — ${assignTarget?.ticketId || ''}`}
        size="sm"
      >
        {assignTarget && (
          <form onSubmit={handleConfirmAssign} className="space-y-4">
            <FormField
              label="Select Agent"
              name="assignedAgent"
              type="select"
              value={assignTarget.agentId}
              onChange={(e) =>
                setAssignTarget({ ...assignTarget, agentId: e.target.value })
              }
              options={[
                { value: '', label: 'Unassigned' },
                ...agents.map((ag) => ({ value: ag._id, label: ag.name })),
              ]}
            />
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setAssignTarget(null)}
              >
                Cancel
              </Button>
              <Button type="submit">Assign</Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Delete Confirmation Modal */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Ticket"
        message={`Are you sure you want to delete ${deleteTarget?.ticketId} ("${deleteTarget?.subject}")? This action will archive the ticket.`}
        confirmLabel="Delete Ticket"
      />
    </div>
  );
}
