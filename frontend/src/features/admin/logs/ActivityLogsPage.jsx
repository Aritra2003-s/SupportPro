import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Activity, Search } from 'lucide-react';
import * as adminApi from '@/api/adminApi';
import { formatDateTime } from '@/utils/formatters';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import Pagination from '@/components/common/Pagination';
import Loader from '@/components/common/Loader';

export default function ActivityLogsPage() {
  const [logs, setLogs] = useState([]);
  const [actions, setActions] = useState([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 1 });
  const [search, setSearch] = useState('');
  const [selectedAction, setSelectedAction] = useState('all');
  const [loading, setLoading] = useState(true);

  const loadLogs = async (targetPage = page) => {
    setLoading(true);
    try {
      const { data } = await adminApi.getActivityLogs({
        page: targetPage,
        limit: 20,
        search,
        action: selectedAction,
      });
      setLogs(data?.data?.logs || []);
      setActions(data?.data?.actions || []);
      setPagination(data?.data?.pagination || { total: 0, pages: 1 });
    } catch (err) {
      toast.error(err.message || 'Failed to load activity logs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs(page);
  }, [page, selectedAction]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    loadLogs(1);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Activity Logs</h1>
        <p className="text-sm text-muted-foreground">
          Audit trail of ticket updates, assignments, escalations, and administrative events.
        </p>
      </div>

      <form onSubmit={handleSearch} className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search description or action..."
            className="pl-9"
          />
        </div>
        <select
          value={selectedAction}
          onChange={(e) => {
            setSelectedAction(e.target.value);
            setPage(1);
          }}
          className="h-10 rounded-md border border-input bg-card px-3 text-sm"
        >
          <option value="all">All Actions</option>
          {actions.map((act) => (
            <option key={act} value={act}>
              {act}
            </option>
          ))}
        </select>
        <Button type="submit" variant="outline">
          Filter
        </Button>
      </form>

      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center justify-between text-base">
            <span>System & Ticket Audit Trail</span>
            <span className="text-xs font-normal text-muted-foreground">
              {pagination.total} total events
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex h-48 items-center justify-center">
              <Loader />
            </div>
          ) : logs.length === 0 ? (
            <div className="flex h-40 flex-col items-center justify-center text-sm text-muted-foreground">
              <Activity className="mb-2 h-7 w-7 opacity-40" />
              No activity logs match your filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="py-2.5 pr-4 font-medium">Timestamp</th>
                    <th className="py-2.5 pr-4 font-medium">Actor</th>
                    <th className="py-2.5 pr-4 font-medium">Action</th>
                    <th className="py-2.5 pr-4 font-medium">Ticket</th>
                    <th className="py-2.5 font-medium">Description</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {logs.map((log) => (
                    <tr key={log._id} className="hover:bg-muted/30">
                      <td className="whitespace-nowrap py-3 pr-4 text-xs text-muted-foreground">
                        {formatDateTime(log.createdAt)}
                      </td>
                      <td className="py-3 pr-4">
                        <div className="font-medium">
                          {log.performedBy?.name || 'System'}
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          {log.performedBy?.role || 'SYSTEM'}
                        </div>
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant="outline" className="font-mono text-[11px]">
                          {log.action}
                        </Badge>
                      </td>
                      <td className="py-3 pr-4">
                        {log.ticket ? (
                          <Link
                            to={`/admin/tickets/${log.ticket._id}`}
                            className="font-mono text-xs font-semibold text-primary hover:underline"
                          >
                            {log.ticket.ticketId}
                          </Link>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="py-3 text-sm text-muted-foreground">
                        {log.description}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {pagination.pages > 1 && (
            <div className="mt-4">
              <Pagination
                page={page}
                totalPages={pagination.pages}
                onPageChange={setPage}
              />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
