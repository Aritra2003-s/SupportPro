import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { Mail, ArrowLeft, ArrowRight, Loader2 } from 'lucide-react';
import useAuth from '@/hooks/useAuth';
import { ROLES, ROLE_DASHBOARD_MAP } from '@/utils/constants';
import PasswordInput from './PasswordInput';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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

export default function LoginForm({
  role,
  icon: Icon,
  heading,
  subtitle,
  submitLabel,
}) {
  const navigate = useNavigate();
  const { login, isLoading } = useAuth();
  const [rememberMe, setRememberMe] = useState(true);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values) => {
    try {
      const response = await login({ ...values, role });
      const user = response.user || response.data?.user;
      toast.success(`Welcome back, ${user?.name || 'User'}!`);
      const redirectPath = ROLE_DASHBOARD_MAP[user?.role] || '/customer/dashboard';
      navigate(redirectPath, { replace: true });
    } catch (err) {
      toast.error(err || 'Invalid email or password');
    }
  };

  return (
    <Card className="w-full max-w-md rounded-xl border-border bg-card shadow-2xl">
      <CardHeader className="space-y-2 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[#8B5CF6]/30 bg-[#8B5CF6]/15 text-[#8B5CF6]">
          <Icon className="h-6 w-6" />
        </div>
        <span className="mx-auto inline-flex rounded-full border border-[#22D3EE]/30 bg-[#22D3EE]/10 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[#22D3EE]">
          {role} PORTAL
        </span>
        <CardTitle className="text-2xl font-bold tracking-tight text-foreground">
          {heading}
        </CardTitle>
        <CardDescription>{subtitle}</CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email">Email Address</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                id="email"
                type="email"
                placeholder="you@company.com"
                className="h-10 pl-9"
                {...register('email')}
              />
            </div>
            {errors.email && (
              <p className="text-xs text-destructive">{errors.email.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password">Password</Label>
            <PasswordInput id="password" {...register('password')} />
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
                className="rounded border-input text-[#5146E5]"
              />
              Remember me
            </label>
            <Link
              to="/forgot-password"
              className="font-medium text-[#22D3EE] hover:underline"
            >
              Forgot Password?
            </Link>
          </div>

          <Button
            type="submit"
            className="h-10 w-full bg-[#8B5CF6] text-white hover:bg-[#7C3AED]"
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Signing in...
              </>
            ) : (
              <>
                {submitLabel}
                <ArrowRight className="ml-2 h-4 w-4" />
              </>
            )}
          </Button>
        </form>
      </CardContent>

      <CardFooter className="flex flex-col space-y-3 border-t pt-4">
        {role === ROLES.CUSTOMER && (
          <p className="text-center text-xs text-muted-foreground">
            Don&apos;t have an account?{' '}
            <Link
              to="/register"
              className="font-semibold text-[#5146E5] hover:underline dark:text-[#6D5CE7]"
            >
              Create one
            </Link>
          </p>
        )}

        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to role selection
        </Link>
      </CardFooter>
    </Card>
  );
}
