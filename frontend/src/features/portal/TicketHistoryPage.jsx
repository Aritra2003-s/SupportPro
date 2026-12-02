import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { History, CheckCircle2, Archive } from 'lucide-react';
import * as ticketApi from '@/api/ticketApi';
import { formatDate, formatRelativeTime } from '@/utils/formatters';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import StatusBadge from '@/components/common/StatusBadge';
import PriorityBadge from '@/components/common/PriorityBadge';
import Pagination from '@/components/common/Pagination';
import Loader from '@/components/common/Loader';

export default function TicketHistoryPage() {
  const navigate = useNavigate();
  const [filter, setFilter] = useState('all');
  const [tickets, setTickets] = useState([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const params = {
          page,
          limit: 15,
          sortBy: 'updatedAt',
          sortOrder: 'desc',
        };
        if (filter !== 'all') {
          params.status = filter;
        }
        const res = await ticketApi.getTickets(params);
        setTickets(res.data?.data?.tickets || []);
        setPagination(res.data?.data?.pagination || { total: 0, pages: 1 });
      } catch (err) {
        toast.error(err.message || 'Failed to load ticket history');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [filter, page]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Ticket History</h1>
          <p className="text-sm text-muted-foreground">
            Review your past support requests, resolution dates, and conversations.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {[
            { id: 'all', label: 'All Tickets', icon: History },
            { id: 'RESOLVED', label: 'Resolved', icon: CheckCircle2 },
            { id: 'CLOSED', label: 'Closed', icon: Archive },
          ].map((tab) => (
            <Button
              key={tab.id}
              size="sm"
              variant={filter === tab.id ? 'default' : 'outline'}
              onClick={() => {
                setFilter(tab.id);
                setPage(1);
              }}
            >
              <tab.icon className="mr-1.5 h-3.5 w-3.5" />
              {tab.label}
            </Button>
          ))}
        </div>
      </div>

      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center justify-between text-base">
            <span>Previous Requests</span>
            <span className="text-xs font-normal text-muted-foreground">
              {pagination.total} tickets
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex h-48 items-center justify-center">
              <Loader />
            </div>
          ) : tickets.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No tickets found in this view.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="py-2.5 pr-4 font-medium">Ticket ID</th>
                    <th className="py-2.5 pr-4 font-medium">Subject</th>
                    <th className="py-2.5 pr-4 font-medium">Priority</th>
                    <th className="py-2.5 pr-4 font-medium">Status</th>
                    <th className="py-2.5 pr-4 font-medium">Created</th>
                    <th className="py-2.5 font-medium">Resolved / Updated</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {tickets.map((t) => (
                    <tr
                      key={t._id}
                      onClick={() => navigate(`/user/tickets/${t._id}`)}
                      className="cursor-pointer hover:bg-muted/30"
                    >
                      <td className="py-3 pr-4 font-mono text-xs font-semibold text-blue-600">
                        {t.ticketId}
                      </td>
                      <td className="py-3 pr-4 font-medium">{t.subject}</td>
                      <td className="py-3 pr-4">
                        <PriorityBadge priority={t.priority} />
                      </td>
                      <td className="py-3 pr-4">
                        <StatusBadge status={t.status} />
                      </td>
                      <td className="py-3 pr-4 text-xs text-muted-foreground">
                        {formatDate(t.createdAt)}
                      </td>
                      <td className="py-3 text-xs text-muted-foreground">
                        {t.resolvedAt
                          ? formatDate(t.resolvedAt)
                          : formatRelativeTime(t.updatedAt)}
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
