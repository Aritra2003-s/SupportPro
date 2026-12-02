/**
 * AI Routes
 * Maps /api/v1/ai endpoints with authentication, RBAC, and aiLimiter.
 */

const express = require('express');
const router = express.Router();

const aiController = require('../controllers/aiController');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const { aiLimiter } = require('../middleware/rateLimiter');
const { ROLES } = require('../utils/constants');

router.use(authenticate, aiLimiter);

// Customer-accessible self-service AI chatbot
router.post('/customer-assistant', aiController.customerAssistant);

// Staff-only AI triage & drafting tools
router.post(
  '/analyze-ticket',
  authorize(ROLES.AGENT, ROLES.ADMIN),
  aiController.analyzeTicket
);
router.post(
  '/categorize',
  authorize(ROLES.AGENT, ROLES.ADMIN),
  aiController.categorizeTicket
);
router.post(
  '/suggest-reply',
  authorize(ROLES.AGENT, ROLES.ADMIN),
  aiController.suggestReply
);
router.post(
  '/sentiment',
  authorize(ROLES.AGENT, ROLES.ADMIN),
  aiController.analyzeSentiment
);
router.post(
  '/summarize',
  authorize(ROLES.AGENT, ROLES.ADMIN),
  aiController.summarizeTicket
);
router.post(
  '/duplicates',
  authorize(ROLES.AGENT, ROLES.ADMIN),
  aiController.detectDuplicates
);

// Admin AI Insights Dashboard
router.get(
  '/insights',
  authorize(ROLES.ADMIN),
  aiController.getAiInsights
);

module.exports = router;
