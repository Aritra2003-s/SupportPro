/**
 * User, Customer & Agent Validation Schemas (Joi)
 */

const Joi = require('joi');

const createCustomerSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).required(),
  email: Joi.string().email().lowercase().trim().required(),
  password: Joi.string().min(8).required(),
  phone: Joi.string().trim().allow('', null).optional(),
  isVerified: Joi.boolean().optional(),
  isActive: Joi.boolean().optional(),
});

const updateCustomerSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).optional(),
  email: Joi.string().email().lowercase().trim().optional(),
  phone: Joi.string().trim().allow('', null).optional(),
  isVerified: Joi.boolean().optional(),
  isActive: Joi.boolean().optional(),
});

const createAgentSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).required(),
  email: Joi.string().email().lowercase().trim().required(),
  password: Joi.string().min(8).required(),
  department: Joi.string().trim().max(80).allow('', null).optional(),
  phone: Joi.string().trim().allow('', null).optional(),
  agentAvailability: Joi.string()
    .valid('available', 'busy', 'offline')
    .default('available'),
  maxTicketCapacity: Joi.number().integer().min(1).max(200).default(15),
  skills: Joi.array().items(Joi.string().trim()).optional(),
  assignedCategories: Joi.array().items(Joi.string()).optional(),
});

const updateAgentSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).optional(),
  department: Joi.string().trim().max(80).allow('', null).optional(),
  phone: Joi.string().trim().allow('', null).optional(),
  agentAvailability: Joi.string()
    .valid('available', 'busy', 'offline')
    .optional(),
  maxTicketCapacity: Joi.number().integer().min(1).max(200).optional(),
  skills: Joi.array().items(Joi.string().trim()).optional(),
  assignedCategories: Joi.array().items(Joi.string()).optional(),
  isActive: Joi.boolean().optional(),
});

const availabilitySchema = Joi.object({
  agentAvailability: Joi.string()
    .valid('available', 'busy', 'offline')
    .required(),
});

module.exports = {
  createCustomerSchema,
  updateCustomerSchema,
  createAgentSchema,
  updateAgentSchema,
  availabilitySchema,
};
