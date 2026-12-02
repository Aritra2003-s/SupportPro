import { useState } from 'react';
import toast from 'react-hot-toast';
import { PlusCircle, Search } from 'lucide-react';
import { MOCK_TICKETS } from '@/data/mockData';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import DataTable from '@/components/common/DataTable';
import StatusBadge from '@/components/common/StatusBadge';
import PriorityBadge from '@/components/common/PriorityBadge';
import { Modal } from '@/components/common/Modal';
import FormField from '@/components/common/FormField';

export default function PortalTicketsPage({
  title = 'Ticket Management',
  openCreateByDefault = false,
}) {
  const [tickets, setTickets] = useState(MOCK_TICKETS);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(openCreateByDefault);

  const [form, setForm] = useState({
    subject: '',
    category: 'Technical Issue',
    priority: 'medium',
    description: '',
  });

  const filtered = tickets.filter((t) => {
    const matchesSearch =
      !search.trim() ||
      t.ticketId.toLowerCase().includes(search.toLowerCase()) ||
      t.subject.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleCreate = (e) => {
    e.preventDefault();
    if (!form.subject.trim() || !form.description.trim()) {
      toast.error('Please fill in subject and description');
      return;
    }

    const newTicket = {
      _id: `tkt-${Date.now()}`,
      ticketId: `TKT-00${105 + tickets.length}`,
      subject: form.subject,
      description: form.description,
      status: 'open',
      priority: form.priority,
      category: form.category,
      customer: 'Emily Carter',
      assignedAgent: 'Unassigned',
      updatedAt: 'Just now',
    };

    setTickets([newTicket, ...tickets]);
    setModalOpen(false);
    setForm({
      subject: '',
      category: 'Technical Issue',
      priority: 'medium',
      description: '',
    });
    toast.success(`Created ${newTicket.ticketId}`);
  };

  const columns = [
    {
      key: 'ticketId',
      label: 'ID',
      render: (r) => (
        <span className="font-mono text-xs font-semibold text-blue-600">
          {r.ticketId}
        </span>
      ),
    },
    {
      key: 'subject',
      label: 'Subject',
      render: (r) => <span className="font-medium text-foreground">{r.subject}</span>,
    },
    { key: 'category', label: 'Category' },
    {
      key: 'status',
      label: 'Status',
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      key: 'priority',
      label: 'Priority',
      render: (r) => <PriorityBadge priority={r.priority} />,
    },
    { key: 'customer', label: 'Customer' },
    { key: 'assignedAgent', label: 'Assigned To' },
    {
      key: 'updatedAt',
      label: 'Updated',
      render: (r) => <span className="text-xs text-muted-foreground">{r.updatedAt}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {title}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Filter, search, and manage support requests.
          </p>
        </div>
        <Button
          onClick={() => setModalOpen(true)}
          className="bg-[#8B5CF6] text-white hover:bg-[#7C3AED]"
        >
          <PlusCircle className="mr-2 h-4 w-4" />
          New Ticket
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-4 shadow-sm">
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by ticket ID or subject..."
            className="pl-9"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 rounded-lg border border-border bg-background px-3 text-sm text-foreground"
        >
          <option value="all">All Statuses</option>
          <option value="open">Open</option>
          <option value="in_progress">In Progress</option>
          <option value="waiting_on_customer">Waiting on Customer</option>
          <option value="resolved">Resolved</option>
        </select>
      </div>

      <DataTable
        columns={columns}
        data={filtered}
        emptyTitle="No matching tickets"
        emptyDescription="Try clearing your search or status filter."
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create Support Ticket"
        description="Submit a new support request (mock UI preview)."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <FormField
            label="Subject"
            name="subject"
            required
            placeholder="Brief summary of the issue"
            value={form.subject}
            onChange={(e) => setForm({ ...form, subject: e.target.value })}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Category"
              name="category"
              type="select"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              options={[
                { value: 'Technical Issue', label: 'Technical Issue' },
                { value: 'Billing & Payments', label: 'Billing & Payments' },
                { value: 'Account Access', label: 'Account Access' },
                { value: 'Integrations', label: 'Integrations' },
              ]}
            />
            <FormField
              label="Priority"
              name="priority"
              type="select"
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
              options={[
                { value: 'low', label: 'Low' },
                { value: 'medium', label: 'Medium' },
                { value: 'high', label: 'High' },
                { value: 'critical', label: 'Critical' },
              ]}
            />
          </div>
          <FormField
            label="Description"
            name="description"
            type="textarea"
            rows={4}
            required
            placeholder="Describe the issue in detail..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit">Submit Ticket</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
