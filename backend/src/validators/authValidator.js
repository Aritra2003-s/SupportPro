/**
 * Auth Validation Schemas (Joi)
 * Defines request-body validation for all authentication endpoints.
 */

const Joi = require('joi');

// Reusable password pattern: min 8 chars, uppercase, lowercase, number, special char
const passwordPattern =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#^()_\-+=])[A-Za-z\d@$!%*?&#^()_\-+=]{8,}$/;
const passwordMessage =
  'Password must be at least 8 characters and include uppercase, lowercase, number, and special character';

/** POST /register */
const registerSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).required().messages({
    'string.empty': 'Name is required',
    'string.min': 'Name must be at least 2 characters',
    'string.max': 'Name cannot exceed 100 characters',
    'any.required': 'Name is required',
  }),
  email: Joi.string().email().lowercase().trim().required().messages({
    'string.email': 'Please provide a valid email address',
    'any.required': 'Email is required',
  }),
  password: Joi.string().pattern(passwordPattern).required().messages({
    'string.pattern.base': passwordMessage,
    'any.required': 'Password is required',
  }),
  phone: Joi.string().trim().allow('', null).optional(),
});

/** POST /login */
const loginSchema = Joi.object({
  email: Joi.string().email().lowercase().trim().required().messages({
    'string.email': 'Please provide a valid email address',
    'any.required': 'Email is required',
  }),
  password: Joi.string().required().messages({
    'any.required': 'Password is required',
  }),
  role: Joi.string().valid('ADMIN', 'AGENT', 'CUSTOMER').optional(),
});

/** POST /forgot-password */
const forgotPasswordSchema = Joi.object({
  email: Joi.string().email().lowercase().trim().required().messages({
    'string.email': 'Please provide a valid email address',
    'any.required': 'Email is required',
  }),
});

/** POST /reset-password/:token */
const resetPasswordSchema = Joi.object({
  password: Joi.string().pattern(passwordPattern).required().messages({
    'string.pattern.base': passwordMessage,
    'any.required': 'Password is required',
  }),
  confirmPassword: Joi.string()
    .valid(Joi.ref('password'))
    .required()
    .messages({
      'any.only': 'Passwords do not match',
      'any.required': 'Confirm password is required',
    }),
});

/** PUT /change-password */
const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required().messages({
    'any.required': 'Current password is required',
  }),
  newPassword: Joi.string().pattern(passwordPattern).required().messages({
    'string.pattern.base': passwordMessage,
    'any.required': 'New password is required',
  }),
  confirmNewPassword: Joi.string()
    .valid(Joi.ref('newPassword'))
    .required()
    .messages({
      'any.only': 'New passwords do not match',
      'any.required': 'Confirm new password is required',
    }),
});

/** PUT /update-profile */
const updateProfileSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).optional(),
  phone: Joi.string().trim().allow('', null).optional(),
  department: Joi.string().trim().allow('', null).optional(),
  avatar: Joi.string().uri().allow('', null).optional(),
  preferences: Joi.object({
    notifications: Joi.object({
      email: Joi.boolean().optional(),
      inApp: Joi.boolean().optional(),
    }).optional(),
    theme: Joi.string().valid('light', 'dark').optional(),
  }).optional(),
});

module.exports = {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
  updateProfileSchema,
};
