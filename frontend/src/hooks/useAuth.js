import { useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  loginUser,
  registerUser,
  logoutUser,
  clearError,
  selectAuth,
} from '@/features/auth/authSlice';

export default function useAuth() {
  const dispatch = useDispatch();
  const { user, token, isAuthenticated, isLoading, error } =
    useSelector(selectAuth);

  const login = useCallback(
    (credentials) => dispatch(loginUser(credentials)).unwrap(),
    [dispatch]
  );

  const register = useCallback(
    (userData) => dispatch(registerUser(userData)).unwrap(),
    [dispatch]
  );

  const logout = useCallback(() => dispatch(logoutUser()).unwrap(), [dispatch]);

  const resetError = useCallback(() => dispatch(clearError()), [dispatch]);

  return {
    user,
    token,
    isAuthenticated,
    isLoading,
    error,
    login,
    register,
    logout,
    resetError,
  };
}
