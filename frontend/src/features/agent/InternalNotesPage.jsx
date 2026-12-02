import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Lock, Search } from 'lucide-react';
import { getInternalNotes } from '@/api/ticketApi';
import { formatRelativeTime } from '@/utils/formatters';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import StatusBadge from '@/components/common/StatusBadge';
import PriorityBadge from '@/components/common/PriorityBadge';
import Loader from '@/components/common/Loader';
import EmptyState from '@/components/common/EmptyState';

export default function InternalNotesPage() {
  const navigate = useNavigate();
  const [notes, setNotes] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await getInternalNotes();
        setNotes(data.data?.notes || []);
      } catch (err) {
        toast.error(err.message || 'Failed to load internal notes');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const filtered = notes.filter(
    (n) =>
      !search.trim() ||
      n.body?.toLowerCase().includes(search.toLowerCase()) ||
      n.ticket?.ticketId?.toLowerCase().includes(search.toLowerCase()) ||
      n.ticket?.subject?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Internal Notes
          </h1>
          <p className="text-sm text-muted-foreground">
            Private staff-only notes across your assigned tickets (never visible to customers).
          </p>
        </div>

        <div className="relative w-72">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search notes or ticket ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-card pl-9"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <Loader />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Lock}
          title="No internal notes"
          description="Internal agent notes added on ticket detail pages will appear here."
        />
      ) : (
        <div className="grid gap-4">
          {filtered.map((note) => (
            <Card
              key={note._id}
              onClick={() =>
                note.ticket?._id &&
                navigate(`/agent/tickets/${note.ticket._id}`)
              }
              className="cursor-pointer rounded-xl border-[#FBBF24]/30 bg-[#FBBF24]/5 shadow-sm transition-all hover:border-[#FBBF24]/60"
            >
              <CardContent className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded border border-[#FBBF24]/30 bg-[#FBBF24]/15 px-2 py-0.5 text-[11px] font-semibold text-[#FBBF24]">
                      <Lock className="h-3 w-3" />
                      Internal Note
                    </span>
                    <span className="font-mono text-xs font-semibold text-[#22D3EE]">
                      {note.ticket?.ticketId}
                    </span>
                    <span className="text-sm font-medium text-foreground">
                      {note.ticket?.subject}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {note.ticket?.status && (
                      <StatusBadge status={note.ticket.status} />
                    )}
                    {note.ticket?.priority && (
                      <PriorityBadge priority={note.ticket.priority} />
                    )}
                  </div>
                </div>

                <p className="mt-2.5 whitespace-pre-wrap text-sm text-slate-800">
                  {note.body}
                </p>

                <p className="mt-2 text-xs text-slate-500">
                  By {note.author?.name || 'Staff'} ·{' '}
                  {formatRelativeTime(note.createdAt)}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
