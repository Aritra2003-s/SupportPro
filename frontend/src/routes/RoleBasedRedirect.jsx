import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { Navigate } from 'react-router-dom';
import useAuth from '@/hooks/useAuth';
import { getMe } from '@/features/auth/authSlice';
import { ROLE_DASHBOARD_MAP } from '@/utils/constants';
import Loader from '@/components/common/Loader';

export default function RoleBasedRedirect() {
  const dispatch = useDispatch();
  const { user, token, isLoading } = useAuth();

  useEffect(() => {
    if (token && !user) {
      dispatch(getMe());
    }
  }, [token, user, dispatch]);

  if (isLoading || (token && !user)) {
    return <Loader fullPage />;
  }

  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  return <Navigate to={ROLE_DASHBOARD_MAP[user.role] || '/login'} replace />;
}
