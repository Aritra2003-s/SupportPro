/**
 * Auth Controller
 * Thin HTTP handlers delegating authentication & session logic to authService.
 * Refresh tokens are stored exclusively in HTTP-only, SameSite cookies.
 */

const authService = require('../services/authService');
const emailService = require('../services/emailService');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
};

const getRequestMeta = (req) => ({
  userAgent: req.headers['user-agent'] || 'Unknown',
  ip: req.ip || req.socket?.remoteAddress || 'Unknown',
});

const register = asyncHandler(async (req, res) => {
  const { user, verifyToken } = await authService.register(req.body);
  await emailService.sendVerificationEmail(user, verifyToken);

  return ApiResponse.created(
    res,
    { user },
    'Registration successful. Please verify your email.'
  );
});

const login = asyncHandler(async (req, res) => {
  const { email, password, role } = req.body;
  const { user, accessToken, refreshToken } = await authService.login(
    email,
    password,
    getRequestMeta(req),
    role
  );

  res.cookie('refreshToken', refreshToken, COOKIE_OPTIONS);

  return ApiResponse.success(
    res,
    { user, token: accessToken },
    'Login successful'
  );
});

const refreshToken = asyncHandler(async (req, res) => {
  const rawToken = req.cookies?.refreshToken;
  const {
    user,
    accessToken,
    refreshToken: newRefreshToken,
  } = await authService.refreshAccessToken(rawToken, getRequestMeta(req));

  res.cookie('refreshToken', newRefreshToken, COOKIE_OPTIONS);

  return ApiResponse.success(
    res,
    { user, token: accessToken },
    'Token refreshed'
  );
});

const logout = asyncHandler(async (req, res) => {
  await authService.logout(req.cookies?.refreshToken);

  res.clearCookie('refreshToken', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  });

  return ApiResponse.success(res, null, 'Logged out successfully');
});

const logoutAll = asyncHandler(async (req, res) => {
  await authService.logoutAll(req.user._id);

  res.clearCookie('refreshToken', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  });

  return ApiResponse.success(res, null, 'All sessions revoked');
});

const getSessions = asyncHandler(async (req, res) => {
  const sessions = await authService.getSessions(req.user._id);
  return ApiResponse.success(res, { sessions }, 'Active sessions retrieved');
});

const revokeSession = asyncHandler(async (req, res) => {
  await authService.revokeSession(req.user._id, req.params.sessionId);
  return ApiResponse.success(res, null, 'Session revoked');
});

const getMe = asyncHandler(async (req, res) => {
  const user = await authService.getMe(req.user._id);
  return ApiResponse.success(res, { user }, 'User profile retrieved');
});

const updateProfile = asyncHandler(async (req, res) => {
  const user = await authService.updateProfile(req.user._id, req.body);
  return ApiResponse.success(res, { user }, 'Profile updated successfully');
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  await authService.changePassword(req.user._id, currentPassword, newPassword);
  return ApiResponse.success(res, null, 'Password changed successfully');
});

const forgotPassword = asyncHandler(async (req, res) => {
  const result = await authService.forgotPassword(req.body.email);
  if (result) {
    await emailService.sendPasswordResetEmail(result.user, result.resetToken);
  }

  return ApiResponse.success(
    res,
    null,
    'If an account with that email exists, a password reset link has been sent.'
  );
});

const resetPassword = asyncHandler(async (req, res) => {
  await authService.resetPassword(req.params.token, req.body.password);
  return ApiResponse.success(
    res,
    null,
    'Password has been reset successfully. You can now log in.'
  );
});

const verifyEmail = asyncHandler(async (req, res) => {
  await authService.verifyEmail(req.params.token);
  return ApiResponse.success(res, null, 'Email verified successfully');
});

const resendVerification = asyncHandler(async (req, res) => {
  const result = await authService.resendVerification(req.body.email);
  if (result) {
    await emailService.sendVerificationEmail(result.user, result.verifyToken);
  }
  return ApiResponse.success(
    res,
    null,
    'If the account is unverified, a new verification email has been sent.'
  );
});

module.exports = {
  register,
  login,
  refreshToken,
  logout,
  logoutAll,
  getSessions,
  revokeSession,
  getMe,
  updateProfile,
  changePassword,
  forgotPassword,
  resetPassword,
  verifyEmail,
  resendVerification,
};
