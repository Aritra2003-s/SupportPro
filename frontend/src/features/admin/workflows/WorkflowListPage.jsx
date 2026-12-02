import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  GitBranch,
  Plus,
  Trash2,
  Power,
  ShieldCheck,
  Activity,
  Play,
} from 'lucide-react';
import * as adminApi from '@/api/adminApi';
import * as categoryApi from '@/api/categoryApi';
import { TICKET_PRIORITY, TICKET_STATUS } from '@/utils/constants';
import { formatLabel, formatRelativeTime } from '@/utils/formatters';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import Loader from '@/components/common/Loader';

const TIMEZONES = [
  'UTC',
  'America/New_York',
  'America/Los_Angeles',
  'Europe/London',
  'Asia/Kolkata',
  'Asia/Singapore',
];

export default function WorkflowListPage() {
  const [tab, setTab] = useState('rules'); // 'rules' | 'sla' | 'logs'
  const [workflows, setWorkflows] = useState([]);
  const [slaPolicies, setSlaPolicies] = useState([]);
  const [logs, setLogs] = useState([]);
  const [agents, setAgents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const [form, setForm] = useState({
    name: '',
    trigger: 'ticket_created',
    priority: 1,
    condPriority: '',
    condCategory: '',
    condKeyword: '',
    actAssignAgent: '',
    actSetPriority: '',
    actSetStatus: '',
    actAddTag: '',
  });

  const [slaForm, setSlaForm] = useState({
    name: 'Urgent Priority SLA',
    priority: 'URGENT',
    responseTime: 15,
    resolutionTime: 240,
    businessHoursOnly: false,
    timezone: 'UTC',
    startHour: 9,
    endHour: 17,
    autoEscalateOnBreach: true,
  });

  const loadData = async () => {
    try {
      const [wRes, aRes, cRes, sRes, lRes] = await Promise.all([
        adminApi.getWorkflows(),
        adminApi.getAgents(),
        categoryApi.getCategories(),
        adminApi.getSettings(),
        adminApi.getWorkflowLogs(),
      ]);
      setWorkflows(wRes.data.data.workflows || []);
      setAgents(aRes.data.data.agents || []);
      setCategories(cRes.data.data.categories || []);
      setSlaPolicies(sRes.data.data.slaPolicies || []);
      setLogs(lRes.data.data.logs || []);
    } catch (err) {
      toast.error(err.message || 'Failed to load workflow & SLA data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateRule = async (e) => {
    e.preventDefault();
    try {
      await adminApi.createWorkflow({
        name: form.name,
        trigger: form.trigger,
        priority: Number(form.priority) || 1,
        conditions: {
          priority: form.condPriority,
          category: form.condCategory || null,
          keyword: form.condKeyword,
        },
        actions: {
          assignAgent: form.actAssignAgent || null,
          setPriority: form.actSetPriority,
          setStatus: form.actSetStatus,
          addTag: form.actAddTag,
        },
      });
      toast.success('Workflow rule created');
      setShowForm(false);
      loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to create workflow');
    }
  };

  const handleSaveSla = async (e) => {
    e.preventDefault();
    try {
      await adminApi.upsertSlaPolicy({
        name: slaForm.name,
        priority: slaForm.priority,
        responseTime: Number(slaForm.responseTime),
        resolutionTime: Number(slaForm.resolutionTime),
        businessHoursOnly: slaForm.businessHoursOnly,
        autoEscalateOnBreach: slaForm.autoEscalateOnBreach,
        businessHours: {
          timezone: slaForm.timezone,
          startHour: Number(slaForm.startHour),
          endHour: Number(slaForm.endHour),
          workDays: [1, 2, 3, 4, 5],
        },
      });
      toast.success('SLA policy saved');
      loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to save SLA policy');
    }
  };

  const handleRunSlaCheck = async () => {
    try {
      const { data } = await adminApi.triggerSlaCheck();
      toast.success(data.message);
      loadData();
    } catch (err) {
      toast.error(err.message || 'SLA check failed');
    }
  };

  const handleToggle = async (id) => {
    try {
      await adminApi.toggleWorkflow(id);
      loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to toggle rule');
    }
  };

  const handleDelete = async (id) => {
    try {
      await adminApi.deleteWorkflow(id);
      toast.success('Workflow deleted');
      setWorkflows((prev) => prev.filter((w) => w._id !== id));
    } catch (err) {
      toast.error(err.message || 'Failed to delete workflow');
    }
  };

  if (loading) {
    return (
      <div className="flex h-72 items-center justify-center">
        <Loader />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Workflow & SLA Management
          </h1>
          <p className="text-sm text-slate-500">
            Configure ticket automation rules, priority-based SLA deadlines, business hours, and transition logs.
          </p>
        </div>

        {tab === 'rules' && (
          <Button onClick={() => setShowForm((prev) => !prev)}>
            <Plus className="mr-2 h-4 w-4" />
            {showForm ? 'Close Builder' : 'New Workflow Rule'}
          </Button>
        )}

        {tab === 'sla' && (
          <Button variant="outline" onClick={handleRunSlaCheck}>
            <Play className="mr-2 h-4 w-4 text-blue-600" />
            Run SLA Scan Now
          </Button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b pb-2">
        <Button
          variant={tab === 'rules' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => setTab('rules')}
        >
          <GitBranch className="mr-1.5 h-4 w-4" />
          Automation Rules ({workflows.length})
        </Button>
        <Button
          variant={tab === 'sla' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => setTab('sla')}
        >
          <ShieldCheck className="mr-1.5 h-4 w-4" />
          SLA Policies ({slaPolicies.length})
        </Button>
        <Button
          variant={tab === 'logs' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => setTab('logs')}
        >
          <Activity className="mr-1.5 h-4 w-4" />
          Workflow & SLA Logs
        </Button>
      </div>

      {/* TAB 1: Automation Rules */}
      {tab === 'rules' && (
        <div className="space-y-4">
          {showForm && (
            <Card className="border-primary/20 shadow-sm">
              <CardHeader>
                <CardTitle className="text-base">Create Workflow Rule</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreateRule} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="space-y-1.5">
                      <Label>Rule Name</Label>
                      <Input
                        required
                        placeholder="e.g. Escalate Billing Refunds"
                        value={form.name}
                        onChange={(e) =>
                          setForm({ ...form, name: e.target.value })
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Trigger</Label>
                      <select
                        value={form.trigger}
                        onChange={(e) =>
                          setForm({ ...form, trigger: e.target.value })
                        }
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                      >
                        <option value="ticket_created">Ticket Created</option>
                        <option value="ticket_updated">Ticket Updated</option>
                        <option value="status_changed">Status Changed</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Execution Order</Label>
                      <Input
                        type="number"
                        min={1}
                        value={form.priority}
                        onChange={(e) =>
                          setForm({ ...form, priority: e.target.value })
                        }
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 rounded-lg border border-border bg-muted/50 p-4 sm:grid-cols-3">
                    <div className="space-y-1.5">
                      <Label>Condition: Priority</Label>
                      <select
                        value={form.condPriority}
                        onChange={(e) =>
                          setForm({ ...form, condPriority: e.target.value })
                        }
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                      >
                        <option value="">Any Priority</option>
                        {Object.values(TICKET_PRIORITY).map((p) => (
                          <option key={p} value={p}>
                            {formatLabel(p)}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Condition: Category</Label>
                      <select
                        value={form.condCategory}
                        onChange={(e) =>
                          setForm({ ...form, condCategory: e.target.value })
                        }
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                      >
                        <option value="">Any Category</option>
                        {categories.map((c) => (
                          <option key={c._id} value={c._id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Condition: Keyword</Label>
                      <Input
                        placeholder="e.g. refund, crash"
                        value={form.condKeyword}
                        onChange={(e) =>
                          setForm({ ...form, condKeyword: e.target.value })
                        }
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 rounded-lg bg-blue-50/50 p-4 sm:grid-cols-4">
                    <div className="space-y-1.5">
                      <Label>Action: Assign Agent</Label>
                      <select
                        value={form.actAssignAgent}
                        onChange={(e) =>
                          setForm({ ...form, actAssignAgent: e.target.value })
                        }
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                      >
                        <option value="">No Assignment</option>
                        {agents.map((ag) => (
                          <option key={ag._id} value={ag._id}>
                            {ag.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Action: Set Priority</Label>
                      <select
                        value={form.actSetPriority}
                        onChange={(e) =>
                          setForm({ ...form, actSetPriority: e.target.value })
                        }
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                      >
                        <option value="">Unchanged</option>
                        {Object.values(TICKET_PRIORITY).map((p) => (
                          <option key={p} value={p}>
                            {formatLabel(p)}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Action: Set Status</Label>
                      <select
                        value={form.actSetStatus}
                        onChange={(e) =>
                          setForm({ ...form, actSetStatus: e.target.value })
                        }
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                      >
                        <option value="">Unchanged</option>
                        {Object.values(TICKET_STATUS).map((s) => (
                          <option key={s} value={s}>
                            {formatLabel(s)}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Action: Add Tag</Label>
                      <Input
                        placeholder="e.g. vip-billing"
                        value={form.actAddTag}
                        onChange={(e) =>
                          setForm({ ...form, actAddTag: e.target.value })
                        }
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setShowForm(false)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit">Save Rule</Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          {workflows.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                No workflow rules configured yet.
              </CardContent>
            </Card>
          ) : (
            workflows.map((wf) => (
              <Card key={wf._id} className="shadow-sm">
                <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4">
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <GitBranch className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold">{wf.name}</h3>
                        <Badge variant={wf.isActive ? 'default' : 'secondary'}>
                          {wf.isActive ? 'Active' : 'Paused'}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Trigger: {formatLabel(wf.trigger)} ·{' '}
                        {wf.conditions?.keyword
                          ? `Keyword "${wf.conditions.keyword}" · `
                          : ''}
                        {wf.actions?.assignAgent
                          ? `Assigns to ${wf.actions.assignAgent.name}`
                          : 'Custom action'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleToggle(wf._id)}
                    >
                      <Power className="mr-1.5 h-3.5 w-3.5" />
                      {wf.isActive ? 'Disable' : 'Enable'}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-destructive"
                      onClick={() => handleDelete(wf._id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}

      {/* TAB 2: SLA Policies & Business Hours */}
      {tab === 'sla' && (
        <div className="space-y-6">
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle className="text-base">
                Configure Priority SLA Policy & Business Hours
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveSla} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-4">
                  <div className="space-y-1.5">
                    <Label>Policy Name</Label>
                    <Input
                      required
                      value={slaForm.name}
                      onChange={(e) =>
                        setSlaForm({ ...slaForm, name: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Priority</Label>
                    <select
                      value={slaForm.priority}
                      onChange={(e) =>
                        setSlaForm({ ...slaForm, priority: e.target.value })
                      }
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                    >
                      {Object.values(TICKET_PRIORITY).map((p) => (
                        <option key={p} value={p}>
                          {formatLabel(p)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>First Response (minutes)</Label>
                    <Input
                      type="number"
                      min={1}
                      value={slaForm.responseTime}
                      onChange={(e) =>
                        setSlaForm({ ...slaForm, responseTime: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Resolution Target (minutes)</Label>
                    <Input
                      type="number"
                      min={1}
                      value={slaForm.resolutionTime}
                      onChange={(e) =>
                        setSlaForm({
                          ...slaForm,
                          resolutionTime: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>

                <div className="grid gap-4 rounded-lg border border-border bg-muted/50 p-4 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label>Timezone</Label>
                    <select
                      value={slaForm.timezone}
                      onChange={(e) =>
                        setSlaForm({ ...slaForm, timezone: e.target.value })
                      }
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                    >
                      {TIMEZONES.map((tz) => (
                        <option key={tz} value={tz}>
                          {tz}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Business Start Hour (0-23)</Label>
                    <Input
                      type="number"
                      min={0}
                      max={23}
                      value={slaForm.startHour}
                      onChange={(e) =>
                        setSlaForm({ ...slaForm, startHour: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Business End Hour (1-24)</Label>
                    <Input
                      type="number"
                      min={1}
                      max={24}
                      value={slaForm.endHour}
                      onChange={(e) =>
                        setSlaForm({ ...slaForm, endHour: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-6 text-sm">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={slaForm.businessHoursOnly}
                      onChange={(e) =>
                        setSlaForm({
                          ...slaForm,
                          businessHoursOnly: e.target.checked,
                        })
                      }
                    />
                    Count business hours only (Mon–Fri)
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={slaForm.autoEscalateOnBreach}
                      onChange={(e) =>
                        setSlaForm({
                          ...slaForm,
                          autoEscalateOnBreach: e.target.checked,
                        })
                      }
                    />
                    Auto-escalate ticket on SLA breach
                  </label>
                </div>

                <Button type="submit">Save SLA Policy</Button>
              </form>
            </CardContent>
          </Card>

          <div className="grid gap-4 sm:grid-cols-2">
            {slaPolicies.map((pol) => (
              <Card key={pol._id} className="shadow-sm">
                <CardContent className="space-y-2 p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-foreground">{pol.name}</h3>
                    <Badge>{formatLabel(pol.priority)}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    First Response: <strong>{pol.responseTime} min</strong> ·
                    Resolution: <strong>{pol.resolutionTime} min</strong>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {pol.businessHoursOnly
                      ? `Business Hours (${pol.businessHours?.timezone || 'UTC'} ${pol.businessHours?.startHour ?? 9}:00–${pol.businessHours?.endHour ?? 17}:00)`
                      : '24/7 Calendar Clock'}{' '}
                    · Auto-escalate: {pol.autoEscalateOnBreach ? 'Yes' : 'No'}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: Workflow & SLA Logs */}
      {tab === 'logs' && (
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="text-base">
              Recent Workflow Transitions & SLA Events
            </CardTitle>
          </CardHeader>
          <CardContent>
            {logs.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No workflow or SLA events logged yet.
              </p>
            ) : (
              <ul className="divide-y divide-border text-sm">
                {logs.map((log) => (
                  <li
                    key={log._id}
                    className="flex flex-wrap items-center justify-between gap-2 py-3"
                  >
                    <div>
                      <span className="mr-2 font-mono text-xs font-semibold text-[#22D3EE]">
                        {log.ticket?.ticketId || 'Ticket'}
                      </span>
                      <span className="font-medium text-foreground">
                        {log.description}
                      </span>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {formatRelativeTime(log.createdAt)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
