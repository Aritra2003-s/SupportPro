import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  UserPlus,
  Power,
  Search,
  Eye,
  Pencil,
  Users,
  CheckCircle2,
  Clock,
  WifiOff,
} from 'lucide-react';
import * as adminApi from '@/api/adminApi';
import useDebounce from '@/hooks/useDebounce';
import { useOnlineAgents } from '@/providers/SocketProvider';
import { formatLabel } from '@/utils/formatters';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import StatsCard from '@/components/common/StatsCard';
import { TableSkeleton } from '@/components/common/Skeleton';
import { Modal } from '@/components/common/Modal';
import FormField from '@/components/common/FormField';
import ErrorState from '@/components/common/ErrorState';

const AVAILABILITY_BADGE = {
  available:
    'bg-emerald-500/10 text-emerald-700 border-emerald-500/25 dark:bg-[#34D399]/15 dark:text-[#34D399] dark:border-[#34D399]/30',
  busy: 'bg-amber-500/10 text-amber-700 border-amber-500/25 dark:bg-[#FBBF24]/15 dark:text-[#FBBF24] dark:border-[#FBBF24]/30',
  offline:
    'bg-slate-500/10 text-slate-700 border-slate-500/20 dark:bg-[#19253B] dark:text-[#A1AEC3] dark:border-[#26344D]',
};

