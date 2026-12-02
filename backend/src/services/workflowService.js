/**
 * Workflow Service
 * CRUD and execution engine for automated ticket workflow rules.
 */

const WorkflowRule = require('../models/WorkflowRule');
const ActivityLog = require('../models/ActivityLog');
const ApiError = require('../utils/ApiError');

const workflowService = {
  async getWorkflows() {
    return WorkflowRule.find()
      .populate('conditions.category', 'name')
      .populate('actions.assignAgent', 'name email')
      .sort({ priority: 1, createdAt: -1 });
  },

  async createWorkflow(data) {
    const payload = { ...data };
    if (payload.conditions && !payload.conditions.category) {
      payload.conditions.category = null;
    }
    if (payload.actions && !payload.actions.assignAgent) {
      payload.actions.assignAgent = null;
    }
    const rule = await WorkflowRule.create(payload);
    return WorkflowRule.findById(rule._id)
      .populate('conditions.category', 'name')
      .populate('actions.assignAgent', 'name email');
  },

  async updateWorkflow(id, data) {
    const rule = await WorkflowRule.findById(id);
    if (!rule) throw ApiError.notFound('Workflow rule not found.');

    Object.assign(rule, data);
    if (rule.conditions && !rule.conditions.category) {
      rule.conditions.category = null;
    }
    if (rule.actions && !rule.actions.assignAgent) {
      rule.actions.assignAgent = null;
    }

    await rule.save();
    return WorkflowRule.findById(rule._id)
      .populate('conditions.category', 'name')
      .populate('actions.assignAgent', 'name email');
  },

  async toggleWorkflow(id) {
    const rule = await WorkflowRule.findById(id);
    if (!rule) throw ApiError.notFound('Workflow rule not found.');
    rule.isActive = !rule.isActive;
    await rule.save();
    return rule;
  },

  async deleteWorkflow(id) {
    const rule = await WorkflowRule.findByIdAndDelete(id);
    if (!rule) throw ApiError.notFound('Workflow rule not found.');
  },

  /**
   * Execute matching active workflow rules for a ticket event.
   * Mutates and saves the ticket if any rules match.
   */
  async executeWorkflows(trigger, ticket) {
    const rules = await WorkflowRule.find({ trigger, isActive: true }).sort({
      priority: 1,
    });

    let modified = false;
    const text = `${ticket.subject} ${ticket.description}`.toLowerCase();

    for (const rule of rules) {
      const cond = rule.conditions || {};
      if (cond.priority && ticket.priority !== cond.priority) continue;
      if (
        cond.category &&
        ticket.category?.toString() !== cond.category.toString()
      ) {
        continue;
      }
      if (cond.keyword && !text.includes(cond.keyword.toLowerCase())) continue;

      const act = rule.actions || {};
      if (act.assignAgent && !ticket.assignedAgent) {
        ticket.assignedAgent = act.assignAgent;
        modified = true;
      }
      if (act.setPriority) {
        ticket.priority = act.setPriority;
        modified = true;
      }
      if (act.setStatus) {
        ticket.status = act.setStatus;
        modified = true;
      }
      if (act.addTag && !ticket.tags.includes(act.addTag)) {
        ticket.tags.push(act.addTag);
        modified = true;
      }
    }

    if (modified) {
      await ticket.save();
    }

    return ticket;
  },

  /**
   * Fetch recent workflow, status transition, and SLA breach activity logs.
   */
  async getWorkflowLogs() {
    return ActivityLog.find({
      action: {
        $in: [
          'status_changed',
          'ticket_assigned',
          'ticket_escalated',
          'sla_breached',
          'sla_auto_escalated',
          'ticket_reopened',
          'ticket_closed',
        ],
      },
    })
      .populate('ticket', 'ticketId subject status priority')
      .populate('performedBy', 'name role')
      .sort({ createdAt: -1 })
      .limit(40)
      .lean();
  },
};

module.exports = workflowService;
