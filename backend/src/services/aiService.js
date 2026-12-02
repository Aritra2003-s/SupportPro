/**
 * AI Service (OpenAI Integration)
 * Provides structured ticket triage, priority prediction, summarization,
 * editable reply drafting, duplicate detection, sentiment analysis,
 * customer chatbot, usage limits, Joi output validation, and AiLog auditing.
 */

const Joi = require('joi');
const { openai, isOpenAIConfigured } = require('../config/openai');
const Ticket = require('../models/Ticket');
const Comment = require('../models/Comment');
const Category = require('../models/Category');
const AiLog = require('../models/AiLog');
const ApiError = require('../utils/ApiError');
const { SENTIMENT_TYPES, TICKET_PRIORITY } = require('../utils/constants');

const AI_DAILY_LIMIT = parseInt(process.env.AI_DAILY_LIMIT || '100', 10);

const triageOutputSchema = Joi.object({
  category: Joi.string().trim().min(1).required(),
  priority: Joi.string()
    .valid(...Object.values(TICKET_PRIORITY))
    .required(),
  sentiment: Joi.string()
    .valid('POSITIVE', 'NEUTRAL', 'NEGATIVE', 'FRUSTRATED')
    .required(),
  summary: Joi.string().trim().min(5).required(),
  suggestedAction: Joi.string().trim().min(5).required(),
});

const loadTicketContext = async (ticketId) => {
  const ticket = await Ticket.findOne({ _id: ticketId, isDeleted: false })
    .populate('customer', 'name email')
    .populate('category', 'name');

  if (!ticket) {
    throw ApiError.notFound('Ticket not found.');
  }

  const comments = await Comment.find({ ticket: ticket._id })
    .populate('author', 'name role')
    .sort({ createdAt: 1 });

  return { ticket, comments };
};

const enforceDailyLimit = async (userId, feature, ticketId = null) => {
  if (!userId) return;
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const count = await AiLog.countDocuments({
    user: userId,
    createdAt: { $gte: since },
  });

  if (count >= AI_DAILY_LIMIT) {
    await AiLog.create({
      user: userId,
      ticket: ticketId,
      feature,
      status: 'rate_limited',
      errorMessage: `Daily AI usage limit (${AI_DAILY_LIMIT}) reached`,
    });
    throw ApiError.badRequest(
      `Daily AI usage limit (${AI_DAILY_LIMIT} requests) reached. Please try again tomorrow.`
    );
  }
};

const logAiExecution = async ({
  userId,
  ticketId = null,
  feature,
  model = 'heuristic-fallback',
  usage = {},
  latencyMs = 0,
  status = 'success',
  errorMessage = '',
}) => {
  try {
    if (!userId) return;
    await AiLog.create({
      user: userId,
      ticket: ticketId,
      feature,
      model,
      promptTokens: usage.prompt_tokens || 0,
      completionTokens: usage.completion_tokens || 0,
      totalTokens: usage.total_tokens || 0,
      latencyMs,
      status,
      errorMessage,
    });
  } catch {
    // Logging should never break the main request
  }
};

const heuristicTriage = (ticket, categoryNames) => {
  const text = `${ticket.subject} ${ticket.description}`.toLowerCase();

  let category = categoryNames[0] || 'General Inquiry';
  if (
    text.includes('login') ||
    text.includes('password') ||
    text.includes('sso') ||
    text.includes('account')
  ) {
    category =
      categoryNames.find((n) => n.toLowerCase().includes('account')) ||
      'Account Access';
  } else if (
    text.includes('invoice') ||
    text.includes('charge') ||
    text.includes('refund') ||
    text.includes('billing')
  ) {
    category =
      categoryNames.find((n) => n.toLowerCase().includes('billing')) ||
      'Billing & Payments';
  } else if (
    text.includes('error') ||
    text.includes('bug') ||
    text.includes('csv') ||
    text.includes('crash')
  ) {
    category =
      categoryNames.find((n) => n.toLowerCase().includes('technical')) ||
      'Technical Issue';
  }

  let priority = TICKET_PRIORITY.MEDIUM;
  if (
    text.includes('double charge') ||
    text.includes('outage') ||
    text.includes('down') ||
    text.includes('cannot log in')
  ) {
    priority = TICKET_PRIORITY.HIGH;
  }
  if (text.includes('urgent') || text.includes('critical')) {
    priority = TICKET_PRIORITY.URGENT;
  }

  let sentiment = 'NEUTRAL';
  if (text.includes('frustrated') || text.includes('unacceptable')) {
    sentiment = 'FRUSTRATED';
  } else if (
    text.includes('cannot') ||
    text.includes('unable') ||
    text.includes('error') ||
    text.includes('fail')
  ) {
    sentiment = 'NEGATIVE';
  } else if (text.includes('thanks') || text.includes('love')) {
    sentiment = 'POSITIVE';
  }

  return {
    category,
    priority,
    sentiment,
    summary: `${ticket.subject}: ${ticket.description.slice(0, 120)}${
      ticket.description.length > 120 ? '...' : ''
    }`,
    suggestedAction:
      category.toLowerCase().includes('account')
        ? 'Investigate authentication and account status.'
        : category.toLowerCase().includes('billing')
        ? 'Review invoice history and payment gateway logs.'
        : 'Reproduce reported issue and inspect application logs.',
  };
};