export default function AgentListPage() {
  const navigate = useNavigate();
  const onlineAgentIds = useOnlineAgents();
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState('');
  const [availability, setAvailability] = useState('all');
  const [status, setStatus] = useState('all');
  const debouncedSearch = useDebounce(search, 300);

  const [addOpen, setAddOpen] = useState(false);
  const [addForm, setAddForm] = useState({
    name: '',
    email: '',
    password: '',
    department: 'Technical Support',
    maxTicketCapacity: 15,
    skillsInput: '',
  });

  const [editTarget, setEditTarget] = useState(null);

  const loadAgents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await adminApi.getAgents({
        search: debouncedSearch,
        availability,
        status,
      });
      setAgents(data.data.agents || []);
    } catch (err) {
      setError(err.message || 'Failed to load agents');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, availability, status]);

  useEffect(() => {
    loadAgents();
  }, [loadAgents]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const skills = addForm.skillsInput
        ? addForm.skillsInput
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : [];
      await adminApi.createAgent({
        name: addForm.name,
        email: addForm.email,
        password: addForm.password,
        department: addForm.department,
        maxTicketCapacity: Number(addForm.maxTicketCapacity) || 15,
        skills,
      });
      toast.success('Agent account created');
      setAddOpen(false);
      setAddForm({
        name: '',
        email: '',
        password: '',
        department: 'Technical Support',
        maxTicketCapacity: 15,
        skillsInput: '',
      });
      loadAgents();
    } catch (err) {
      toast.error(err.message || 'Failed to create agent');
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    try {
      const skills = editTarget.skillsInput
        ? editTarget.skillsInput
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : [];
      await adminApi.updateAgent(editTarget._id, {
        name: editTarget.name,
        department: editTarget.department,
        agentAvailability: editTarget.agentAvailability,
        maxTicketCapacity: Number(editTarget.maxTicketCapacity) || 15,
        skills,
      });
      toast.success('Agent updated');
      setEditTarget(null);
      loadAgents();
    } catch (err) {
      toast.error(err.message || 'Failed to update agent');
    }
  };

  const handleToggleStatus = async (id) => {
    try {
      await adminApi.toggleUserStatus(id);
      toast.success('Agent status updated');
      loadAgents();
    } catch (err) {
      toast.error(err.message || 'Failed to update status');
    }
  };

  if (error) {
    return (
      <ErrorState
        title="Unable to load agents"
        message={error}
        onRetry={loadAgents}
      />
    );
  }

  const availableCount = agents.filter(
    (a) => (a.agentAvailability || 'available') === 'available'
  ).length;
  const busyCount = agents.filter((a) => a.agentAvailability === 'busy').length;
  const offlineCount = agents.filter(
    (a) => a.agentAvailability === 'offline'
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Agent Management
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage support staff, availability, ticket capacity, and workload.
          </p>
        </div>
        <Button
          onClick={() => setAddOpen(true)}
          className="bg-[#8B5CF6] text-white hover:bg-[#7C3AED]"
        >
          <UserPlus className="mr-2 h-4 w-4" />
          Add Agent
        </Button>
      </div>

      {/* Agent Overview KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          title="Total Agents"
          value={agents.length}
          subtitle="Support team members"
          icon={Users}
          iconClassName="bg-[#8B5CF6]/15 text-[#8B5CF6] border border-[#8B5CF6]/25"
        />
        <StatsCard
          title="Available Agents"
          value={availableCount}
          subtitle="Ready for assignment"
          icon={CheckCircle2}
          iconClassName="bg-[#34D399]/15 text-[#34D399] border border-[#34D399]/25"
        />
        <StatsCard
          title="Busy Agents"
          value={busyCount}
          subtitle="Handling active queues"
          icon={Clock}
          iconClassName="bg-[#FBBF24]/15 text-[#FBBF24] border border-[#FBBF24]/25"
        />
        <StatsCard
          title="Offline Agents"
          value={offlineCount}
          subtitle="Currently unavailable"
          icon={WifiOff}
          iconClassName="bg-muted text-muted-foreground border border-border"
        />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-4 shadow-sm">
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search agents by name, email, or department..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="border-border bg-background pl-9 text-foreground"
          />
        </div>
        <select
          value={availability}
          onChange={(e) => setAvailability(e.target.value)}
          className="h-10 rounded-lg border border-border bg-background px-3 text-sm text-foreground"
        >
          <option value="all">All Availability</option>
          <option value="available">Available</option>
          <option value="busy">Busy</option>
          <option value="offline">Offline</option>
        </select>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="h-10 rounded-lg border border-border bg-background px-3 text-sm text-foreground"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active Only</option>
          <option value="inactive">Inactive Only</option>
        </select>
      </div>

      {loading ? (
        <TableSkeleton rows={5} cols={8} />
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-muted/60 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Agent</th>
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Assigned Tickets</th>
                  <th className="px-4 py-3 font-medium">Resolved Tickets</th>
                  <th className="px-4 py-3 font-medium">Pending Tickets</th>
                  <th className="px-4 py-3 font-medium">Availability</th>
                  <th className="px-4 py-3 font-medium">Performance</th>
                  <th className="px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {agents.map((ag) => {
                  const cap = ag.maxTicketCapacity || 15;
                  const open = ag.openCount || 0;
                  const resolved = ag.resolvedCount || 0;
                  const assignedTotal = open + resolved;
                  const resolutionRate =
                    assignedTotal > 0
                      ? `${Math.round((resolved / assignedTotal) * 100)}%`
                      : '—';

                  return (
                    <tr key={ag._id} className="transition-colors hover:bg-primary/5">
                      <td
                        onClick={() => navigate(`/admin/agents/${ag._id}`)}
                        className="cursor-pointer px-4 py-3"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            title={
                              onlineAgentIds.includes(ag._id)
                                ? 'Online'
                                : 'Offline'
                            }
                            className={`h-2 w-2 shrink-0 rounded-full ${
                              onlineAgentIds.includes(ag._id)
                                ? 'bg-[#34D399]'
                                : 'bg-[#718096]'
                            }`}
                          />
                          <div>
                            <p className="font-medium text-foreground hover:text-primary">
                              {ag.name}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              {ag.department || 'Support'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{ag.email}</td>
                      <td className="px-4 py-3 font-semibold text-foreground">
                        {assignedTotal}
                        <span className="ml-1 text-xs font-normal text-muted-foreground">
                          / {cap} cap
                        </span>
                      </td>
                      <td className="px-4 py-3 font-medium text-[#34D399]">
                        {resolved}
                      </td>
                      <td className="px-4 py-3 font-medium text-[#FBBF24]">
                        {open}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                            AVAILABILITY_BADGE[ag.agentAvailability] ||
                            AVAILABILITY_BADGE.available
                          }`}
                        >
                          {formatLabel(ag.agentAvailability || 'available')}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold text-[#22D3EE]">
                        {resolutionRate}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            title="View Agent Profile"
                            onClick={() => navigate(`/admin/agents/${ag._id}`)}
                          >
                            <Eye className="h-4 w-4 text-muted-foreground" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Edit Agent"
                            onClick={() =>
                              setEditTarget({
                                _id: ag._id,
                                name: ag.name,
                                department: ag.department || '',
                                agentAvailability:
                                  ag.agentAvailability || 'available',
                                maxTicketCapacity: ag.maxTicketCapacity || 15,
                                skillsInput: (ag.skills || []).join(', '),
                              })
                            }
                          >
                            <Pencil className="h-4 w-4 text-blue-600" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            title={ag.isActive ? 'Deactivate' : 'Activate'}
                            onClick={() => handleToggleStatus(ag._id)}
                          >
                            <Power
                              className={`h-4 w-4 ${
                                ag.isActive
                                  ? 'text-amber-600'
                                  : 'text-emerald-600'
                              }`}
                            />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Agent Modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Support Agent"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <FormField
            label="Full Name"
            name="name"
            required
            value={addForm.name}
            onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
          />
          <FormField
            label="Email Address"
            name="email"
            type="email"
            required
            value={addForm.email}
            onChange={(e) => setAddForm({ ...addForm, email: e.target.value })}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Department"
              name="department"
              value={addForm.department}
              onChange={(e) =>
                setAddForm({ ...addForm, department: e.target.value })
              }
            />
            <FormField
              label="Max Ticket Capacity"
              name="maxTicketCapacity"
              type="number"
              min={1}
              value={addForm.maxTicketCapacity}
              onChange={(e) =>
                setAddForm({ ...addForm, maxTicketCapacity: e.target.value })
              }
            />
          </div>
          <FormField
            label="Skills (comma-separated)"
            name="skillsInput"
            placeholder="billing, sso, api"
            value={addForm.skillsInput}
            onChange={(e) =>
              setAddForm({ ...addForm, skillsInput: e.target.value })
            }
          />
          <FormField
            label="Temporary Password"
            name="password"
            type="password"
            required
            minLength={8}
            value={addForm.password}
            onChange={(e) =>
              setAddForm({ ...addForm, password: e.target.value })
            }
          />
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setAddOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit">Create Agent</Button>
          </div>
        </form>
      </Modal>

      {/* Edit Agent Modal */}
      <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Edit Agent"
      >
        {editTarget && (
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <FormField
              label="Full Name"
              name="name"
              required
              value={editTarget.name}
              onChange={(e) =>
                setEditTarget({ ...editTarget, name: e.target.value })
              }
            />
            <div className="grid gap-4 sm:grid-cols-3">
              <FormField
                label="Department"
                name="department"
                value={editTarget.department}
                onChange={(e) =>
                  setEditTarget({ ...editTarget, department: e.target.value })
                }
              />
              <FormField
                label="Availability"
                name="agentAvailability"
                type="select"
                value={editTarget.agentAvailability}
                onChange={(e) =>
                  setEditTarget({
                    ...editTarget,
                    agentAvailability: e.target.value,
                  })
                }
                options={[
                  { value: 'available', label: 'Available' },
                  { value: 'busy', label: 'Busy' },
                  { value: 'offline', label: 'Offline' },
                ]}
              />
              <FormField
                label="Max Capacity"
                name="maxTicketCapacity"
                type="number"
                min={1}
                value={editTarget.maxTicketCapacity}
                onChange={(e) =>
                  setEditTarget({
                    ...editTarget,
                    maxTicketCapacity: e.target.value,
                  })
                }
              />
            </div>
            <FormField
              label="Skills (comma-separated)"
              name="skillsInput"
              value={editTarget.skillsInput}
              onChange={(e) =>
                setEditTarget({ ...editTarget, skillsInput: e.target.value })
              }
            />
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
    </div>
  );
}
