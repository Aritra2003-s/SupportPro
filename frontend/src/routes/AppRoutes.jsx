import { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import AuthLayout from '@/components/auth/AuthLayout';
import ProtectedRoute from '@/routes/ProtectedRoute';
import GuestRoute from '@/routes/GuestRoute';
import Loader from '@/components/common/Loader';
import { ROLES } from '@/utils/constants';
import { AdminRoutes } from '@/panels/admin';
import { AgentRoutes } from '@/panels/agent';
import { CustomerRoutes } from '@/panels/customer';

const HomePage = lazy(() => import('@/pages/HomePage'));
const LoginSelectionPage = lazy(() => import('@/pages/auth/LoginSelectionPage'));
const AdminLoginPage = lazy(() => import('@/pages/auth/AdminLoginPage'));
const AgentLoginPage = lazy(() => import('@/pages/auth/AgentLoginPage'));
const CustomerLoginPage = lazy(() => import('@/pages/auth/CustomerLoginPage'));
const CustomerRegisterPage = lazy(() => import('@/pages/auth/CustomerRegisterPage'));
const ForgotPasswordPage = lazy(() => import('@/pages/auth/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('@/pages/auth/ResetPasswordPage'));

export default function AppRoutes() {
  return (
    <Suspense fallback={<Loader fullPage />}>
      <Routes>
        {/* Guest-Only Public Authentication Routes */}
        <Route element={<GuestRoute />}>
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<LoginSelectionPage />} />
            <Route path="/login/admin" element={<AdminLoginPage />} />
            <Route path="/login/agent" element={<AgentLoginPage />} />
            <Route path="/login/customer" element={<CustomerLoginPage />} />
            <Route path="/register" element={<CustomerRegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          </Route>
        </Route>

        {/* Password Reset Route (accessible via email token link) */}
        <Route element={<AuthLayout />}>
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
        </Route>

        {/* Role-Isolated Panels Sharing Common Auth & Backend */}
        <Route element={<ProtectedRoute />}>
          <Route element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]} />}>
            <Route path="/admin/*" element={<AdminRoutes />} />
          </Route>

          <Route element={<ProtectedRoute allowedRoles={[ROLES.AGENT]} />}>
            <Route path="/agent/*" element={<AgentRoutes />} />
          </Route>

          <Route element={<ProtectedRoute allowedRoles={[ROLES.CUSTOMER]} />}>
            <Route path="/customer/*" element={<CustomerRoutes />} />
            <Route path="/user/*" element={<CustomerRoutes />} />
          </Route>

          {/* Legacy /dashboard redirect */}
          <Route path="/dashboard/*" element={<Navigate to="/customer/dashboard" replace />} />
        </Route>

        {/* Public Landing Page */}
        <Route path="/" element={<HomePage />} />

        {/* Root & Fallback */}
        <Route
          path="*"
          element={
            <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-4 text-center">
              <h1 className="text-4xl font-bold text-blue-600">404</h1>
              <p className="mt-2 text-slate-600">Page not found</p>
            </div>
          }
        />
      </Routes>
    </Suspense>
  );
}
