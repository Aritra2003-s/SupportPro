/**
 * Auth Routes
 * Maps /api/v1/auth endpoints with validation, rate limiting, and JWT auth.
 */

const express = require('express');
const router = express.Router();

const authController = require('../controllers/authController');
const authenticate = require('../middleware/authenticate');
const validate = require('../middleware/validate');
const { authLimiter } = require('../middleware/rateLimiter');
const {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
  updateProfileSchema,
} = require('../validators/authValidator');

// Public routes (rate limited)
router.post(
  '/register',
  authLimiter,
  validate(registerSchema),
  authController.register
);
router.post('/login', authLimiter, validate(loginSchema), authController.login);
router.post('/refresh-token', authController.refreshToken);
router.post('/refresh', authController.refreshToken);
router.post(
  '/forgot-password',
  authLimiter,
  validate(forgotPasswordSchema),
  authController.forgotPassword
);
router.post(
  '/reset-password/:token',
  validate(resetPasswordSchema),
  authController.resetPassword
);
router.get('/verify-email/:token', authController.verifyEmail);
router.post(
  '/resend-verification',
  authLimiter,
  validate(forgotPasswordSchema),
  authController.resendVerification
);

// Protected routes
router.use(authenticate);
router.post('/logout', authController.logout);
router.post('/logout-all', authController.logoutAll);
router.get('/sessions', authController.getSessions);
router.delete('/sessions/:sessionId', authController.revokeSession);
router.get('/me', authController.getMe);
router.put(
  '/update-profile',
  validate(updateProfileSchema),
  authController.updateProfile
);
router.put(
  '/change-password',
  validate(changePasswordSchema),
  authController.changePassword
);

module.exports = router;
