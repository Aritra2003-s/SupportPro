/**
 * User Model
 * Defines the User schema with password hashing, comparison methods, and indexes.
 */

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    passwordHash: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false, // Never return password hash by default
      alias: 'password',
    },
    role: {
      type: String,
      enum: {
        values: ['ADMIN', 'AGENT', 'CUSTOMER'],
        message: 'Role must be ADMIN, AGENT, or CUSTOMER',
      },
      default: 'CUSTOMER',
      required: true,
    },
    avatar: {
      type: String,
      default: null,
    },
    phone: {
      type: String,
      default: null,
      trim: true,
    },
    department: {
      type: String,
      default: null,
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
    agentAvailability: {
      type: String,
      enum: ['available', 'busy', 'offline'],
      default: 'available',
      alias: 'availability',
    },
    maxTicketCapacity: {
      type: Number,
      default: 15,
      min: 1,
    },
    skills: [{ type: String, trim: true }],
    assignedCategories: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Category',
      },
    ],
    lastAssignedAt: {
      type: Date,
      default: null,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    verifyToken: {
      type: String,
      default: null,
    },
    resetToken: {
      type: String,
      default: null,
    },
    resetExpires: {
      type: Date,
      default: null,
    },
    lastLogin: {
      type: Date,
      default: null,
    },
    failedLoginAttempts: {
      type: Number,
      default: 0,
      select: false,
    },
    lockUntil: {
      type: Date,
      default: null,
      select: false,
    },
    preferences: {
      notifications: {
        email: { type: Boolean, default: true },
        inApp: { type: Boolean, default: true },
      },
      theme: {
        type: String,
        enum: ['light', 'dark'],
        default: 'light',
      },
    },
  },
  {
    timestamps: true,
    collection: 'users',
  }
);

// ---- Indexes ----
userSchema.index({ role: 1, isActive: 1, agentAvailability: 1 });

// ---- Pre-save Hook: Hash password ----
userSchema.pre('save', async function () {
  // Only hash the password if it has been modified (or is new)
  if (!this.isModified('passwordHash')) return;

  const salt = await bcrypt.genSalt(12);
  this.passwordHash = await bcrypt.hash(this.passwordHash, salt);
});

// ---- Instance Methods ----

/**
 * Compare a candidate password with the stored hash.
 * @param {string} candidatePassword - Plain-text password to check
 * @returns {Promise<boolean>}
 */
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

const sanitizeDoc = (_doc, ret) => {
  delete ret.passwordHash;
  delete ret.failedLoginAttempts;
  delete ret.lockUntil;
  delete ret.verifyToken;
  delete ret.resetToken;
  delete ret.resetExpires;
  return ret;
};

userSchema.set('toJSON', { transform: sanitizeDoc });
userSchema.set('toObject', { transform: sanitizeDoc });

const User = mongoose.model('User', userSchema);

module.exports = User;
