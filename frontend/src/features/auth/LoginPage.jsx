import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import {
  Headphones,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Loader2,
  Shield,
  UserCheck,
  Users,
  ArrowRight,
} from 'lucide-react';
import useAuth from '@/hooks/useAuth';
import { ROLES, ROLE_DASHBOARD_MAP } from '@/utils/constants';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

const ROLE_OPTIONS = [
  {
    id: ROLES.ADMIN,
    title: 'Admin',
    subtitle: 'Manage the entire support platform',
    icon: Shield,
  },
  {
    id: ROLES.AGENT,
    title: 'Agent',
    subtitle: 'Handle and resolve tickets',
    icon: UserCheck,
  },
  {
    id: ROLES.CUSTOMER,
    title: 'Customer',
    subtitle: 'Get help and track your requests',
    icon: Users,
  },
];

const DEMO_CREDENTIALS = {
  [ROLES.ADMIN]: { email: 'admin@supportpro.com', password: 'Admin@123' },
  [ROLES.AGENT]: { email: 'agent1@supportpro.com', password: 'Agent@123' },
  [ROLES.CUSTOMER]: { email: 'customer1@supportpro.com', password: 'Customer@123' },
};

export default function LoginPage() {
  const navigate = useNavigate();
  const { login, isLoading } = useAuth();
  const [selectedRole, setSelectedRole] = useState(ROLES.ADMIN);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const handleRoleSelect = (roleId) => {
    setSelectedRole(roleId);
  };

  const handleFillDemo = () => {
    const demo = DEMO_CREDENTIALS[selectedRole];
    if (!demo) return;
    setValue('email', demo.email, { shouldValidate: true });
    setValue('password', demo.password, { shouldValidate: true });
  };

  const onSubmit = async (values) => {
    try {
      const response = await login({ ...values, role: selectedRole });
      const user = response.user || response.data?.user;

      toast.success(`Welcome back, ${user?.name || 'User'}!`);

      // Always enforce backend-verified role for redirect
      const redirectPath = ROLE_DASHBOARD_MAP[user?.role] || '/user/dashboard';
      navigate(redirectPath, { replace: true });
    } catch (err) {
      toast.error(err || 'Invalid email or password');
    }
  };

  return (
    <Card className="w-full max-w-md rounded-2xl border shadow-xl">
      <CardHeader className="space-y-2 pb-4 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-[#4F46E5] dark:bg-indigo-950/60 dark:text-indigo-400">
          <Headphones className="h-6 w-6" />
        </div>
        <CardTitle className="text-2xl font-bold tracking-tight">
          Welcome to <span className="text-[#4F46E5]">SupportPro</span>
        </CardTitle>
        <CardDescription>
          Sign in to your account or create a new one
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Choose Your Role */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-foreground">
              Choose Your Role
            </p>
            <button
              type="button"
              onClick={handleFillDemo}
              className="text-[11px] font-medium text-[#4F46E5] hover:underline"
            >
              Use Demo {selectedRole.charAt(0) + selectedRole.slice(1).toLowerCase()}
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {ROLE_OPTIONS.map((roleOpt) => {
              const active = selectedRole === roleOpt.id;
              return (
                <button
                  key={roleOpt.id}
                  type="button"
                  onClick={() => handleRoleSelect(roleOpt.id)}
                  className={cn(
                    'relative flex flex-col items-center rounded-xl border p-2.5 text-center transition-all',
                    active
                      ? 'border-[#4F46E5] bg-indigo-50/70 shadow-sm dark:bg-indigo-950/40'
                      : 'border-border bg-card hover:bg-muted/40'
                  )}
                >
                  {active && (
                    <span className="absolute right-1.5 top-1.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#4F46E5]">
                      <span className="h-1.5 w-1.5 rounded-full bg-white" />
                    </span>
                  )}
                  <roleOpt.icon
                    className={cn(
                      'mb-1.5 h-5 w-5',
                      active ? 'text-[#4F46E5]' : 'text-muted-foreground'
                    )}
                  />
                  <span className="text-xs font-semibold">{roleOpt.title}</span>
                  <span className="mt-0.5 line-clamp-2 text-[10px] leading-tight text-muted-foreground">
                    {roleOpt.subtitle}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
          {/* Email */}
          <div className="space-y-1">
            <div className="relative">
              <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                id="email"
                type="email"
                placeholder="Email Address"
                className="h-10 pl-9"
                {...register('email')}
              />
            </div>
            {errors.email && (
              <p className="text-xs text-destructive">{errors.email.message}</p>
            )}
          </div>

          {/* Password */}
          <div className="space-y-1">
            <div className="relative">
              <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Password"
                className="h-10 pl-9 pr-10"
                {...register('password')}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-3 text-muted-foreground hover:text-foreground"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
            {errors.password && (
              <p className="text-xs text-destructive">
                {errors.password.message}
              </p>
            )}
          </div>

          <div className="flex items-center justify-between text-xs">
            <label className="flex cursor-pointer items-center gap-2 text-muted-foreground">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded border-input text-[#4F46E5]"
              />
              Remember me
            </label>
            <Link
              to="/forgot-password"
              className="font-medium text-[#4F46E5] hover:underline"
            >
              Forgot Password?
            </Link>
          </div>

          <Button
            type="submit"
            className="h-10 w-full bg-[#4F46E5] text-white hover:bg-indigo-700"
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Signing in...
              </>
            ) : (
              <>
                Sign In
                <ArrowRight className="ml-2 h-4 w-4" />
              </>
            )}
          </Button>
        </form>

        {/* Social Divider */}
        <div className="relative py-1">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t" />
          </div>
          <div className="relative flex justify-center text-xs">
            <span className="bg-card px-2 text-muted-foreground">
              or continue with
            </span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {['Google', 'GitHub', 'Microsoft'].map((provider) => (
            <Button
              key={provider}
              type="button"
              variant="outline"
              size="sm"
              className="text-xs font-medium"
              onClick={() =>
                toast('Sign in with your email and password, or contact your Admin for SSO.')
              }
            >
              {provider}
            </Button>
          ))}
        </div>
      </CardContent>

      <CardFooter className="justify-center pt-0">
        <p className="text-xs text-muted-foreground">
          Don&apos;t have an account?{' '}
          <Link
            to="/register"
            className="font-semibold text-[#4F46E5] hover:underline"
          >
            Sign Up
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
}
