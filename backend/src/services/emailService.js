/**
 * Email Service
 * Sends transactional emails using Nodemailer.
 * In development mode, logs emails to the console instead of sending.
 */

const nodemailer = require('nodemailer');

// Create reusable transporter
const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT, 10) || 587,
    secure: false, // true for 465, false for other ports
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
};

/**
 * Generic email sender.
 * @param {object} options - { to, subject, text, html }
 */
const sendEmail = async (options) => {
  // In development, log to console instead of actually sending
  if (process.env.NODE_ENV === 'development') {
    console.log('────────────────────────────────────────');
    console.log('📧 EMAIL (dev mode — not actually sent)');
    console.log(`   To:      ${options.to}`);
    console.log(`   Subject: ${options.subject}`);
    console.log(`   Text:    ${options.text || '(see HTML)'}`);
    console.log('────────────────────────────────────────');
    return;
  }

  const transporter = createTransporter();

  const mailOptions = {
    from: `SupportPro <${process.env.FROM_EMAIL}>`,
    to: options.to,
    subject: options.subject,
    text: options.text,
    html: options.html,
  };

  await transporter.sendMail(mailOptions);
};

/**
 * Send an email verification email.
 * @param {object} user - User document
 * @param {string} token - Plain-text verification token
 */
const sendVerificationEmail = async (user, token) => {
  const verifyURL = `${process.env.CLIENT_URL}/verify-email/${token}`;

  await sendEmail({
    to: user.email,
    subject: 'SupportPro — Verify Your Email',
    text: `Hi ${user.name},\n\nPlease verify your email by clicking the link below:\n\n${verifyURL}\n\nIf you did not create an account, please ignore this email.`,
    html: `
      <h2>Welcome to SupportPro, ${user.name}!</h2>
      <p>Please verify your email by clicking the button below:</p>
      <a href="${verifyURL}" style="display:inline-block;padding:12px 24px;background:#4f46e5;color:#fff;text-decoration:none;border-radius:6px;">Verify Email</a>
      <p style="margin-top:16px;color:#666;">If you did not create an account, please ignore this email.</p>
    `,
  });
};

/**
 * Send a password-reset email.
 * @param {object} user - User document
 * @param {string} token - Plain-text reset token
 */
const sendPasswordResetEmail = async (user, token) => {
  const resetURL = `${process.env.CLIENT_URL}/reset-password/${token}`;

  await sendEmail({
    to: user.email,
    subject: 'SupportPro — Password Reset Request',
    text: `Hi ${user.name},\n\nYou requested a password reset. Click the link below to set a new password:\n\n${resetURL}\n\nThis link expires in 10 minutes.\n\nIf you did not request this, please ignore this email.`,
    html: `
      <h2>Password Reset</h2>
      <p>Hi ${user.name},</p>
      <p>You requested a password reset. Click the button below to set a new password:</p>
      <a href="${resetURL}" style="display:inline-block;padding:12px 24px;background:#4f46e5;color:#fff;text-decoration:none;border-radius:6px;">Reset Password</a>
      <p style="margin-top:16px;color:#666;">This link expires in 10 minutes.</p>
      <p style="color:#666;">If you did not request this, please ignore this email.</p>
    `,
  });
};

module.exports = {
  sendEmail,
  sendVerificationEmail,
  sendPasswordResetEmail,
};
