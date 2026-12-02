import { useState } from 'react';
import toast from 'react-hot-toast';
import { ShieldCheck, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import FormField from '@/components/common/FormField';
import DataTable from '@/components/common/DataTable';
import { Badge } from '@/components/ui/badge';

export default function PortalModulePage({
  title,
  description,
  mode = 'settings',
}) {
  const [companyName, setCompanyName] = useState('SupportPro Enterprise');
  const [email, setEmail] = useState('support@supportpro.com');

  const securityLogs = [
    { id: '1', actor: 'Alex Morgan', action: 'Updated RBAC Policy', target: 'Agent Role', time: '10 mins ago', status: 'Success' },
    { id: '2', actor: 'Sarah Jenkins', action: 'Exported Ticket Report', target: 'Analytics CSV', time: '1 hour ago', status: 'Success' },
    { id: '3', actor: 'System Cron', action: 'SLA Breach Scan', target: 'All Open Tickets', time: '2 hours ago', status: 'Completed' },
  ];

  const columns = [
    { key: 'actor', label: 'Actor', render: (r) => <span className="font-medium text-foreground">{r.actor}</span> },
    { key: 'action', label: 'Action' },
    { key: 'target', label: 'Target' },
    { key: 'status', label: 'Status', render: (r) => <Badge variant="secondary">{r.status}</Badge> },
    { key: 'time', label: 'Time', render: (r) => <span className="text-xs text-muted-foreground">{r.time}</span> },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          {title}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>

      {mode === 'administration' ? (
        <div className="space-y-4">
          <Card className="rounded-xl border-border bg-card shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <ShieldCheck className="h-4 w-4 text-[#22D3EE]" />
                Security & Audit Trail
              </CardTitle>
            </CardHeader>
            <CardContent>
              <DataTable columns={columns} data={securityLogs} />
            </CardContent>
          </Card>
        </div>
      ) : (
        <Card className="max-w-2xl rounded-xl border-border bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="text-base">{title} Configuration</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                toast.success(`${title} saved`);
              }}
              className="space-y-4"
            >
              <FormField
                label="Workspace / Account Name"
                name="companyName"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
              />
              <FormField
                label="Primary Contact Email"
                name="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Button type="submit">
                <Save className="mr-2 h-4 w-4" />
                Save Changes
              </Button>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
