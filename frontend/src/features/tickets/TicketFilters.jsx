import { Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { TICKET_STATUS, TICKET_PRIORITY } from '@/utils/constants';
import { formatLabel } from '@/utils/formatters';

export default function TicketFilters({
  filters,
  categories = [],
  agents = [],
  isAdmin = false,
  onFilterChange,
  onReset,
}) {
  const hasActiveFilters =
    filters.search ||
    filters.status !== 'all' ||
    filters.priority !== 'all' ||
    filters.category !== 'all' ||
    filters.assignedAgent !== 'all' ||
    (filters.slaStatus && filters.slaStatus !== 'all') ||
    filters.createdFrom ||
    filters.updatedFrom;

  const selectClass =
    'h-10 rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none';

  return (
    <div className="space-y-3 rounded-xl border border-border bg-card p-4 shadow-sm">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[240px] flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by Ticket ID, customer name/email, subject, or category..."
            value={filters.search}
            onChange={(e) => onFilterChange('search', e.target.value)}
            className="border-border bg-background pl-9 text-foreground"
          />
        </div>

        <select
          value={filters.status}
          onChange={(e) => onFilterChange('status', e.target.value)}
          className={selectClass}
        >
          <option value="all">All Statuses</option>
          {Object.values(TICKET_STATUS).map((status) => (
            <option key={status} value={status}>
              {formatLabel(status)}
            </option>
          ))}
        </select>

        <select
          value={filters.priority}
          onChange={(e) => onFilterChange('priority', e.target.value)}
          className={selectClass}
        >
          <option value="all">All Priorities</option>
          {Object.values(TICKET_PRIORITY).map((priority) => (
            <option key={priority} value={priority}>
              {formatLabel(priority)}
            </option>
          ))}
        </select>

        <select
          value={filters.category}
          onChange={(e) => onFilterChange('category', e.target.value)}
          className={selectClass}
        >
          <option value="all">All Categories</option>
          {categories.map((cat) => (
            <option key={cat._id} value={cat._id}>
              {cat.name}
            </option>
          ))}
        </select>

        {isAdmin && (
          <select
            value={filters.assignedAgent}
            onChange={(e) => onFilterChange('assignedAgent', e.target.value)}
            className={selectClass}
          >
            <option value="all">All Agents</option>
            <option value="unassigned">Unassigned</option>
            {agents.map((ag) => (
              <option key={ag._id} value={ag._id}>
                {ag.name}
              </option>
            ))}
          </select>
        )}

        <select
          value={filters.slaStatus || 'all'}
          onChange={(e) => onFilterChange('slaStatus', e.target.value)}
          aria-label="Filter by SLA status"
          className={selectClass}
        >
          <option value="all">All SLA Statuses</option>
          <option value="breached">SLA Breached</option>
          <option value="at_risk">At Risk (&lt;24h)</option>
          <option value="on_track">On Track</option>
        </select>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-1.5 text-muted-foreground">
            <span>Created From:</span>
            <input
              type="date"
              value={filters.createdFrom}
              onChange={(e) => onFilterChange('createdFrom', e.target.value)}
              className="h-8 rounded border border-border bg-background px-2 text-xs text-foreground"
            />
          </label>

          <label className="flex items-center gap-1.5 text-muted-foreground">
            <span>Updated From:</span>
            <input
              type="date"
              value={filters.updatedFrom}
              onChange={(e) => onFilterChange('updatedFrom', e.target.value)}
              className="h-8 rounded border border-border bg-background px-2 text-xs text-foreground"
            />
          </label>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={`${filters.sortBy}:${filters.sortOrder}`}
            onChange={(e) => {
              const [sortBy, sortOrder] = e.target.value.split(':');
              onFilterChange('sortBy', sortBy);
              onFilterChange('sortOrder', sortOrder);
            }}
            className="h-8 rounded border border-border bg-background px-2 text-xs text-foreground"
          >
            <option value="createdAt:desc">Newest Created</option>
            <option value="createdAt:asc">Oldest Created</option>
            <option value="updatedAt:desc">Recently Updated</option>
            <option value="priority:desc">Priority (Z-A)</option>
            <option value="status:asc">Status (A-Z)</option>
          </select>

          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={onReset}>
              <X className="mr-1 h-3.5 w-3.5" />
              Reset
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
