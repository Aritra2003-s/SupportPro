import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  UserPlus,
  Search,
  Eye,
  Pencil,
  Trash2,
  ShieldBan,
  ShieldCheck,
  Users,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import * as adminApi from '@/api/adminApi';
import useAuth from '@/hooks/useAuth';
import useDebounce from '@/hooks/useDebounce';
import { ROLES } from '@/utils/constants';
import { formatDate, formatRelativeTime } from '@/utils/formatters';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import StatsCard from '@/components/common/StatsCard';
import Pagination from '@/components/common/Pagination';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import { TableSkeleton } from '@/components/common/Skeleton';
import { Modal, ConfirmDialog } from '@/components/common/Modal';
import FormField from '@/components/common/FormField';

export default function CustomerListPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin =
    user?.role === ROLES.ADMIN;

  const [customers, setCustomers] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [filters, setFilters] = useState({
    search: '',
    status: 'all',
    sortBy: 'createdAt',
    sortOrder: 'desc',
    page: 1,
  });
  const debouncedSearch = useDebounce(filters.search, 350);

  const [addOpen, setAddOpen] = useState(false);
  const [addForm, setAddForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
  });

  const [editTarget, setEditTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await adminApi.getCustomers({
        page: filters.page,
        limit: 10,
        search: debouncedSearch,
        status: filters.status,
        sortBy: filters.sortBy,
        sortOrder: filters.sortOrder,
      });
      setCustomers(data.data?.customers || []);
      setMeta(data.meta || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(err.message || 'Failed to load customers');
    } finally {
      setLoading(false);
    }
  }, [
    filters.page,
    filters.status,
    filters.sortBy,
    filters.sortOrder,
    debouncedSearch,
  ]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const basePath = isAdmin ? '/admin/customers' : '/agent/customers';

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await adminApi.createCustomer(addForm);
      toast.success('Customer created');
      setAddOpen(false);
      setAddForm({ name: '', email: '', phone: '', password: '' });
      loadCustomers();
    } catch (err) {
      toast.error(err.message || 'Failed to create customer');
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      await adminApi.updateCustomer(editTarget._id, {
        name: editTarget.name,
        email: editTarget.email,
        phone: editTarget.phone,
      });
      toast.success('Customer updated');
      setEditTarget(null);
      loadCustomers();
    } catch (err) {
      toast.error(err.message || 'Failed to update customer');
    }
  };

  const handleToggleBlock = async (customer) => {
    try {
      await adminApi.toggleUserStatus(customer._id);
      toast.success(
        customer.isActive ? 'Customer blocked' : 'Customer unblocked'
      );
      loadCustomers();
    } catch (err) {
      toast.error(err.message || 'Failed to update status');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await adminApi.deleteCustomer(deleteTarget._id);
      toast.success('Customer deleted');
      setDeleteTarget(null);
      loadCustomers();
    } catch (err) {
      toast.error(err.message || 'Failed to delete customer');
    }
  };

  if (error) {
    return (
      <ErrorState
        title="Unable to load customers"
        message={error}
        onRetry={loadCustomers}
      />
    );
  }

  const activeCount = customers.filter((c) => c.isActive).length;
  const blockedCount = customers.filter((c) => !c.isActive).length;
  const openTicketsSum = customers.reduce((sum, c) => sum + (c.openTickets || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Customer Management
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage customer accounts, inspect ticket history, and control access.
          </p>
        </div>

        {isAdmin && (
          <Button
            onClick={() => setAddOpen(true)}
            className="bg-[#8B5CF6] text-white hover:bg-[#7C3AED]"
          >
            <UserPlus className="mr-2 h-4 w-4" />
            Add Customer
          </Button>
        )}
      </div>

      {/* Customer Overview Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          title="Total Customers"
          value={meta.total ?? customers.length}
          subtitle="Registered accounts"
          icon={Users}
          iconClassName="bg-[#8B5CF6]/15 text-[#8B5CF6] border border-[#8B5CF6]/25"
        />
        <StatsCard
          title="Active (Page)"
          value={activeCount}
          subtitle="Active customer accounts"
          icon={CheckCircle2}
          iconClassName="bg-[#34D399]/15 text-[#34D399] border border-[#34D399]/25"
        />
        <StatsCard
          title="Blocked (Page)"
          value={blockedCount}
          subtitle="Deactivated accounts"
          icon={ShieldBan}
          iconClassName="bg-[#FB7185]/15 text-[#FB7185] border border-[#FB7185]/25"
        />
        <StatsCard
          title="Open Tickets (Page)"
          value={openTicketsSum}
          subtitle="Active customer requests"
          icon={Clock}
          iconClassName="bg-[#22D3EE]/15 text-[#22D3EE] border border-[#22D3EE]/25"
        />
      </div>

      {/* Search & Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-4 shadow-sm">
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by name, email, or phone..."
            value={filters.search}
            onChange={(e) =>
              setFilters((p) => ({ ...p, search: e.target.value, page: 1 }))
            }
            className="border-border bg-background pl-9 text-foreground"
          />
        </div>

        <select
          value={filters.status}
          onChange={(e) =>
            setFilters((p) => ({ ...p, status: e.target.value, page: 1 }))
          }
          className="h-10 rounded-lg border border-border bg-background px-3 text-sm text-foreground"
        >
          <option value="all">All Accounts</option>
          <option value="active">Active Only</option>
          <option value="blocked">Blocked Only</option>
        </select>

        <select
          value={`${filters.sortBy}:${filters.sortOrder}`}
          onChange={(e) => {
            const [sortBy, sortOrder] = e.target.value.split(':');
            setFilters((p) => ({ ...p, sortBy, sortOrder, page: 1 }));
          }}
          className="h-10 rounded-lg border border-border bg-background px-3 text-sm text-foreground"
        >
          <option value="createdAt:desc">Newest Registered</option>
          <option value="createdAt:asc">Oldest Registered</option>
          <option value="name:asc">Name (A-Z)</option>
          <option value="email:asc">Email (A-Z)</option>
        </select>
      </div>

      {loading ? (
        <TableSkeleton rows={6} cols={8} />
      ) : customers.length === 0 ? (
        <EmptyState
          title="No customers found"
          description="Try adjusting your search or status filter."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-muted/60 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Phone</th>
                  <th className="px-4 py-3 font-medium">Total Tickets</th>
                  <th className="px-4 py-3 font-medium">Open Tickets</th>
                  <th className="px-4 py-3 font-medium">Last Activity</th>
                  <th className="px-4 py-3 font-medium">Account Status</th>
                  <th className="px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {customers.map((c) => (
                  <tr key={c._id} className="transition-colors hover:bg-primary/5">
                    <td
                      onClick={() => navigate(`${basePath}/${c._id}`)}
                      className="cursor-pointer px-4 py-3 font-medium text-foreground hover:text-primary"
                    >
                      {c.name}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{c.email}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {c.phone || '—'}
                    </td>
                    <td className="px-4 py-3 font-semibold text-foreground">
                      {c.totalTickets ?? 0}
                    </td>
                    <td className="px-4 py-3 font-medium text-[#22D3EE]">
                      {c.openTickets ?? 0}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {formatRelativeTime(c.updatedAt || c.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={c.isActive ? 'success' : 'destructive'}>
                        {c.isActive ? 'Active' : 'Blocked'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          title="View Details"
                          onClick={() => navigate(`${basePath}/${c._id}`)}
                        >
                          <Eye className="h-4 w-4 text-muted-foreground" />
                        </Button>
                        {isAdmin && (
                          <>
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Edit Customer"
                              onClick={() =>
                                setEditTarget({
                                  _id: c._id,
                                  name: c.name,
                                  email: c.email,
                                  phone: c.phone || '',
                                })
                              }
                            >
                              <Pencil className="h-4 w-4 text-[#22D3EE]" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              title={c.isActive ? 'Block' : 'Unblock'}
                              onClick={() => handleToggleBlock(c)}
                            >
                              {c.isActive ? (
                                <ShieldBan className="h-4 w-4 text-[#FBBF24]" />
                              ) : (
                                <ShieldCheck className="h-4 w-4 text-[#34D399]" />
                              )}
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Delete Customer"
                              onClick={() => setDeleteTarget(c)}
                            >
                              <Trash2 className="h-4 w-4 text-[#FB7185]" />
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
              onPageChange={(page) => setFilters((p) => ({ ...p, page }))}
            />
          </div>
        </div>
      )}

      {/* Add Customer Modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add New Customer"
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
          <FormField
            label="Phone"
            name="phone"
            value={addForm.phone}
            onChange={(e) => setAddForm({ ...addForm, phone: e.target.value })}
          />
          <FormField
            label="Initial Password"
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
            <Button type="submit">Create Customer</Button>
          </div>
        </form>
      </Modal>

      {/* Edit Customer Modal */}
      <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Edit Customer"
      >
        {editTarget && (
          <form onSubmit={handleUpdate} className="space-y-4">
            <FormField
              label="Full Name"
              name="name"
              required
              value={editTarget.name}
              onChange={(e) =>
                setEditTarget({ ...editTarget, name: e.target.value })
              }
            />
            <FormField
              label="Email Address"
              name="email"
              type="email"
              required
              value={editTarget.email}
              onChange={(e) =>
                setEditTarget({ ...editTarget, email: e.target.value })
              }
            />
            <FormField
              label="Phone"
              name="phone"
              value={editTarget.phone}
              onChange={(e) =>
                setEditTarget({ ...editTarget, phone: e.target.value })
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

      {/* Delete Confirmation Modal */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Customer"
        message={`Are you sure you want to remove ${deleteTarget?.name} (${deleteTarget?.email})?`}
        confirmLabel="Delete Customer"
      />
    </div>
  );
}
