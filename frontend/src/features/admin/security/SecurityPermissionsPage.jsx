import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { ShieldCheck, Lock, KeyRound, Trash2, Check, X } from 'lucide-react';
import * as adminApi from '@/api/adminApi';
import { formatDateTime } from '@/utils/formatters';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import Loader from '@/components/common/Loader';

const RBAC_MATRIX = [
  { capability: 'System Dashboard, Analytics & CSV/PDF Reports', ADMIN: true, AGENT: false, CUSTOMER: false },
  { capability: 'Create / Edit / Delete Agents & Customers', ADMIN: true, AGENT: false, CUSTOMER: false },
  { capability: 'Manage Workflows, SLA Policies & Settings', ADMIN: true, AGENT: false, CUSTOMER: false },
  { capability: 'Manage Webhooks, API Keys & Security Sessions', ADMIN: true, AGENT: false, CUSTOMER: false },
  { capability: 'Access All Tickets & Assign Agents', ADMIN: true, AGENT: false, CUSTOMER: false },
  { capability: 'Handle Assigned Tickets & Add Internal Notes', ADMIN: true, AGENT: true, CUSTOMER: false },
  { capability: 'Use AI Reply Suggestions & Triage', ADMIN: true, AGENT: true, CUSTOMER: false },
  { capability: 'Create Own Tickets, Reply & Rate CSAT', ADMIN: true, AGENT: false, CUSTOMER: true },
];

export default function SecurityPermissionsPage() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadSessions = async () => {
    setLoading(true);
    try {
      const { data } = await adminApi.getActiveSessions();
      setSessions(data?.data?.sessions || []);
    } catch (err) {
      toast.error(err.message || 'Failed to load active sessions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSessions();
  }, []);

  const handleRevoke = async (id) => {
    if (!window.confirm('Revoke this refresh session?')) return;
    try {
      await adminApi.revokeSession(id);
      toast.success('Session revoked');
      setSessions((prev) => prev.filter((s) => s._id !== id));
    } catch (err) {
      toast.error(err.message || 'Failed to revoke session');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Security & Permissions
        </h1>
        <p className="text-sm text-muted-foreground">
          Three-role RBAC policy matrix (ADMIN, AGENT, CUSTOMER), password & login security, and active session management.
        </p>
      </div>

      {/* Security Policy Overview */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="shadow-sm">
          <CardContent className="flex items-start gap-3 p-4">
            <div className="rounded-lg bg-blue-100 p-2 text-blue-600">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold">Strict 3-Role RBAC</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Enforced on every backend route via JWT + <code>authorizeRoles</code>. Public signup is locked to <code>CUSTOMER</code>.
              </p>
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-sm">
          <CardContent className="flex items-start gap-3 p-4">
            <div className="rounded-lg bg-emerald-100 p-2 text-emerald-600">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold">Password & Lockout Policy</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Bcrypt (12 salt rounds), HTTP-only refresh cookies, and brute-force lockout protection on repeated failed logins.
              </p>
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-sm">
          <CardContent className="flex items-start gap-3 p-4">
            <div className="rounded-lg bg-amber-100 p-2 text-amber-600">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold">API & Webhook Security</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                SHA-256 hashed <code>X-API-Key</code> tokens, HMAC-SHA256 webhook signatures, and Express rate limiting.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* RBAC Matrix */}
      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle className="text-base">Role-Based Access Control Matrix</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="py-2.5 pr-4 font-medium">Capability</th>
                  <th className="py-2.5 px-4 text-center font-medium">ADMIN</th>
                  <th className="py-2.5 px-4 text-center font-medium">AGENT</th>
                  <th className="py-2.5 px-4 text-center font-medium">CUSTOMER</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {RBAC_MATRIX.map((row) => (
                  <tr key={row.capability}>
                    <td className="py-3 pr-4 font-medium">{row.capability}</td>
                    {['ADMIN', 'AGENT', 'CUSTOMER'].map((role) => (
                      <td key={role} className="py-3 px-4 text-center">
                        {row[role] ? (
                          <Check className="mx-auto h-4 w-4 text-emerald-600" />
                        ) : (
                          <X className="mx-auto h-4 w-4 text-slate-300" />
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Active Sessions */}
      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle className="text-base">
            Active User Sessions ({sessions.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex h-36 items-center justify-center">
              <Loader />
            </div>
          ) : sessions.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No active refresh sessions found.
            </p>
          ) : (
            <div className="space-y-2 text-xs">
              {sessions.map((s) => (
                <div
                  key={s._id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">
                        {s.user?.name || 'Unknown User'}
                      </span>
                      <Badge variant="outline">{s.user?.role || 'N/A'}</Badge>
                      <span className="text-muted-foreground">{s.user?.email}</span>
                    </div>
                    <p className="mt-1 text-muted-foreground">
                      IP: {s.ip} · Last active: {formatDateTime(s.updatedAt)} · Expires:{' '}
                      {formatDateTime(s.expiresAt)}
                    </p>
                  </div>

                  <Button
                    size="sm"
                    variant="outline"
                    className="text-destructive"
                    onClick={() => handleRevoke(s._id)}
                  >
                    <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                    Revoke
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
