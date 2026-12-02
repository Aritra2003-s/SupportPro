import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { Navigate, Outlet } from 'react-router-dom';
import useAuth from '@/hooks/useAuth';
import { getMe } from '@/features/auth/authSlice';
import Loader from '@/components/common/Loader';
import { ROLE_DASHBOARD_MAP } from '@/utils/constants';

export default function GuestRoute() {
  const dispatch = useDispatch();
  const { user, token, isAuthenticated, isLoading } = useAuth();

  useEffect(() => {
    if (token && !user) {
      dispatch(getMe());
    }
  }, [token, user, dispatch]);

  if (token && (isLoading || !user)) {
    return <Loader fullPage />;
  }

  if ((isAuthenticated || token) && user) {
    const redirectPath = ROLE_DASHBOARD_MAP[user.role] || '/customer/dashboard';
    return <Navigate to={redirectPath} replace />;
  }

  return <Outlet />;
}
