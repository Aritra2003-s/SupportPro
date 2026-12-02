/**
 * Comment Service
 * Business logic for public replies and internal agent notes on tickets.
 */

const Comment = require('../models/Comment');
const Ticket = require('../models/Ticket');
const Attachment = require('../models/Attachment');
const ActivityLog = require('../models/ActivityLog');
const User = require('../models/User');
const notificationService = require('./notificationService');
const { emitToRoom } = require('../config/socket');
const ApiError = require('../utils/ApiError');
const { ROLES } = require('../utils/constants');

const assertTicketAccess = (ticket, user) => {
  if (user.role === ROLES.ADMIN) return;
  if (
    user.role === ROLES.AGENT &&
    ticket.assignedAgent?.toString() === user._id.toString()
  ) {
    return;
  }
  if (
    user.role === ROLES.CUSTOMER &&
    ticket.customer?.toString() === user._id.toString()
  ) {
    return;
  }
  throw ApiError.forbidden('You do not have permission to access this ticket.');
};

const commentService = {
  /**
   * List comments for a ticket. Internal notes are hidden from customers.
   */
  async getCommentsByTicket(ticketId, user) {
    const ticket = await Ticket.findOne({ _id: ticketId, isDeleted: false });
    if (!ticket) {
      throw ApiError.notFound('Ticket not found.');
    }

    assertTicketAccess(ticket, user);

    const filter = { ticket: ticket._id };
    if (user.role === ROLES.CUSTOMER) {
      filter.isInternal = false;
    }

    return Comment.find(filter)
      .populate('author', 'name email role avatar')
      .populate('attachments', 'fileName fileUrl fileSize mimeType')
      .sort({ createdAt: 1 });
  },

  /**
   * Add a comment (public reply or internal note) to a ticket.
   */
  async addComment(ticketId, data, user) {
    const ticket = await Ticket.findOne({ _id: ticketId, isDeleted: false });
    if (!ticket) {
      throw ApiError.notFound('Ticket not found.');
    }

    assertTicketAccess(ticket, user);

    // Customers cannot create internal notes
    const isInternal =
      user.role === ROLES.CUSTOMER ? false : Boolean(data.isInternal);

    const comment = await Comment.create({
      ticket: ticket._id,
      author: user._id,
      body: data.body,
      isInternal,
      attachments: data.attachments || [],
    });

    if (data.attachments?.length > 0) {
      await Attachment.updateMany(
        { _id: { $in: data.attachments } },
        { $set: { ticket: ticket._id } }
      );
    }

    // Track first agent/admin public response & auto-move OPEN/REOPENED -> IN_PROGRESS
    if (
      !isInternal &&
      [ROLES.AGENT, ROLES.ADMIN].includes(user.role)
    ) {
      let changed = false;
      if (!ticket.firstResponseAt) {
        ticket.firstResponseAt = new Date();
        changed = true;
      }
      if (['OPEN', 'REOPENED'].includes(ticket.status)) {
        const prev = ticket.status;
        ticket.status = 'IN_PROGRESS';
        changed = true;
        await ActivityLog.create({
          ticket: ticket._id,
          performedBy: user._id,
          action: 'status_changed',
          changes: { status: { from: prev, to: 'IN_PROGRESS' } },
          description: `Auto-updated status from "${prev}" to "IN_PROGRESS" on agent reply`,
        });
      }
      if (changed) await ticket.save();
    }

    await ActivityLog.create({
      ticket: ticket._id,
      performedBy: user._id,
      action: isInternal ? 'internal_note_added' : 'comment_added',
      description: isInternal
        ? `${user.name} added an internal note`
        : `${user.name} added a reply`,
    });

    const populatedComment = await Comment.findById(comment._id)
      .populate('author', 'name email role avatar')
      .populate('attachments', 'fileName fileUrl fileSize mimeType');

    // Real-time message broadcast to ticket room (both message:new and comment:added)
    const messagePayload = {
      ticketId: ticket._id,
      comment: populatedComment,
    };
    emitToRoom(`ticket:${ticket._id}`, 'message:new', messagePayload);
    emitToRoom(`ticket:${ticket._id}`, 'comment:added', messagePayload);

    // Notify counterpart(s)
    if (!isInternal) {
      if (user.role === ROLES.CUSTOMER) {
        if (ticket.assignedAgent) {
          await notificationService.createAndEmit({
            userId: ticket.assignedAgent,
            type: 'comment_added',
            title: `New Reply on ${ticket.ticketId}`,
            message: `${user.name} replied to "${ticket.subject}"`,
            reference: ticket._id,
          });
        } else {
          const admins = await User.find({
            role: ROLES.ADMIN,
            isActive: true,
          }).select('_id');
          await notificationService.notifyMany(
            admins.map((a) => a._id),
            {
              type: 'comment_added',
              title: `New Reply on ${ticket.ticketId}`,
              message: `${user.name} replied to "${ticket.subject}"`,
              reference: ticket._id,
            }
          );
        }
      } else if (ticket.customer.toString() !== user._id.toString()) {
        await notificationService.createAndEmit({
          userId: ticket.customer,
          type: 'comment_added',
          title: `New Reply on ${ticket.ticketId}`,
          message: `${user.name} replied to your ticket`,
          reference: ticket._id,
        });
      }
    }

    return populatedComment;
  },

  /**
   * Edit a comment (author only).
   */
  async updateComment(commentId, body, user) {
    const comment = await Comment.findById(commentId);
    if (!comment) {
      throw ApiError.notFound('Comment not found.');
    }

    if (comment.author.toString() !== user._id.toString()) {
      throw ApiError.forbidden('You can only edit your own comments.');
    }

    comment.body = body;
    await comment.save();

    const populatedComment = await Comment.findById(comment._id)
      .populate('author', 'name email role avatar')
      .populate('attachments', 'fileName fileUrl fileSize mimeType');

    // Real-time message broadcast to ticket room (both message:new and comment:added)
    const messagePayload = {
      ticketId: ticket._id,
      comment: populatedComment,
    };
    emitToRoom(`ticket:${ticket._id}`, 'message:new', messagePayload);
    emitToRoom(`ticket:${ticket._id}`, 'comment:added', messagePayload);

    // Notify counterpart(s)
    if (!isInternal) {
      if (user.role === ROLES.CUSTOMER) {
        if (ticket.assignedAgent) {
          await notificationService.createAndEmit({
            userId: ticket.assignedAgent,
            type: 'comment_added',
            title: `New Reply on ${ticket.ticketId}`,
            message: `${user.name} replied to "${ticket.subject}"`,
            reference: ticket._id,
          });
        } else {
          const admins = await User.find({
            role: ROLES.ADMIN,
            isActive: true,
          }).select('_id');
          await notificationService.notifyMany(
            admins.map((a) => a._id),
            {
              type: 'comment_added',
              title: `New Reply on ${ticket.ticketId}`,
              message: `${user.name} replied to "${ticket.subject}"`,
              reference: ticket._id,
            }
          );
        }
      } else if (ticket.customer.toString() !== user._id.toString()) {
        await notificationService.createAndEmit({
          userId: ticket.customer,
          type: 'comment_added',
          title: `New Reply on ${ticket.ticketId}`,
          message: `${user.name} replied to your ticket`,
          reference: ticket._id,
        });
      }
    }

    return populatedComment;
  },

  /**
   * Delete a comment (author or Super Admin).
   */
  async deleteComment(commentId, user) {
    const comment = await Comment.findById(commentId);
    if (!comment) {
      throw ApiError.notFound('Comment not found.');
    }

    if (
      user.role !== ROLES.ADMIN &&
      comment.author.toString() !== user._id.toString()
    ) {
      throw ApiError.forbidden('You are not authorized to delete this comment.');
    }

    await comment.deleteOne();
  },

  /**
   * List internal notes across accessible tickets (Staff only).
   */
  async getInternalNotes(user) {
    if (user.role === ROLES.CUSTOMER) {
      throw ApiError.forbidden('Customers cannot access internal notes.');
    }

    const ticketFilter = { isDeleted: false };
    if (user.role === ROLES.AGENT) {
      ticketFilter.assignedAgent = user._id;
    }

    const ticketIds = await Ticket.find(ticketFilter).distinct('_id');
    if (ticketIds.length === 0) return [];

    return Comment.find({
      ticket: { $in: ticketIds },
      isInternalNote: true,
    })
      .populate('ticket', 'ticketId subject status priority')
      .populate('author', 'name email role')
      .sort({ createdAt: -1 })
      .limit(50);
  },
};

module.exports = commentService;
