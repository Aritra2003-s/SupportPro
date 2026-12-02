/**
 * AI Controller
 * HTTP handlers for AI-assisted triage, reply drafting, sentiment,
 * duplicate detection, chatbot, and Admin AI Insights.
 */

const aiService = require('../services/aiService');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

const analyzeTicket = asyncHandler(async (req, res) => {
  const result = await aiService.analyzeTicket(
    req.body.ticketId,
    req.user._id
  );
  return ApiResponse.success(res, result, 'Ticket analyzed by AI');
});

const categorizeTicket = asyncHandler(async (req, res) => {
  const result = await aiService.categorizeTicket(
    req.body.ticketId,
    req.user._id
  );
  return ApiResponse.success(res, result, 'Ticket categorized');
});

const suggestReply = asyncHandler(async (req, res) => {
  const result = await aiService.suggestReply(
    req.body.ticketId,
    req.user._id
  );
  return ApiResponse.success(res, result, 'Reply suggestion generated');
});

const analyzeSentiment = asyncHandler(async (req, res) => {
  const result = await aiService.analyzeSentiment(
    req.body.ticketId,
    req.user._id
  );
  return ApiResponse.success(res, result, 'Sentiment analyzed');
});

const summarizeTicket = asyncHandler(async (req, res) => {
  const result = await aiService.summarizeTicket(
    req.body.ticketId,
    req.user._id
  );
  return ApiResponse.success(res, result, 'Ticket summarized');
});

const detectDuplicates = asyncHandler(async (req, res) => {
  const result = await aiService.detectDuplicates(
    req.body.ticketId,
    req.user._id
  );
  return ApiResponse.success(res, result, 'Duplicate check complete');
});

const customerAssistant = asyncHandler(async (req, res) => {
  const result = await aiService.customerAssistant(
    req.body.question,
    req.user
  );
  return ApiResponse.success(res, result, 'AI response generated');
});

const getAiInsights = asyncHandler(async (req, res) => {
  const insights = await aiService.getAiInsights();
  return ApiResponse.success(res, insights, 'AI insights retrieved');
});

module.exports = {
  analyzeTicket,
  categorizeTicket,
  suggestReply,
  analyzeSentiment,
  summarizeTicket,
  detectDuplicates,
  customerAssistant,
  getAiInsights,
};
