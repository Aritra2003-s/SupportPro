import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  FileText,
  Download,
  RefreshCw,
  Table as TableIcon,
} from 'lucide-react';
import { getReport, exportReport } from '@/api/analyticsApi';
import * as ticketApi from '@/api/ticketApi';
import * as adminApi from '@/api/adminApi';
import { TICKET_PRIORITY, TICKET_STATUS } from '@/utils/constants';
import { formatDate, formatLabel } from '@/utils/formatters';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import Loader from '@/components/common/Loader';

const REPORT_TYPES = [
  { id: 'tickets', label: 'Ticket Reports' },
  { id: 'agents', label: 'Agent Performance' },
  { id: 'daily', label: 'SLA & Daily Summary' },
  { id: 'customers', label: 'Customer Satisfaction & Accounts' },
  { id: 'weekly', label: 'Resolution & Weekly Trends' },
];

export default function ReportsPage() {
  const [reportType, setReportType] = useState('tickets');
  const [reportData, setReportData] = useState(null);
  const [filteredTickets, setFilteredTickets] = useState([]);
  const [agents, setAgents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState('');

  const [filters, setFilters] = useState({
    createdFrom: '',
    createdTo: '',
    status: 'all',
    priority: 'all',
    assignedAgent: 'all',
    category: 'all',
  });

  useEffect(() => {
    Promise.all([
      adminApi.getAgents().catch(() => ({ data: { data: { agents: [] } } })),
      ticketApi.getTickets({ limit: 1 }).catch(() => ({})),
    ]).then(([aRes]) => {
      setAgents(aRes.data?.data?.agents || []);
    });
    import('@/api/categoryApi')
      .then((m) => m.getCategories())
      .then((res) => setCategories(res.data?.data?.categories || []))
      .catch(() => {});
  }, []);

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      const [repRes, tRes] = await Promise.all([
        getReport(reportType, 200),
        reportType === 'tickets'
          ? ticketApi.getTickets({
              limit: 200,
              status: filters.status,
              priority: filters.priority,
              assignedAgent: filters.assignedAgent,
              category: filters.category,
              createdFrom: filters.createdFrom || undefined,
              createdTo: filters.createdTo || undefined,
            })
          : Promise.resolve(null),
      ]);
      setReportData(repRes.data?.data?.report || null);
      if (tRes) {
        setFilteredTickets(tRes.data?.data?.tickets || []);
      }
    } catch (err) {
      toast.error(err.message || 'Failed to generate report');
    } finally {
      setLoading(false);
    }
  }, [reportType, filters]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const handleFilteredCsvExport = () => {
    if (reportType === 'tickets' && filteredTickets.length > 0) {
      const headers = ['Ticket ID', 'Subject', 'Customer', 'Agent', 'Priority', 'Status', 'Created', 'Updated'];
      const rows = filteredTickets.map((t) => [
        t.ticketId,
        `"${String(t.subject || '').replace(/"/g, '""')}"`,
        `"${String(t.customer?.name || '').replace(/"/g, '""')}"`,
        `"${String(t.assignedAgent?.name || 'Unassigned').replace(/"/g, '""')}"`,
        t.priority,
        t.status,
        formatDate(t.createdAt),
        formatDate(t.updatedAt),
      ]);
      const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute(
        'download',
        `supportpro-filtered-tickets-${new Date().toISOString().slice(0, 10)}.csv`
      );
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Exported filtered ticket records as CSV');
      return true;
    }
    return false;
  };

  const handleExport = async (format) => {
    if (format === 'csv' && handleFilteredCsvExport()) return;
    setExporting(format);
    try {
      const response = await exportReport(reportType, format);
      const blob = new Blob([response.data], {
        type: format === 'pdf' ? 'application/pdf' : 'text/csv;charset=utf-8;',
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute(
        'download',
        `supportpro-${reportType}-report-${new Date().toISOString().slice(0, 10)}.${format}`
      );
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success(`Exported ${reportType} report as ${format.toUpperCase()}`);
    } catch (err) {
      toast.error(err.message || 'Failed to export report');
    } finally {
      setExporting('');
    }
  };

  const rowsToDisplay =
    reportType === 'tickets'
      ? filteredTickets.map((t) => ({
          ticketId: t.ticketId,
          subject: t.subject,
          customer: t.customer?.name || '—',
          agent: t.assignedAgent?.name || 'Unassigned',
          priority: t.priority,
          status: t.status,
          created: formatDate(t.createdAt),
        }))
      : reportData?.rows || [];

  const selectClass =
    'h-9 rounded-lg border border-border bg-background px-3 text-xs text-foreground focus:border-primary focus:outline-none';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Reports &amp; Exports
          </h1>
          <p className="text-sm text-muted-foreground">
            Generate ticket, agent performance, SLA, and satisfaction reports with CSV and PDF export.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={loadReport} disabled={loading}>
            <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleExport('csv')}
            disabled={Boolean(exporting)}
          >
            <TableIcon className="mr-1.5 h-3.5 w-3.5 text-[#22D3EE]" />
            {exporting === 'csv' ? 'Exporting...' : 'Export CSV'}
          </Button>
          <Button
            size="sm"
            onClick={() => handleExport('pdf')}
            disabled={Boolean(exporting)}
            className="bg-[#8B5CF6] text-white hover:bg-[#7C3AED]"
          >
            <Download className="mr-1.5 h-3.5 w-3.5" />
            {exporting === 'pdf' ? 'Exporting...' : 'Export PDF'}
          </Button>
        </div>
      </div>

      {/* Report Type Selector */}
      <div className="flex flex-wrap gap-2">
        {REPORT_TYPES.map((rt) => (
          <button
            key={rt.id}
            type="button"
            onClick={() => setReportType(rt.id)}
            className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
              reportType === rt.id
                ? 'border-[#8B5CF6] bg-[#8B5CF6]/15 text-[#8B5CF6]'
                : 'border-border bg-card text-muted-foreground hover:text-foreground'
            }`}
          >
            {rt.label}
          </button>
        ))}
      </div>

      {/* Report Filters */}
      {reportType === 'tickets' && (
        <Card className="border-border bg-card">
          <CardContent className="flex flex-wrap items-center gap-3 p-4">
            <input
              type="date"
              aria-label="Created From"
              value={filters.createdFrom}
              onChange={(e) => setFilters((p) => ({ ...p, createdFrom: e.target.value }))}
              className={selectClass}
            />
            <input
              type="date"
              aria-label="Created To"
              value={filters.createdTo}
              onChange={(e) => setFilters((p) => ({ ...p, createdTo: e.target.value }))}
              className={selectClass}
            />
            <select
              value={filters.status}
              onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))}
              className={selectClass}
            >
              <option value="all">All Statuses</option>
              {Object.values(TICKET_STATUS).map((s) => (
                <option key={s} value={s}>
                  {formatLabel(s)}
                </option>
              ))}
            </select>
            <select
              value={filters.priority}
              onChange={(e) => setFilters((p) => ({ ...p, priority: e.target.value }))}
              className={selectClass}
            >
              <option value="all">All Priorities</option>
              {Object.values(TICKET_PRIORITY).map((p) => (
                <option key={p} value={p}>
                  {formatLabel(p)}
                </option>
              ))}
            </select>
            <select
              value={filters.assignedAgent}
              onChange={(e) => setFilters((p) => ({ ...p, assignedAgent: e.target.value }))}
              className={selectClass}
            >
              <option value="all">All Agents</option>
              {agents.map((ag) => (
                <option key={ag._id} value={ag._id}>
                  {ag.name}
                </option>
              ))}
            </select>
            <select
              value={filters.category}
              onChange={(e) => setFilters((p) => ({ ...p, category: e.target.value }))}
              className={selectClass}
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat._id} value={cat._id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </CardContent>
        </Card>
      )}

      {/* Report Data Table */}
      <Card className="border-border bg-card">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <FileText className="h-4 w-4 text-[#22D3EE]" />
            {REPORT_TYPES.find((r) => r.id === reportType)?.label} ({rowsToDisplay.length} rows)
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex h-48 items-center justify-center">
              <Loader />
            </div>
          ) : rowsToDisplay.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No records match the selected filters.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border bg-muted/50 uppercase text-muted-foreground">
                  <tr>
                    {Object.keys(rowsToDisplay[0]).map((col) => (
                      <th key={col} className="px-3 py-2.5 font-semibold">
                        {formatLabel(col)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {rowsToDisplay.slice(0, 50).map((row, idx) => (
                    <tr key={idx} className="hover:bg-primary/5">
                      {Object.keys(rowsToDisplay[0]).map((col) => (
                        <td key={col} className="px-3 py-2.5 text-foreground">
                          {String(row[col] ?? '—')}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
