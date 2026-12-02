import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ShieldAlert,
  RefreshCw,
  MessageSquarePlus,
  CheckCircle2,
  Eye,
} from 'lucide-react';
import * as ticketApi from '@/api/ticketApi';
import * as adminApi from '@/api/adminApi';
import { useSocket } from '@/providers/SocketProvider';
import { TICKET_PRIORITY, TICKET_STATUS } from '@/utils/constants';
import { formatLabel, formatRelativeTime } from '@/utils/formatters';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmDialog, Modal } from '@/components/common/Modal';
import StatusBadge from '@/components/common/StatusBadge';
import PriorityBadge from '@/components/common/PriorityBadge';
import Loader from '@/components/common/Loader';
import ErrorState from '@/components/common/ErrorState';

export default function EscalationManagementPage() {
  const socket = useSocket();
  const [tickets, setTickets] = useState([]);
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [noteTarget, setNoteTarget] = useState(null);
  const [noteBody, setNoteBody] = useState('');
  const [resolveTarget, setResolveTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const loadEscalations = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [tRes, aRes] = await Promise.all([
        ticketApi.getTickets({ status: TICKET_STATUS.ESCALATED, limit: 50 }),
        adminApi.getAgents({ status: 'active' }),
      ]);
      setTickets(tRes.data?.data?.tickets || []);
      setAgents(aRes.data?.data?.agents || []);
    } catch (err) {
      setError(err.message || 'Failed to load escalated tickets');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEscalations();
  }, [loadEscalations]);

  useEffect(() => {
    if (!socket) return;
    const refresh = () => loadEscalations();
    socket.on('ticket:updated', refresh);
    socket.on('ticket:assigned', refresh);
    return () => {
      socket.off('ticket:updated', refresh);
      socket.off('ticket:assigned', refresh);
    };
  }, [socket, loadEscalations]);

  const handleAssignChange = async (ticketId, agentId) => {
    if (!agentId) return;
    try {
      await ticketApi.assignTicket(ticketId, agentId);
      toast.success('Escalated ticket reassigned');
      loadEscalations();
    } catch (err) {
      toast.error(err.message || 'Failed to reassign ticket');
    }
  };

  const handlePriorityChange = async (ticketId, priority) => {
    try {
      await ticketApi.updateTicket(ticketId, { priority });
      toast.success(`Priority updated to ${formatLabel(priority)}`);
      loadEscalations();
    } catch (err) {
      toast.error(err.message || 'Failed to update priority');
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteTarget || !noteBody.trim()) return;
    setBusy(true);
    try {
      await ticketApi.addTicketComment(noteTarget._id, {
        body: noteBody.trim(),
        isInternal: true,
      });
      toast.success('Internal note added');
      setNoteTarget(null);
      setNoteBody('');
    } catch (err) {
      toast.error(err.message || 'Failed to add internal note');
    } finally {
      setBusy(false);
    }
  };

  const handleResolveEscalation = async () => {
    if (!resolveTarget) return;
    setBusy(true);
    try {
      await ticketApi.updateTicket(resolveTarget._id, {
        status: TICKET_STATUS.RESOLVED,
      });
      toast.success(`Escalation ${resolveTarget.ticketId} marked resolved`);
      setResolveTarget(null);
      loadEscalations();
    } catch (err) {
      toast.error(err.message || 'Failed to resolve escalation');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-72 items-center justify-center">
        <Loader />
      </div>
    );
  }

  if (error) {
    return (
      <ErrorState
        title="Escalation Queue Unavailable"
        message={error}
        onRetry={loadEscalations}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Escalation Management
          </h1>
          <p className="text-sm text-muted-foreground">
            Review escalated tickets, adjust priority or assignment, add internal notes, and resolve escalations.
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={loadEscalations}>
          <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
          Refresh Queue
        </Button>
      </div>

      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldAlert className="h-4 w-4 text-[#FB7185]" />
            Escalated Ticket Queue ({tickets.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {tickets.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No tickets are currently escalated.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-muted/50 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">Ticket ID</th>
                    <th className="px-4 py-3 font-medium">Customer</th>
                    <th className="px-4 py-3 font-medium">Priority</th>
                    <th className="px-4 py-3 font-medium">Assigned Agent</th>
                    <th className="px-4 py-3 font-medium">Escalation Reason</th>
                    <th className="px-4 py-3 font-medium">Time Escalated</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {tickets.map((t) => (
                    <tr key={t._id} className="hover:bg-primary/5">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-[#FB7185]">
                        <Link to={`/admin/tickets/${t._id}`} className="hover:underline">
                          {t.ticketId}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-foreground">
                        {t.customer?.name || 'Customer'}
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={t.priority}
                          onChange={(e) => handlePriorityChange(t._id, e.target.value)}
                          aria-label={`Priority for ${t.ticketId}`}
                          className="h-8 rounded border border-border bg-background px-2 text-xs text-foreground"
                        >
                          {Object.values(TICKET_PRIORITY).map((p) => (
                            <option key={p} value={p}>
                              {formatLabel(p)}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={t.assignedAgent?._id || ''}
                          onChange={(e) => handleAssignChange(t._id, e.target.value)}
                          aria-label={`Assigned agent for ${t.ticketId}`}
                          className="h-8 rounded border border-border bg-background px-2 text-xs text-foreground"
                        >
                          <option value="">Unassigned</option>
                          {agents.map((ag) => (
                            <option key={ag._id} value={ag._id}>
                              {ag.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="max-w-xs truncate px-4 py-3 text-xs text-muted-foreground">
                        {t.escalationReason || t.subject}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                        {formatRelativeTime(t.escalatedAt || t.updatedAt)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={t.status} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <div className="flex items-center gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            title="Review Escalation"
                            asChild
                          >
                            <Link to={`/admin/tickets/${t._id}`}>
                              <Eye className="h-4 w-4 text-muted-foreground" />
                            </Link>
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            title="Add Internal Note"
                            onClick={() => setNoteTarget(t)}
                          >
                            <MessageSquarePlus className="h-4 w-4 text-[#FBBF24]" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            title="Resolve Escalation"
                            onClick={() => setResolveTarget(t)}
                          >
                            <CheckCircle2 className="h-4 w-4 text-[#34D399]" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Internal Note Modal */}
      <Modal
        open={Boolean(noteTarget)}
        onClose={() => setNoteTarget(null)}
        title={`Add Internal Note — ${noteTarget?.ticketId || ''}`}
        description="Internal notes are only visible to Admins and Support Agents."
      >
        <form onSubmit={handleAddNote} className="space-y-4">
          <textarea
            rows={4}
            required
            value={noteBody}
            onChange={(e) => setNoteBody(e.target.value)}
            placeholder="Write internal escalation guidance or findings..."
            className="w-full rounded-lg border border-border bg-background p-3 text-sm text-foreground focus:border-primary focus:outline-none"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setNoteTarget(null)}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={busy}
              className="bg-[#8B5CF6] text-white hover:bg-[#7C3AED]"
            >
              {busy ? 'Saving...' : 'Save Internal Note'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Resolve Escalation Confirmation */}
      <ConfirmDialog
        open={Boolean(resolveTarget)}
        onClose={() => setResolveTarget(null)}
        onConfirm={handleResolveEscalation}
        title="Resolve Escalation"
        message={`Mark escalated ticket ${resolveTarget?.ticketId || ''} as Resolved?`}
        confirmLabel="Resolve Escalation"
        loading={busy}
      />
    </div>
  );
}
