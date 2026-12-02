/**
 * ContactInquiry Model & Public Contact Route
 * Persists landing-page contact form submissions in MongoDB.
 */

const express = require('express');
const Joi = require('joi');
const mongoose = require('mongoose');
const { authLimiter } = require('../middleware/rateLimiter');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

const contactInquirySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, trim: true, lowercase: true },
    subject: { type: String, required: true, trim: true, maxlength: 200 },
    message: { type: String, required: true, trim: true, maxlength: 3000 },
    ip: { type: String, default: '' },
  },
  { timestamps: true, collection: 'contactInquiries' }
);

const ContactInquiry = mongoose.model('ContactInquiry', contactInquirySchema);

const contactValidationSchema = Joi.object({
  name: Joi.string().trim().min(2).max(120).required(),
  email: Joi.string().email().lowercase().trim().required(),
  subject: Joi.string().trim().min(3).max(200).required(),
  message: Joi.string().trim().min(10).max(3000).required(),
});

const router = express.Router();

router.post(
  '/',
  authLimiter,
  asyncHandler(async (req, res) => {
    const { error, value } = contactValidationSchema.validate(req.body);
    if (error) {
      throw ApiError.badRequest(error.details.map((d) => d.message).join(', '));
    }

    const inquiry = await ContactInquiry.create({
      ...value,
      ip: req.ip || req.socket?.remoteAddress || '',
    });

    return ApiResponse.created(
      res,
      { inquiryId: inquiry._id },
      'Thank you! Your message has been received by our support team.'
    );
  })
);

module.exports = router;
