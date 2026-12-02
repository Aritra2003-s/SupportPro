import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Save, Plus, Trash2, ShieldCheck, MessageSquareText, Settings } from 'lucide-react';
import * as adminApi from '@/api/adminApi';
import { TICKET_PRIORITY } from '@/utils/constants';
import { formatLabel } from '@/utils/formatters';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import Loader from '@/components/common/Loader';

export default function SettingsPage() {
  const [tab, setTab] = useState('general');
  const [loading, setLoading] = useState(true);

  const [settingsMap, setSettingsMap] = useState({});
  const [slaPolicies, setSlaPolicies] = useState([]);
  const [cannedResponses, setCannedResponses] = useState([]);

  const [slaForm, setSlaForm] = useState({
    name: 'High Priority SLA',
    priority: 'HIGH',
    responseTime: 60,
    resolutionTime: 480,
  });

  const [cannedForm, setCannedForm] = useState({
    title: '',
    body: '',
  });

  const loadAll = async () => {
    try {
      const [sRes, cRes] = await Promise.all([
        adminApi.getSettings(),
        adminApi.getCannedResponses(),
      ]);
      const map = {};
      (sRes.data.data.settings || []).forEach((s) => {
        map[s.key] = s.value;
      });
      setSettingsMap(map);
      setSlaPolicies(sRes.data.data.slaPolicies || []);
      setCannedResponses(cRes.data.data.responses || []);
    } catch (err) {
      toast.error(err.message || 'Failed to load settings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      await adminApi.updateSettings(settingsMap);
      toast.success('System settings saved');
    } catch (err) {
      toast.error(err.message || 'Failed to save settings');
    }
  };

  const handleSaveSla = async (e) => {
    e.preventDefault();
    try {
      await adminApi.upsertSlaPolicy({
        ...slaForm,
        responseTime: Number(slaForm.responseTime),
        resolutionTime: Number(slaForm.resolutionTime),
      });
      toast.success('SLA policy saved');
      loadAll();
    } catch (err) {
      toast.error(err.message || 'Failed to save SLA policy');
    }
  };

  const handleAddCanned = async (e) => {
    e.preventDefault();
    try {
      await adminApi.createCannedResponse(cannedForm);
      toast.success('Canned response added');
      setCannedForm({ title: '', body: '' });
      loadAll();
    } catch (err) {
      toast.error(err.message || 'Failed to add canned response');
    }
  };

  const handleDeleteCanned = async (id) => {
    try {
      await adminApi.deleteCannedResponse(id);
      toast.success('Canned response deleted');
      setCannedResponses((prev) => prev.filter((c) => c._id !== id));
    } catch (err) {
      toast.error(err.message || 'Failed to delete');
    }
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
      <div>
        <h1 className="text-2xl font-bold tracking-tight">System Settings</h1>
        <p className="text-sm text-muted-foreground">
          Configure platform defaults, SLA policies, and canned responses.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b pb-2">
        <Button
          variant={tab === 'general' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => setTab('general')}
        >
          <Settings className="mr-1.5 h-4 w-4" />
          General
        </Button>
        <Button
          variant={tab === 'sla' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => setTab('sla')}
        >
          <ShieldCheck className="mr-1.5 h-4 w-4" />
          SLA Policies
        </Button>
        <Button
          variant={tab === 'canned' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => setTab('canned')}
        >
          <MessageSquareText className="mr-1.5 h-4 w-4" />
          Canned Responses
        </Button>
      </div>

      {tab === 'general' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Platform Configuration</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveSettings} className="max-w-lg space-y-4">
              <div className="space-y-1.5">
                <Label>Company / Platform Name</Label>
                <Input
                  value={settingsMap.company_name || ''}
                  onChange={(e) =>
                    setSettingsMap({
                      ...settingsMap,
                      company_name: e.target.value,
                    })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Support Contact Email</Label>
                <Input
                  type="email"
                  value={settingsMap.support_email || ''}
                  onChange={(e) =>
                    setSettingsMap({
                      ...settingsMap,
                      support_email: e.target.value,
                    })
                  }
                />
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={Boolean(settingsMap.auto_assign_enabled)}
                  onChange={(e) =>
                    setSettingsMap({
                      ...settingsMap,
                      auto_assign_enabled: e.target.checked,
                    })
                  }
                />
                Enable automated workflow rules on new tickets
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={Boolean(settingsMap.ai_auto_triage)}
                  onChange={(e) =>
                    setSettingsMap({
                      ...settingsMap,
                      ai_auto_triage: e.target.checked,
                    })
                  }
                />
                Enable AI auto-triage recommendations
              </label>
              <Button type="submit">
                <Save className="mr-2 h-4 w-4" />
                Save Settings
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {tab === 'sla' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Create / Update SLA Policy
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={handleSaveSla}
                className="grid items-end gap-4 sm:grid-cols-4"
              >
                <div className="space-y-1.5">
                  <Label>Policy Name</Label>
                  <Input
                    required
                    value={slaForm.name}
                    onChange={(e) =>
                      setSlaForm({ ...slaForm, name: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Priority</Label>
                  <select
                    value={slaForm.priority}
                    onChange={(e) =>
                      setSlaForm({ ...slaForm, priority: e.target.value })
                    }
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    {Object.values(TICKET_PRIORITY).map((p) => (
                      <option key={p} value={p}>
                        {formatLabel(p)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label>Resolution Target (min)</Label>
                  <Input
                    type="number"
                    min={1}
                    value={slaForm.resolutionTime}
                    onChange={(e) =>
                      setSlaForm({ ...slaForm, resolutionTime: e.target.value })
                    }
                  />
                </div>
                <Button type="submit">Save SLA Policy</Button>
              </form>
            </CardContent>
          </Card>

          <div className="grid gap-4 sm:grid-cols-2">
            {slaPolicies.map((pol) => (
              <Card key={pol._id}>
                <CardContent className="p-4">
                  <h3 className="font-semibold">{pol.name}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Priority: {formatLabel(pol.priority)} · Response:{' '}
                    {pol.responseTime}m · Resolution: {pol.resolutionTime}m
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {tab === 'canned' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">New Canned Response</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAddCanned} className="space-y-3">
                <Input
                  required
                  placeholder="Template title (e.g. Refund Confirmation)"
                  value={cannedForm.title}
                  onChange={(e) =>
                    setCannedForm({ ...cannedForm, title: e.target.value })
                  }
                />
                <textarea
                  required
                  rows={3}
                  placeholder="Response template body..."
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={cannedForm.body}
                  onChange={(e) =>
                    setCannedForm({ ...cannedForm, body: e.target.value })
                  }
                />
                <Button type="submit">
                  <Plus className="mr-2 h-4 w-4" />
                  Add Template
                </Button>
              </form>
            </CardContent>
          </Card>

          <div className="grid gap-4">
            {cannedResponses.map((item) => (
              <Card key={item._id}>
                <CardContent className="flex items-start justify-between gap-4 p-4">
                  <div>
                    <h3 className="font-semibold">{item.title}</h3>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">
                      {item.body}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-destructive"
                    onClick={() => handleDeleteCanned(item._id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
