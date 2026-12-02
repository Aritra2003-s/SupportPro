import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import toast from 'react-hot-toast';
import {
  Save,
  Bell,
  Lock,
  Shield,
  Trash2,
  LogOut,
  Palette,
  Sun,
  Moon,
  UserCog,
  User,
  Info,
} from 'lucide-react';
import * as authApi from '@/api/authApi';
import * as adminApi from '@/api/adminApi';
import useAuth from '@/hooks/useAuth';
import { useTheme } from '@/providers/ThemeProvider';
import { updateProfile } from '@/features/auth/authSlice';
import { ROLES } from '@/utils/constants';
import { formatDate, formatDateTime, formatRelativeTime } from '@/utils/formatters';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function AccountSettingsPage() {
  const dispatch = useDispatch();
  const { user, isLoading } = useAuth();
  const { theme, setTheme } = useTheme();
  const isAgent = user?.role === ROLES.AGENT;

  const [personal, setPersonal] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
  });
  const [savingPersonal, setSavingPersonal] = useState(false);

  const [availability, setAvailability] = useState(
    user?.agentAvailability || 'available'
  );
  const [savingAvailability, setSavingAvailability] = useState(false);

  const [emailNotif, setEmailNotif] = useState(
    user?.preferences?.notifications?.email ?? true
  );
  const [inAppNotif, setInAppNotif] = useState(
    user?.preferences?.notifications?.inApp ?? true
  );

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [changingPassword, setChangingPassword] = useState(false);

  const [sessions, setSessions] = useState([]);
  const [loadingSessions, setLoadingSessions] = useState(true);

  const loadSessions = async () => {
    setLoadingSessions(true);
    try {
      const res = await authApi.getSessions();
      setSessions(res.data?.data?.sessions || []);
    } catch {
      setSessions([]);
    } finally {
      setLoadingSessions(false);
    }
  };

  useEffect(() => {
    loadSessions();
  }, []);

  const handlePersonalSave = async (e) => {
    e.preventDefault();
    if (!personal.name.trim()) {
      toast.error('Full name is required');
      return;
    }
    setSavingPersonal(true);
    try {
      await dispatch(
        updateProfile({
          name: personal.name.trim(),
          phone: personal.phone.trim(),
        })
      ).unwrap();
      toast.success('Personal information updated');
    } catch (err) {
      toast.error(err || 'Failed to update personal information');
    } finally {
      setSavingPersonal(false);
    }
  };

  const handleThemeChange = async (nextTheme) => {
    setTheme(nextTheme);
    try {
      await dispatch(
        updateProfile({
          preferences: {
            notifications: {
              email: emailNotif,
              inApp: inAppNotif,
            },
            theme: nextTheme,
          },
        })
      ).unwrap();
      toast.success(`Theme saved (${nextTheme})`);
    } catch {
      // Local theme still applied
    }
  };

  const handleAvailabilityChange = async (nextStatus) => {
    if (!user?._id || !isAgent) return;
    setSavingAvailability(true);
    try {
      await adminApi.updateAgentAvailability(user._id, nextStatus);
      setAvailability(nextStatus);
      toast.success(`Availability updated to ${nextStatus}`);
    } catch (err) {
      toast.error(err.message || 'Failed to update availability');
    } finally {
      setSavingAvailability(false);
    }
  };

  const handleSavePrefs = async (e) => {
    e.preventDefault();
    try {
      await dispatch(
        updateProfile({
          preferences: {
            notifications: {
              email: emailNotif,
              inApp: inAppNotif,
            },
            theme,
          },
        })
      ).unwrap();
      toast.success('Notification preferences saved');
    } catch (err) {
      toast.error(err || 'Failed to save preferences');
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passwords.newPassword !== passwords.confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }
    setChangingPassword(true);
    try {
      await authApi.changePassword({
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      toast.success('Password updated successfully');
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(err.message || 'Failed to change password');
    } finally {
      setChangingPassword(false);
    }
  };

  const handleRevokeSession = async (sessionId) => {
    try {
      await authApi.revokeSession(sessionId);
      toast.success('Session revoked');
      setSessions((prev) => prev.filter((s) => s._id !== sessionId));
    } catch (err) {
      toast.error(err.message || 'Failed to revoke session');
    }
  };

  const handleLogoutAll = async () => {
    if (!window.confirm('Sign out of all active sessions on other devices?')) return;
    try {
      await authApi.logoutAll();
      toast.success('All sessions signed out');
      loadSessions();
    } catch (err) {
      toast.error(err.message || 'Failed to sign out sessions');
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Account Settings
        </h1>
        <p className="text-sm text-muted-foreground">
          Manage your personal information, password, notifications, theme preferences, and account details.
        </p>
      </div>

      {/* 1. Personal Information */}
      <Card className="rounded-xl border-border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <User className="h-4 w-4 text-[#22D3EE]" />
            Personal Information
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handlePersonalSave} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Full Name</Label>
                <Input
                  required
                  minLength={2}
                  value={personal.name}
                  onChange={(e) =>
                    setPersonal({ ...personal, name: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Email Address</Label>
                <Input disabled value={user?.email || ''} />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Phone Number</Label>
                <Input
                  value={personal.phone}
                  placeholder="Optional phone number"
                  onChange={(e) =>
                    setPersonal({ ...personal, phone: e.target.value })
                  }
                />
              </div>
            </div>
            <Button type="submit" disabled={savingPersonal}>
              <Save className="mr-2 h-4 w-4" />
              {savingPersonal ? 'Saving...' : 'Save Personal Info'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* 2. Password & Security */}
      <Card className="rounded-xl border-border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Lock className="h-4 w-4 text-[#8B5CF6]" />
            Password & Security
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleChangePassword} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Current Password</Label>
              <Input
                type="password"
                required
                value={passwords.currentPassword}
                onChange={(e) =>
                  setPasswords({ ...passwords, currentPassword: e.target.value })
                }
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>New Password</Label>
                <Input
                  type="password"
                  required
                  minLength={8}
                  value={passwords.newPassword}
                  onChange={(e) =>
                    setPasswords({ ...passwords, newPassword: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Confirm New Password</Label>
                <Input
                  type="password"
                  required
                  minLength={8}
                  value={passwords.confirmPassword}
                  onChange={(e) =>
                    setPasswords({ ...passwords, confirmPassword: e.target.value })
                  }
                />
              </div>
            </div>
            <Button type="submit" variant="outline" disabled={changingPassword}>
              {changingPassword ? 'Updating...' : 'Update Password'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* 3. Notification Preferences */}
      <Card className="rounded-xl border-border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Bell className="h-4 w-4 text-[#22D3EE]" />
            Notification Preferences
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSavePrefs} className="space-y-4">
            <label className="flex items-center gap-3 text-sm text-foreground">
              <input
                type="checkbox"
                checked={emailNotif}
                onChange={(e) => setEmailNotif(e.target.checked)}
                className="h-4 w-4 rounded border-border accent-[#8B5CF6]"
              />
              <span>Receive email updates when support replies to my tickets</span>
            </label>

            <label className="flex items-center gap-3 text-sm text-foreground">
              <input
                type="checkbox"
                checked={inAppNotif}
                onChange={(e) => setInAppNotif(e.target.checked)}
                className="h-4 w-4 rounded border-border accent-[#8B5CF6]"
              />
              <span>Receive real-time in-app notifications</span>
            </label>

            <Button type="submit" disabled={isLoading}>
              <Save className="mr-2 h-4 w-4" />
              Save Preferences
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* 4. Theme & Availability Preferences */}
      <Card className="rounded-xl border-border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Palette className="h-4 w-4 text-[#8B5CF6]" />
            Theme Preferences
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-foreground">Interface Theme</p>
              <p className="text-xs text-muted-foreground">
                Switch between Midnight Dark and Light appearance.
              </p>
            </div>
            <div className="inline-flex rounded-lg border border-border bg-background p-1">
              <button
                type="button"
                onClick={() => handleThemeChange('dark')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  theme === 'dark'
                    ? 'bg-[#8B5CF6] text-white'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Moon className="h-3.5 w-3.5" />
                Dark
              </button>
              <button
                type="button"
                onClick={() => handleThemeChange('light')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  theme === 'light'
                    ? 'bg-[#8B5CF6] text-white'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
                Light
              </button>
            </div>
          </div>

          {isAgent && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              <div>
                <p className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                  <UserCog className="h-4 w-4 text-[#22D3EE]" />
                  Agent Availability Status
                </p>
                <p className="text-xs text-muted-foreground">
                  Control whether you are available for new ticket assignments.
                </p>
              </div>
              <div className="inline-flex rounded-lg border border-border bg-background p-1">
                {['available', 'busy', 'offline'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    disabled={savingAvailability}
                    onClick={() => handleAvailabilityChange(st)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                      availability === st
                        ? 'bg-[#22D3EE] text-[#080D1B]'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 5. Account Information */}
      <Card className="rounded-xl border-border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Info className="h-4 w-4 text-[#22D3EE]" />
            Account Information
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 text-sm sm:grid-cols-2">
          <div className="rounded-lg border border-border bg-background/50 p-3">
            <p className="text-xs text-muted-foreground">Account Role</p>
            <p className="mt-0.5 font-semibold text-foreground">
              {user?.role || 'CUSTOMER'}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-background/50 p-3">
            <p className="text-xs text-muted-foreground">Account Status</p>
            <p className="mt-0.5 font-semibold text-[#34D399]">
              {user?.isActive === false ? 'Inactive' : 'Active'}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-background/50 p-3">
            <p className="text-xs text-muted-foreground">Account Created</p>
            <p className="mt-0.5 font-medium text-foreground">
              {user?.createdAt ? formatDate(user.createdAt) : '—'}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-background/50 p-3">
            <p className="text-xs text-muted-foreground">Last Login</p>
            <p className="mt-0.5 font-medium text-foreground">
              {user?.lastLogin ? formatRelativeTime(user.lastLogin) : 'Active now'}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Active Sessions */}
      <Card className="rounded-xl border-border bg-card shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <Shield className="h-4 w-4 text-[#34D399]" />
            Active Sessions
          </CardTitle>
          <Button variant="outline" size="sm" onClick={handleLogoutAll}>
            <LogOut className="mr-1.5 h-3.5 w-3.5" />
            Sign Out All
          </Button>
        </CardHeader>
        <CardContent>
          {loadingSessions ? (
            <p className="text-sm text-muted-foreground">Loading sessions...</p>
          ) : sessions.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No active refresh sessions recorded.
            </p>
          ) : (
            <div className="space-y-2 text-xs">
              {sessions.map((s) => (
                <div
                  key={s._id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-3"
                >
                  <div>
                    <p className="font-medium text-foreground">
                      {s.userAgent || 'Browser Session'}
                    </p>
                    <p className="text-muted-foreground">
                      IP: {s.ip} · Last active: {formatDateTime(s.updatedAt)}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-destructive"
                    onClick={() => handleRevokeSession(s._id)}
                  >
                    <Trash2 className="mr-1 h-3.5 w-3.5" />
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
