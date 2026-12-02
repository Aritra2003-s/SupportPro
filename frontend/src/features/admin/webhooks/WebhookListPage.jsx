import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Webhook as WebhookIcon,
  Plus,
  Send,
  Trash2,
  History,
  KeyRound,
  Copy,
  RefreshCw,
  BookOpen,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react';
import * as adminApi from '@/api/adminApi';
import { formatDateTime } from '@/utils/formatters';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import Loader from '@/components/common/Loader';

const EVENTS = [
  'ticket.created',
  'ticket.updated',
  'ticket.assigned',
  'ticket.resolved',
  'ticket.closed',
  'comment.added',
];

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';
const DOCS_ORIGIN = API_BASE.replace(/\/api(\/v1)?$/, '');

export default function WebhookListPage() {
  const [activeTab, setActiveTab] = useState('webhooks');
  const [webhooks, setWebhooks] = useState([]);
  const [apiKeys, setApiKeys] = useState([]);
  const [integrations, setIntegrations] = useState([]);
  const [availableScopes, setAvailableScopes] = useState([]);
  const [loading, setLoading] = useState(true);

  // Webhook form & logs
  const [showWebhookForm, setShowWebhookForm] = useState(false);
  const [selectedLogs, setSelectedLogs] = useState(null);
  const [webhookForm, setWebhookForm] = useState({
    name: '',
    url: '',
    events: ['ticket.created', 'ticket.resolved'],
    maxRetries: 3,
  });

  // API Key form & one-time reveal
  const [showKeyForm, setShowKeyForm] = useState(false);
  const [newRawKey, setNewRawKey] = useState('');
  const [keyForm, setKeyForm] = useState({
    name: '',
    scopes: ['tickets:read', 'reports:read', 'analytics:read'],
    expiresInDays: 90,
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [whRes, keyRes, intRes] = await Promise.all([
        adminApi.getWebhooks(),
        adminApi.getApiKeys(),
        adminApi.getIntegrationsStatus(),
      ]);
      setWebhooks(whRes.data.data.webhooks || []);
      setApiKeys(keyRes.data.data.apiKeys || []);
      setAvailableScopes(keyRes.data.data.availableScopes || []);
      setIntegrations(intRes.data.data.integrations || []);
    } catch (err) {
      toast.error(err.message || 'Failed to load integrations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const toggleEvent = (ev) => {
    setWebhookForm((prev) => ({
      ...prev,
      events: prev.events.includes(ev)
        ? prev.events.filter((e) => e !== ev)
        : [...prev.events, ev],
    }));
  };

  const toggleScope = (scope) => {
    setKeyForm((prev) => ({
      ...prev,
      scopes: prev.scopes.includes(scope)
        ? prev.scopes.filter((s) => s !== scope)
        : [...prev.scopes, scope],
    }));
  };

  const handleCreateWebhook = async (e) => {
    e.preventDefault();
    try {
      await adminApi.createWebhook(webhookForm);
      toast.success('Webhook created');
      setShowWebhookForm(false);
      setWebhookForm({
        name: '',
        url: '',
        events: ['ticket.created', 'ticket.resolved'],
        maxRetries: 3,
      });
      loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to create webhook');
    }
  };

  const handleTest = async (id) => {
    try {
      const { data } = await adminApi.testWebhook(id);
      const log = data.data.log;
      if (log.success) {
        toast.success(`Test delivered (HTTP ${log.statusCode})`);
      } else {
        toast.error(`Delivery failed: ${log.response}`);
      }
    } catch (err) {
      toast.error(err.message || 'Test failed');
    }
  };

  const handleViewLogs = async (wh) => {
    try {
      const { data } = await adminApi.getWebhookLogs(wh._id);
      setSelectedLogs({ id: wh._id, name: wh.name, logs: data.data.logs || [] });
    } catch (err) {
      toast.error(err.message || 'Failed to load logs');
    }
  };

  const handleRetryLog = async (logId) => {
    try {
      const { data } = await adminApi.retryWebhookLog(logId);
      const retried = data.data.log;
      toast[retried.success ? 'success' : 'error'](
        retried.success
          ? `Retry succeeded (HTTP ${retried.statusCode})`
          : `Retry failed: ${retried.response}`
      );
      if (selectedLogs) {
        const res = await adminApi.getWebhookLogs(selectedLogs.id);
        setSelectedLogs({ ...selectedLogs, logs: res.data.data.logs || [] });
      }
    } catch (err) {
      toast.error(err.message || 'Retry failed');
    }
  };

  const handleDeleteWebhook = async (id) => {
    try {
      await adminApi.deleteWebhook(id);
      toast.success('Webhook deleted');
      setWebhooks((prev) => prev.filter((w) => w._id !== id));
    } catch (err) {
      toast.error(err.message || 'Failed to delete webhook');
    }
  };

  const handleCreateApiKey = async (e) => {
    e.preventDefault();
    try {
      const { data } = await adminApi.createApiKey(keyForm);
      setNewRawKey(data.data.apiKey);
      toast.success('API key generated');
      setShowKeyForm(false);
      setKeyForm({
        name: '',
        scopes: ['tickets:read', 'reports:read', 'analytics:read'],
        expiresInDays: 90,
      });
      loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to create API key');
    }
  };

  const handleToggleApiKey = async (id) => {
    try {
      await adminApi.toggleApiKey(id);
      toast.success('API key status updated');
      loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to update API key');
    }
  };

  const handleDeleteApiKey = async (id) => {
    try {
      await adminApi.deleteApiKey(id);
      toast.success('API key revoked');
      setApiKeys((prev) => prev.filter((k) => k._id !== id));
    } catch (err) {
      toast.error(err.message || 'Failed to revoke API key');
    }
  };

  const copyText = (text, label = 'Copied') => {
    navigator.clipboard.writeText(text);
    toast.success(label);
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
          <h1 className="text-2xl font-bold tracking-tight">
            Integrations, Webhooks & API
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage HMAC-signed webhooks with retries, REST API keys, and Swagger/OpenAPI docs.
          </p>
        </div>

        <div className="inline-flex rounded-lg border bg-card p-1">
          {[
            { id: 'webhooks', label: 'Webhooks' },
            { id: 'apiKeys', label: 'API Keys' },
            { id: 'services', label: 'Connected Services' },
            { id: 'docs', label: 'REST API Docs' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                activeTab === tab.id
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: WEBHOOKS */}
      {activeTab === 'webhooks' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button onClick={() => setShowWebhookForm((prev) => !prev)}>
              <Plus className="mr-2 h-4 w-4" />
              {showWebhookForm ? 'Cancel' : 'Add Webhook'}
            </Button>
          </div>

          {showWebhookForm && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Register Webhook</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreateWebhook} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="space-y-1.5">
                      <Label>Name</Label>
                      <Input
                        required
                        placeholder="e.g. CRM Sync"
                        value={webhookForm.name}
                        onChange={(e) =>
                          setWebhookForm({ ...webhookForm, name: e.target.value })
                        }
                      />
                    </div>
                    <div className="space-y-1.5 sm:col-span-1">
                      <Label>Endpoint URL</Label>
                      <Input
                        required
                        type="url"
                        placeholder="https://example.com/webhooks/supportpro"
                        value={webhookForm.url}
                        onChange={(e) =>
                          setWebhookForm({ ...webhookForm, url: e.target.value })
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Max Retries</Label>
                      <Input
                        type="number"
                        min={0}
                        max={5}
                        value={webhookForm.maxRetries}
                        onChange={(e) =>
                          setWebhookForm({
                            ...webhookForm,
                            maxRetries: Number(e.target.value),
                          })
                        }
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Subscribed Events</Label>
                    <div className="flex flex-wrap gap-2">
                      {EVENTS.map((ev) => (
                        <label
                          key={ev}
                          className="flex cursor-pointer items-center gap-2 rounded-md border px-3 py-1.5 text-sm"
                        >
                          <input
                            type="checkbox"
                            checked={webhookForm.events.includes(ev)}
                            onChange={() => toggleEvent(ev)}
                          />
                          <span className="font-mono text-xs">{ev}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <Button type="submit">Save Webhook</Button>
                </form>
              </CardContent>
            </Card>
          )}

          <div className="grid gap-4">
            {webhooks.length === 0 ? (
              <Card>
                <CardContent className="py-10 text-center text-sm text-muted-foreground">
                  No webhooks configured yet.
                </CardContent>
              </Card>
            ) : (
              webhooks.map((wh) => (
                <Card key={wh._id} className="shadow-sm">
                  <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4">
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <WebhookIcon className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold">{wh.name}</h3>
                          <Badge variant={wh.isActive ? 'default' : 'secondary'}>
                            {wh.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            Retries: {wh.maxRetries ?? 3}
                          </span>
                        </div>
                        <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                          {wh.url}
                        </p>
                        {wh.secret && (
                          <div className="mt-1 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                            <span>Secret: ••••••••{wh.secret.slice(-6)}</span>
                            <button
                              type="button"
                              onClick={() => copyText(wh.secret, 'Webhook secret copied')}
                              className="text-primary hover:underline"
                            >
                              Copy
                            </button>
                          </div>
                        )}
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {wh.events.map((ev) => (
                            <span
                              key={ev}
                              className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] text-slate-700"
                            >
                              {ev}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleTest(wh._id)}
                      >
                        <Send className="mr-1.5 h-3.5 w-3.5" />
                        Test
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleViewLogs(wh)}
                      >
                        <History className="mr-1.5 h-3.5 w-3.5" />
                        Logs
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive"
                        onClick={() => handleDeleteWebhook(wh._id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>

          {selectedLogs && (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-base">
                  Delivery Logs — {selectedLogs.name}
                </CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedLogs(null)}
                >
                  Close
                </Button>
              </CardHeader>
              <CardContent>
                {selectedLogs.logs.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No deliveries yet.
                  </p>
                ) : (
                  <div className="space-y-2 text-xs">
                    {selectedLogs.logs.map((log) => (
                      <div
                        key={log._id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded border p-2.5"
                      >
                        <div>
                          <span className="font-mono font-semibold">
                            {log.event}
                          </span>{' '}
                          · Attempt #{log.attempt || 1} · {log.durationMs || 0}ms ·{' '}
                          {formatDateTime(log.createdAt)}
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={log.success ? 'default' : 'destructive'}>
                            HTTP {log.statusCode || 'ERR'}
                          </Badge>
                          {!log.success && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 px-2 text-xs"
                              onClick={() => handleRetryLog(log._id)}
                            >
                              <RefreshCw className="mr-1 h-3 w-3" />
                              Retry
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* TAB 2: API KEYS */}
      {activeTab === 'apiKeys' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button onClick={() => setShowKeyForm((prev) => !prev)}>
              <Plus className="mr-2 h-4 w-4" />
              {showKeyForm ? 'Cancel' : 'Create API Key'}
            </Button>
          </div>

          {newRawKey && (
            <Card className="border-emerald-300 bg-emerald-50/70">
              <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <p className="text-sm font-semibold text-emerald-900">
                    New API Key Generated (copy now — shown only once)
                  </p>
                  <code className="mt-1 block font-mono text-xs text-emerald-800">
                    {newRawKey}
                  </code>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => copyText(newRawKey, 'API key copied')}
                >
                  <Copy className="mr-1.5 h-3.5 w-3.5" />
                  Copy Key
                </Button>
              </CardContent>
            </Card>
          )}

          {showKeyForm && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Generate New API Key</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreateApiKey} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label>Key Name</Label>
                      <Input
                        required
                        placeholder="e.g. BI Dashboard Sync"
                        value={keyForm.name}
                        onChange={(e) =>
                          setKeyForm({ ...keyForm, name: e.target.value })
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Expires In (Days)</Label>
                      <Input
                        type="number"
                        min={1}
                        max={3650}
                        value={keyForm.expiresInDays}
                        onChange={(e) =>
                          setKeyForm({
                            ...keyForm,
                            expiresInDays: Number(e.target.value),
                          })
                        }
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Permissions / Scopes</Label>
                    <div className="flex flex-wrap gap-2">
                      {availableScopes.map((scope) => (
                        <label
                          key={scope}
                          className="flex cursor-pointer items-center gap-2 rounded-md border px-3 py-1.5 text-sm"
                        >
                          <input
                            type="checkbox"
                            checked={keyForm.scopes.includes(scope)}
                            onChange={() => toggleScope(scope)}
                          />
                          <span className="font-mono text-xs">{scope}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <Button type="submit">Generate Key</Button>
                </form>
              </CardContent>
            </Card>
          )}

          <div className="grid gap-4">
            {apiKeys.length === 0 ? (
              <Card>
                <CardContent className="py-10 text-center text-sm text-muted-foreground">
                  No API keys created yet.
                </CardContent>
              </Card>
            ) : (
              apiKeys.map((k) => (
                <Card key={k._id} className="shadow-sm">
                  <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4">
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                        <KeyRound className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold">{k.name}</h3>
                          <Badge variant={k.isActive ? 'default' : 'secondary'}>
                            {k.isActive ? 'Active' : 'Disabled'}
                          </Badge>
                        </div>
                        <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                          {k.keyPrefix}••••••••••••••••
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {(k.scopes || []).map((s) => (
                            <span
                              key={s}
                              className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] text-slate-700"
                            >
                              {s}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleToggleApiKey(k._id)}
                      >
                        {k.isActive ? 'Disable' : 'Enable'}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive"
                        onClick={() => handleDeleteApiKey(k._id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 3: CONNECTED SERVICES */}
      {activeTab === 'services' && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {integrations.map((item) => (
            <Card key={item.id} className="shadow-sm">
              <CardContent className="space-y-2 p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold">{item.name}</h3>
                  <Badge variant={item.configured ? 'default' : 'secondary'}>
                    {item.configured ? 'Configured' : 'Fallback / Inactive'}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">{item.detail}</p>
                {item.fromEmail && (
                  <p className="text-[11px] text-muted-foreground">
                    Sender: {item.fromEmail}
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* TAB 4: REST API DOCS */}
      {activeTab === 'docs' && (
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BookOpen className="h-4 w-4 text-primary" />
              OpenAPI 3.0 & Swagger Documentation
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <p className="text-muted-foreground">
              SupportPro exposes full REST APIs for Tickets, Customers, Agents,
              Notifications, Reports (JSON/CSV/PDF), Analytics, and Webhooks,
              authenticated via JWT Bearer tokens or <code>X-API-Key</code> headers.
            </p>

            <div className="flex flex-wrap gap-3">
              <a
                href={`${DOCS_ORIGIN}/api-docs`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              >
                Open Swagger UI
                <ExternalLink className="h-4 w-4" />
              </a>
              <a
                href={`${DOCS_ORIGIN}/api-docs.json`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-md border px-4 py-2 text-sm font-medium hover:bg-accent"
              >
                Download OpenAPI JSON
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>

            <div className="rounded-lg bg-slate-950 p-4 font-mono text-xs text-slate-100">
              <p className="mb-2 text-slate-400"># Example API request using X-API-Key</p>
              <p>curl -H &quot;X-API-Key: sp_live_your_key_here&quot; \</p>
              <p className="pl-4">{API_BASE}/tickets?limit=10</p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
