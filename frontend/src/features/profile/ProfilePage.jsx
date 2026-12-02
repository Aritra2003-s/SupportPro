import { useState } from 'react';
import { useDispatch } from 'react-redux';
import toast from 'react-hot-toast';
import { User, Lock, Save, Shield, Calendar, Clock } from 'lucide-react';
import useAuth from '@/hooks/useAuth';
import { updateProfile, changePassword } from '@/features/auth/authSlice';
import { ROLES } from '@/utils/constants';
import { formatDate, formatRelativeTime, getInitials } from '@/utils/formatters';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function ProfilePage() {
  const dispatch = useDispatch();
  const { user, isLoading } = useAuth();

  const [profile, setProfile] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    avatar: user?.avatar || '',
    department: user?.department || '',
  });
  const isStaff = user?.role === ROLES.ADMIN || user?.role === ROLES.AGENT;

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: '',
  });

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        name: profile.name.trim(),
        phone: profile.phone.trim(),
        avatar: profile.avatar.trim() || null,
      };
      if (isStaff) {
        payload.department = profile.department.trim();
      }
      await dispatch(updateProfile(payload)).unwrap();
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err || 'Failed to update profile');
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (passwords.newPassword !== passwords.confirmNewPassword) {
      toast.error('New passwords do not match');
      return;
    }
    try {
      await dispatch(changePassword(passwords)).unwrap();
      toast.success('Password changed');
      setPasswords({
        currentPassword: '',
        newPassword: '',
        confirmNewPassword: '',
      });
    } catch (err) {
      toast.error(err || 'Failed to change password');
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">My Profile</h1>
        <p className="text-sm text-muted-foreground">
          Manage your personal details, role information, and account security.
        </p>
      </div>

      {/* Account Overview Card */}
      <Card className="border-border bg-card shadow-sm">
        <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-4">
            <Avatar className="h-14 w-14 border border-[#8B5CF6]/40">
              {user?.avatar && <AvatarImage src={user.avatar} alt={user?.name} />}
              <AvatarFallback className="bg-[#8B5CF6]/20 text-base font-bold text-[#8B5CF6]">
                {getInitials(user?.name)}
              </AvatarFallback>
            </Avatar>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-semibold text-foreground">
                  {user?.name || 'Support User'}
                </h2>
                <Badge className="bg-[#8B5CF6]/15 text-[#8B5CF6] hover:bg-[#8B5CF6]/20">
                  <Shield className="mr-1 h-3 w-3" />
                  {user?.role || 'USER'}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">{user?.email}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-[#22D3EE]" />
              Joined {user?.createdAt ? formatDate(user.createdAt) : '—'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-[#34D399]" />
              Last login{' '}
              {user?.lastLogin ? formatRelativeTime(user.lastLogin) : 'Active now'}
            </span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <User className="h-4 w-4 text-primary" />
            Profile Information
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleProfileSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Full Name</Label>
                <Input
                  required
                  value={profile.name}
                  onChange={(e) =>
                    setProfile({ ...profile, name: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Email Address</Label>
                <Input disabled value={user?.email || ''} />
              </div>
              <div className="space-y-1.5">
                <Label>Phone</Label>
                <Input
                  value={profile.phone}
                  onChange={(e) =>
                    setProfile({ ...profile, phone: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Avatar URL (optional)</Label>
                <Input
                  type="url"
                  placeholder="https://..."
                  value={profile.avatar}
                  onChange={(e) =>
                    setProfile({ ...profile, avatar: e.target.value })
                  }
                />
              </div>
              {isStaff && (
                <div className="space-y-1.5">
                  <Label>Department</Label>
                  <Input
                    value={profile.department}
                    onChange={(e) =>
                      setProfile({ ...profile, department: e.target.value })
                    }
                  />
                </div>
              )}
            </div>
            <Button type="submit" disabled={isLoading}>
              <Save className="mr-2 h-4 w-4" />
              Save Changes
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Lock className="h-4 w-4 text-primary" />
            Change Password
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handlePasswordSubmit}
            className="max-w-md space-y-4"
          >
            <div className="space-y-1.5">
              <Label>Current Password</Label>
              <Input
                required
                type="password"
                value={passwords.currentPassword}
                onChange={(e) =>
                  setPasswords({
                    ...passwords,
                    currentPassword: e.target.value,
                  })
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label>New Password</Label>
              <Input
                required
                type="password"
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
                required
                type="password"
                minLength={8}
                value={passwords.confirmNewPassword}
                onChange={(e) =>
                  setPasswords({
                    ...passwords,
                    confirmNewPassword: e.target.value,
                  })
                }
              />
            </div>
            <Button type="submit" variant="outline" disabled={isLoading}>
              Update Password
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
