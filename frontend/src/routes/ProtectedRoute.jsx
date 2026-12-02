import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { Navigate, Outlet } from 'react-router-dom';
import useAuth from '@/hooks/useAuth';
import { getMe } from '@/features/auth/authSlice';
import Loader from '@/components/common/Loader';
import { ROLE_DASHBOARD_MAP } from '@/utils/constants';

export default function ProtectedRoute({ allowedRoles }) {
  const dispatch = useDispatch();
  const { user, token, isAuthenticated, isLoading } = useAuth();

  useEffect(() => {
    if (token && !user) {
      dispatch(getMe());
    }
  }, [token, user, dispatch]);

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (isLoading || (token && !user)) {
    return <Loader fullPage />;
  }

  if (!isAuthenticated && !user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    const redirectPath = ROLE_DASHBOARD_MAP[user.role] || '/login';
    return <Navigate to={redirectPath} replace />;
  }

  return <Outlet />;
}
