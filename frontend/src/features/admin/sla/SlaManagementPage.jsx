import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Clock,
  ShieldCheck,
  AlertTriangle,
  RefreshCw,
  Save,
  CheckCircle2,
} from 'lucide-react';
import * as adminApi from '@/api/adminApi';
import { getAdminDashboard, getAdvancedAnalytics } from '@/api/analyticsApi';
import { formatDateTime } from '@/utils/formatters';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import StatsCard from '@/components/common/StatsCard';
import Loader from '@/components/common/Loader';

const PRIORITIES = ['URGENT', 'HIGH', 'MEDIUM', 'LOW'];
const DEFAULT_MINUTES = {
  URGENT: { firstResponseMinutes: 15, resolutionMinutes: 240, escalateAfterPercent: 80 },
  HIGH: { firstResponseMinutes: 60, resolutionMinutes: 480, escalateAfterPercent: 80 },
  MEDIUM: { firstResponseMinutes: 240, resolutionMinutes: 1440, escalateAfterPercent: 80 },
  LOW: { firstResponseMinutes: 1440, resolutionMinutes: 4320, escalateAfterPercent: 80 },
};

export default function SlaManagementPage() {
  const [policies, setPolicies] = useState({});
  const [slaStats, setSlaStats] = useState({});
  const [approachingCount, setApproachingCount] = useState(0);
  const [overdueTickets, setOverdueTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [savingPriority, setSavingPriority] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [settingsRes, advRes, dashRes] = await Promise.all([
        adminApi.getSettings(),
        getAdvancedAnalytics('30d'),
        getAdminDashboard('30d').catch(() => ({ data: { data: {} } })),
      ]);

      const rawPolicies = settingsRes.data?.data?.slaPolicies || [];
      const map = {};
      for (const p of PRIORITIES) {
        const existing = rawPolicies.find((item) => item.priority === p);
        map[p] = existing || {
          priority: p,
          ...DEFAULT_MINUTES[p],
          businessHoursOnly: false,
          isActive: true,
        };
      }
      setPolicies(map);
      setSlaStats(advRes.data?.data?.slaPerformance || {});
      setOverdueTickets(advRes.data?.data?.overdueAnalytics?.tickets || []);
      const warnings = dashRes.data?.data?.slaWarnings || [];
      setApproachingCount(warnings.filter((w) => !w.isSlaBreached).length);
    } catch (err) {
      toast.error(err.message || 'Failed to load SLA policies');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const updateField = (priority, field, value) => {
    setPolicies((prev) => ({
      ...prev,
      [priority]: {
        ...prev[priority],
        [field]: value,
      },
    }));
  };

  const handleSavePolicy = async (priority) => {
    setSavingPriority(priority);
    try {
      const policy = policies[priority];
      await adminApi.upsertSlaPolicy({
        priority,
        firstResponseMinutes: Number(policy.firstResponseMinutes),
        resolutionMinutes: Number(policy.resolutionMinutes),
        escalateAfterPercent: Number(policy.escalateAfterPercent || 80),
        businessHoursOnly: Boolean(policy.businessHoursOnly),
        isActive: policy.isActive !== false,
      });
      toast.success(`${priority} SLA policy saved`);
    } catch (err) {
      toast.error(err.message || 'Failed to save SLA policy');
    } finally {
      setSavingPriority('');
    }
  };

  const handleTriggerScan = async () => {
    setScanning(true);
    try {
      const { data } = await adminApi.triggerSlaCheck();
      toast.success(data.message || 'SLA scan completed');
      loadData();
    } catch (err) {
      toast.error(err.message || 'SLA scan failed');
    } finally {
      setScanning(false);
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
          <h1 className="text-2xl font-bold tracking-tight">SLA Management</h1>
          <p className="text-sm text-muted-foreground">
            Configure priority-based response & resolution targets, escalation thresholds, and monitor SLA breaches.
          </p>
        </div>

        <Button
          onClick={handleTriggerScan}
          disabled={scanning}
          className="bg-[#8B5CF6] text-white hover:bg-[#7C3AED]"
        >
          <RefreshCw className={`mr-2 h-4 w-4 ${scanning ? 'animate-spin' : ''}`} />
          {scanning ? 'Scanning...' : 'Run SLA Breach Scan'}
        </Button>
      </div>

      {/* SLA Overview */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          title="Within SLA"
          value={`${slaStats.complianceRate ?? 100}%`}
          subtitle="Overall compliance (30d)"
          icon={ShieldCheck}
          iconClassName="bg-[#34D399]/15 text-[#34D399] border border-[#34D399]/25"
        />
        <StatsCard
          title="Approaching Deadline"
          value={approachingCount}
          subtitle="Due within next 24h"
          icon={Clock}
          iconClassName="bg-[#FBBF24]/15 text-[#FBBF24] border border-[#FBBF24]/25"
        />
        <StatsCard
          title="Breached"
          value={slaStats.breachedCount || 0}
          subtitle={`${slaStats.firstResponseBreached || 0} first-response breached`}
          icon={AlertTriangle}
          iconClassName="bg-[#FB7185]/15 text-[#FB7185] border border-[#FB7185]/25"
        />
        <StatsCard
          title="Resolved Within SLA"
          value={slaStats.metCount || 0}
          subtitle={`${slaStats.firstResponseMet || 0} first-response met`}
          icon={CheckCircle2}
          iconClassName="bg-[#22D3EE]/15 text-[#22D3EE] border border-[#22D3EE]/25"
        />
      </div>

      {/* Priority SLA Policy Configuration */}
      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle className="text-base">Priority-Based SLA Policies</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="py-2.5 pr-4 font-medium">Priority</th>
                  <th className="py-2.5 pr-4 font-medium">First Response (min)</th>
                  <th className="py-2.5 pr-4 font-medium">Resolution (min)</th>
                  <th className="py-2.5 pr-4 font-medium">Escalate At (%)</th>
                  <th className="py-2.5 pr-4 font-medium">Business Hours</th>
                  <th className="py-2.5 pr-4 font-medium">Active</th>
                  <th className="py-2.5 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {PRIORITIES.map((p) => {
                  const row = policies[p] || {};
                  return (
                    <tr key={p}>
                      <td className="py-3 pr-4">
                        <Badge variant={p === 'URGENT' ? 'destructive' : 'secondary'}>
                          {p}
                        </Badge>
                      </td>
                      <td className="py-3 pr-4">
                        <Input
                          type="number"
                          min={1}
                          className="h-9 w-28"
                          value={row.firstResponseMinutes ?? ''}
                          onChange={(e) =>
                            updateField(p, 'firstResponseMinutes', e.target.value)
                          }
                        />
                      </td>
                      <td className="py-3 pr-4">
                        <Input
                          type="number"
                          min={1}
                          className="h-9 w-28"
                          value={row.resolutionMinutes ?? ''}
                          onChange={(e) =>
                            updateField(p, 'resolutionMinutes', e.target.value)
                          }
                        />
                      </td>
                      <td className="py-3 pr-4">
                        <Input
                          type="number"
                          min={10}
                          max={100}
                          className="h-9 w-24"
                          value={row.escalateAfterPercent ?? 80}
                          onChange={(e) =>
                            updateField(p, 'escalateAfterPercent', e.target.value)
                          }
                        />
                      </td>
                      <td className="py-3 pr-4">
                        <input
                          type="checkbox"
                          checked={Boolean(row.businessHoursOnly)}
                          onChange={(e) =>
                            updateField(p, 'businessHoursOnly', e.target.checked)
                          }
                        />
                      </td>
                      <td className="py-3 pr-4">
                        <input
                          type="checkbox"
                          checked={row.isActive !== false}
                          onChange={(e) =>
                            updateField(p, 'isActive', e.target.checked)
                          }
                        />
                      </td>
                      <td className="py-3 text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={savingPriority === p}
                          onClick={() => handleSavePolicy(p)}
                        >
                          <Save className="mr-1.5 h-3.5 w-3.5" />
                          {savingPriority === p ? 'Saving...' : 'Save'}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Active Overdue / SLA Breach Alerts */}
      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle className="text-base">
            SLA Breach & Overdue Ticket Alerts ({overdueTickets.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {overdueTickets.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No active SLA breaches or overdue tickets.
            </p>
          ) : (
            <div className="space-y-2 text-sm">
              {overdueTickets.map((t) => (
                <div
                  key={t._id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"
                >
                  <div>
                    <Link
                      to={`/admin/tickets/${t._id}`}
                      className="font-mono text-xs font-semibold text-primary hover:underline"
                    >
                      {t.ticketId}
                    </Link>{' '}
                    <span className="font-medium">{t.subject}</span>
                    <p className="text-xs text-muted-foreground">
                      Due: {formatDateTime(t.dueDate)} · Assigned:{' '}
                      {t.assignedAgent?.name || 'Unassigned'}
                    </p>
                  </div>
                  <Badge variant="destructive">{t.priority}</Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
