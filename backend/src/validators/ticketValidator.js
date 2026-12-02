/**
 * Ticket, Comment & Category Validation Schemas (Joi)
 */

const Joi = require('joi');
const {
  TICKET_STATUS,
  TICKET_PRIORITY,
  TICKET_SOURCES,
} = require('../utils/constants');

const objectIdPattern = /^[0-9a-fA-F]{24}$/;

const createTicketSchema = Joi.object({
  subject: Joi.string().trim().min(3).max(200).required().messages({
    'string.empty': 'Subject is required',
    'string.min': 'Subject must be at least 3 characters',
    'string.max': 'Subject cannot exceed 200 characters',
  }),
  description: Joi.string().trim().min(10).required().messages({
    'string.empty': 'Description is required',
    'string.min': 'Description must be at least 10 characters',
  }),
  priority: Joi.string()
    .valid(...Object.values(TICKET_PRIORITY))
    .default(TICKET_PRIORITY.MEDIUM),
  category: Joi.string().pattern(objectIdPattern).allow(null, ''),
  tags: Joi.array().items(Joi.string().trim().max(30)).max(10),
  attachments: Joi.array().items(Joi.string().pattern(objectIdPattern)).max(5),
  source: Joi.string()
    .valid(...Object.values(TICKET_SOURCES))
    .default(TICKET_SOURCES.WEB),
  customer: Joi.string().pattern(objectIdPattern).allow('', null).optional(),
  assignedAgent: Joi.string().pattern(objectIdPattern).allow('', null).optional(),
});

const updateTicketSchema = Joi.object({
  subject: Joi.string().trim().min(3).max(200),
  description: Joi.string().trim().min(10),
  priority: Joi.string().valid(...Object.values(TICKET_PRIORITY)),
  status: Joi.string().valid(...Object.values(TICKET_STATUS)),
  category: Joi.string().pattern(objectIdPattern).allow(null, ''),
  tags: Joi.array().items(Joi.string().trim().max(30)).max(10),
  assignedAgent: Joi.string().pattern(objectIdPattern).allow(null, ''),
});

const updateStatusSchema = Joi.object({
  status: Joi.string()
    .valid(...Object.values(TICKET_STATUS))
    .required()
    .messages({ 'any.required': 'Status is required' }),
});

const assignTicketSchema = Joi.object({
  assignedAgent: Joi.string()
    .pattern(objectIdPattern)
    .allow(null, '')
    .required()
    .messages({ 'any.required': 'assignedAgent is required' }),
});

const updatePrioritySchema = Joi.object({
  priority: Joi.string()
    .valid(...Object.values(TICKET_PRIORITY))
    .required()
    .messages({ 'any.required': 'Priority is required' }),
});

const satisfactionSchema = Joi.object({
  rating: Joi.number().integer().min(1).max(5).required(),
  feedback: Joi.string().trim().max(500).allow(''),
});

const createCommentSchema = Joi.object({
  body: Joi.string().trim().min(1).required().messages({
    'string.empty': 'Comment body cannot be empty',
  }),
  isInternal: Joi.boolean().default(false),
  attachments: Joi.array().items(Joi.string().pattern(objectIdPattern)).max(5),
});

const updateCommentSchema = Joi.object({
  body: Joi.string().trim().min(1).required(),
});

const categorySchema = Joi.object({
  name: Joi.string().trim().min(2).max(80).required(),
  description: Joi.string().trim().max(300).allow(''),
  parent: Joi.string().pattern(objectIdPattern).allow(null, ''),
  color: Joi.string()
    .pattern(/^#[0-9A-Fa-f]{6}$/)
    .default('#2563EB'),
  isActive: Joi.boolean().default(true),
});

const bulkStatusSchema = Joi.object({
  ticketIds: Joi.array()
    .items(Joi.string().pattern(objectIdPattern))
    .min(1)
    .required(),
  status: Joi.string()
    .valid(...Object.values(TICKET_STATUS))
    .required(),
});

const bulkAssignSchema = Joi.object({
  ticketIds: Joi.array()
    .items(Joi.string().pattern(objectIdPattern))
    .min(1)
    .required(),
  assignedAgent: Joi.string().pattern(objectIdPattern).allow(null, '').required(),
});

module.exports = {
  createTicketSchema,
  updateTicketSchema,
  updateStatusSchema,
  assignTicketSchema,
  updatePrioritySchema,
  satisfactionSchema,
  createCommentSchema,
  updateCommentSchema,
  categorySchema,
  bulkStatusSchema,
  bulkAssignSchema,
};