const aiService = {
  /**
   * Full structured AI triage: Category, Priority, Sentiment, Summary & Suggested Action.
   * Stores results on ticket.aiAnalysis for human approval (never mutates ticket priority/category automatically).
   */
  async analyzeTicket(ticketId, userId) {
    await enforceDailyLimit(userId, 'analyze_ticket', ticketId);
    const start = Date.now();
    const { ticket } = await loadTicketContext(ticketId);
    const categories = await Category.find({ isActive: true }).select('name');
    const categoryNames = categories.map((c) => c.name);

    try {
      let result;
      let modelUsed = 'heuristic-fallback';
      let usage = {};

      if (!isOpenAIConfigured()) {
        result = heuristicTriage(ticket, categoryNames);
      } else {
        modelUsed = 'gpt-4o-mini';
        const completion = await openai.chat.completions.create({
          model: modelUsed,
          response_format: { type: 'json_object' },
          messages: [
            {
              role: 'system',
              content: `Analyze the support ticket and return valid JSON with exact keys:
- category: best match from [${categoryNames.join(', ')}]
- priority: one of [LOW, MEDIUM, HIGH, URGENT]
- sentiment: one of [POSITIVE, NEUTRAL, NEGATIVE, FRUSTRATED]
- summary: 1 concise sentence
- suggestedAction: 1 concise recommended next step for the agent`,
            },
            {
              role: 'user',
              content: `Subject: ${ticket.subject}\nDescription: ${ticket.description}`,
            },
          ],
        });

        usage = completion.usage || {};
        result = JSON.parse(completion.choices[0].message.content);
      }

      const { error, value } = triageOutputSchema.validate(result);
      if (error) {
        throw new Error(`AI output validation failed: ${error.message}`);
      }

      const matchedCat = categories.find(
        (c) => c.name.toLowerCase() === value.category.toLowerCase()
      );

      ticket.aiAnalysis = {
        ...value,
        analyzedAt: new Date(),
      };
      ticket.sentiment = value.sentiment.toLowerCase();
      await ticket.save();

      await logAiExecution({
        userId,
        ticketId: ticket._id,
        feature: 'analyze_ticket',
        model: modelUsed,
        usage,
        latencyMs: Date.now() - start,
      });

      return {
        ...value,
        suggestedCategoryId: matchedCat?._id || null,
      };
    } catch (err) {
      await logAiExecution({
        userId,
        ticketId,
        feature: 'analyze_ticket',
        latencyMs: Date.now() - start,
        status: 'error',
        errorMessage: err.message,
      });
      throw ApiError.internal(`AI analysis failed: ${err.message}`);
    }
  },

  /**
   * Auto-categorize a ticket based on subject & description.
   */
  async categorizeTicket(ticketId, userId) {
    const analysis = await this.analyzeTicket(ticketId, userId);
    const categories = await Category.find({ isActive: true }).select('name');
    const matchedCat = categories.find(
      (c) => c.name.toLowerCase() === analysis.category.toLowerCase()
    );

    return {
      suggestedCategory: matchedCat || { name: analysis.category },
      suggestedPriority: analysis.priority,
      confidence: 0.88,
      reasoning: analysis.suggestedAction,
    };
  },

  /**
   * Generate an editable suggested reply for an agent and cache it on the ticket.
   */
  async suggestReply(ticketId, userId) {
    await enforceDailyLimit(userId, 'suggest_reply', ticketId);
    const start = Date.now();
    const { ticket, comments } = await loadTicketContext(ticketId);

    try {
      let suggestion;
      let modelUsed = 'heuristic-fallback';
      let usage = {};

      if (!isOpenAIConfigured()) {
        const customerName = ticket.customer?.name?.split(' ')[0] || 'there';
        suggestion = `Hi ${customerName},\n\nThank you for reaching out regarding "${ticket.subject}" (${ticket.ticketId}).\n\nI have reviewed the details you shared and am actively investigating this for you. Could you please confirm if you are still experiencing this issue or share any additional screenshots?\n\nBest regards,\nSupportPro Team`;
      } else {
        modelUsed = 'gpt-4o';
        const threadText = comments
          .filter((c) => !c.isInternalNote)
          .map(
            (c) => `${c.sender?.name || 'User'} (${c.sender?.role}): ${c.message}`
          )
          .join('\n');

        const completion = await openai.chat.completions.create({
          model: modelUsed,
          messages: [
            {
              role: 'system',
              content:
                'You are a senior customer support agent at SupportPro. Write a clear, empathetic, actionable reply to the customer. Do not include subject lines.',
            },
            {
              role: 'user',
              content: `Ticket ${ticket.ticketId}: ${ticket.subject}\nDescription: ${ticket.description}\n\nConversation:\n${threadText || 'No replies yet.'}`,
            },
          ],
        });
        usage = completion.usage || {};
        suggestion = completion.choices[0].message.content.trim();
      }

      ticket.aiSuggestion = suggestion;
      await ticket.save();

      await logAiExecution({
        userId,
        ticketId: ticket._id,
        feature: 'suggest_reply',
        model: modelUsed,
        usage,
        latencyMs: Date.now() - start,
      });

      return { suggestion };
    } catch (err) {
      await logAiExecution({
        userId,
        ticketId,
        feature: 'suggest_reply',
        latencyMs: Date.now() - start,
        status: 'error',
        errorMessage: err.message,
      });
      throw ApiError.internal(`Reply generation failed: ${err.message}`);
    }
  },

  /**
   * Analyze customer sentiment and persist it on the ticket.
   */
  async analyzeSentiment(ticketId, userId) {
    const analysis = await this.analyzeTicket(ticketId, userId);
    return {
      sentiment: analysis.sentiment.toLowerCase(),
      summary: analysis.summary,
    };
  },

  /**
   * Summarize the ticket description and comment thread.
   */
  async summarizeTicket(ticketId, userId) {
    await enforceDailyLimit(userId, 'summarize', ticketId);
    const start = Date.now();
    const { ticket, comments } = await loadTicketContext(ticketId);

    try {
      let summary;
      let modelUsed = 'heuristic-fallback';
      let usage = {};

      if (!isOpenAIConfigured()) {
        summary = [
          `• Ticket ${ticket.ticketId} (${ticket.status}, ${ticket.priority} priority): ${ticket.subject}`,
          `• Customer ${ticket.customer?.name || 'Unknown'} reported: ${ticket.description.slice(0, 140)}${ticket.description.length > 140 ? '...' : ''}`,
          `• Thread activity: ${comments.length} comment(s) recorded.`,
        ].join('\n');
      } else {
        modelUsed = 'gpt-4o-mini';
        const threadText = comments
          .map((c) => `${c.sender?.name || 'User'}: ${c.message}`)
          .join('\n');

        const completion = await openai.chat.completions.create({
          model: modelUsed,
          messages: [
            {
              role: 'system',
              content:
                'Summarize this support ticket thread into 3-4 concise bullet points covering the core issue, actions taken, and current status.',
            },
            {
              role: 'user',
              content: `Subject: ${ticket.subject}\nDescription: ${ticket.description}\n\nComments:\n${threadText || 'None'}`,
            },
          ],
        });
        usage = completion.usage || {};
        summary = completion.choices[0].message.content.trim();
      }

      await logAiExecution({
        userId,
        ticketId: ticket._id,
        feature: 'summarize',
        model: modelUsed,
        usage,
        latencyMs: Date.now() - start,
      });

      return { summary };
    } catch (err) {
      await logAiExecution({
        userId,
        ticketId,
        feature: 'summarize',
        latencyMs: Date.now() - start,
        status: 'error',
        errorMessage: err.message,
      });
      throw ApiError.internal(`Summarization failed: ${err.message}`);
    }
  },

  /**
   * Detect potential duplicate tickets using keyword overlap against recent tickets.
   */
  async detectDuplicates(ticketId, userId) {
    await enforceDailyLimit(userId, 'duplicate_check', ticketId);
    const start = Date.now();
    const { ticket } = await loadTicketContext(ticketId);

    const words = `${ticket.subject} ${ticket.description}`
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 4);

    const uniqueKeywords = [...new Set(words)].slice(0, 12);
    const others = await Ticket.find({
      _id: { $ne: ticket._id },
      isDeleted: false,
    })
      .select('ticketId subject status priority createdAt')
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    const duplicates = others
      .map((other) => {
        const target = `${other.subject}`.toLowerCase();
        const matches = uniqueKeywords.filter((k) => target.includes(k));
        const score =
          uniqueKeywords.length > 0
            ? Math.min(0.95, matches.length / Math.min(uniqueKeywords.length, 4))
            : 0;
        return { ...other, similarity: Number(score.toFixed(2)) };
      })
      .filter((d) => d.similarity >= 0.4)
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, 5);

    await logAiExecution({
      userId,
      ticketId: ticket._id,
      feature: 'duplicate_check',
      model: 'similarity-engine',
      latencyMs: Date.now() - start,
    });

    return { duplicates };
  },

  /**
   * Customer-facing self-service AI support chatbot.
   */
  async customerAssistant(question, user) {
    if (!question || !question.trim()) {
      throw ApiError.badRequest('Please enter a question.');
    }

    await enforceDailyLimit(user._id, 'chatbot');
    const start = Date.now();

    try {
      let answer;
      let modelUsed = 'heuristic-fallback';
      let usage = {};

      if (!isOpenAIConfigured()) {
        const lower = question.toLowerCase();
        answer =
          'I can help you with account access, billing questions, or creating a support ticket. If your issue requires engineering review, click "Create New Ticket" in the sidebar and our team will assist you right away.';
        if (lower.includes('password') || lower.includes('login')) {
          answer =
            'To reset your password, click "Forgot password?" on the sign-in page or visit My Profile → Change Password while logged in.';
        } else if (
          lower.includes('billing') ||
          lower.includes('refund') ||
          lower.includes('invoice')
        ) {
          answer =
            'For billing or duplicate charge inquiries, please submit a ticket under the "Billing & Payments" category with your invoice number so our billing team can process it promptly.';
        } else if (lower.includes('ticket') || lower.includes('status')) {
          answer =
            'You can track all your support requests in "My Tickets", upload additional screenshots, or reopen a resolved ticket if you need further help.';
        }
      } else {
        modelUsed = 'gpt-4o-mini';
        const completion = await openai.chat.completions.create({
          model: modelUsed,
          messages: [
            {
              role: 'system',
              content:
                'You are SupportPro AI Help Assistant for customers. Give concise, friendly, accurate self-service guidance. Never reveal internal agent notes or system internals.',
            },
            {
              role: 'user',
              content: `Customer (${user.name}): ${question}`,
            },
          ],
        });
        usage = completion.usage || {};
        answer = completion.choices[0].message.content.trim();
      }

      await logAiExecution({
        userId: user._id,
        feature: 'chatbot',
        model: modelUsed,
        usage,
        latencyMs: Date.now() - start,
      });

      return { answer };
    } catch (err) {
      await logAiExecution({
        userId: user._id,
        feature: 'chatbot',
        latencyMs: Date.now() - start,
        status: 'error',
        errorMessage: err.message,
      });
      throw ApiError.internal(`Chatbot error: ${err.message}`);
    }
  },

  /**
   * Admin AI Insights Dashboard: token usage, feature breakdown, sentiment stats & error logs.
   */
  async getAiInsights() {
    const [
      totalCalls,
      successCalls,
      tokenAgg,
      featureBreakdown,
      sentimentBreakdown,
      recentLogs,
      analyzedCount,
    ] = await Promise.all([
      AiLog.countDocuments(),
      AiLog.countDocuments({ status: 'success' }),
      AiLog.aggregate([
        {
          $group: {
            _id: null,
            totalTokens: { $sum: '$totalTokens' },
            avgLatencyMs: { $avg: '$latencyMs' },
          },
        },
      ]),
      AiLog.aggregate([
        { $group: { _id: '$feature', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      Ticket.aggregate([
        { $match: { isDeleted: false } },
        { $group: { _id: '$sentiment', count: { $sum: 1 } } },
      ]),
      AiLog.find()
        .populate('user', 'name email role')
        .populate('ticket', 'ticketId subject')
        .sort({ createdAt: -1 })
        .limit(20)
        .lean(),
      Ticket.countDocuments({
        isDeleted: false,
        'aiAnalysis.analyzedAt': { $ne: null },
      }),
    ]);

    const successRate =
      totalCalls > 0 ? Math.round((successCalls / totalCalls) * 100) : 100;

    return {
      stats: {
        totalCalls,
        successRate,
        totalTokens: tokenAgg[0]?.totalTokens || 0,
        avgLatencyMs: Math.round(tokenAgg[0]?.avgLatencyMs || 0),
        analyzedTickets: analyzedCount,
        dailyLimitPerUser: AI_DAILY_LIMIT,
      },
      featureBreakdown: featureBreakdown.map((f) => ({
        name: f._id,
        count: f.count,
      })),
      sentimentBreakdown: sentimentBreakdown.map((s) => ({
        name: s._id || 'neutral',
        value: s.count,
      })),
      recentLogs,
    };
  },
};

module.exports = aiService;
