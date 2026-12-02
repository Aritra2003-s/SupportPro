/**
 * Knowledge Base Routes
 * Maps /api/v1/knowledge-articles endpoints for Help Center, Agent KB, and Admin KB Management.
 */

const express = require('express');
const router = express.Router();
const KnowledgeArticle = require('../models/KnowledgeArticle');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { ROLES } = require('../utils/constants');

router.use(authenticate);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { search = '', category, all } = req.query;
    const isStaff = [ROLES.ADMIN, ROLES.AGENT].includes(req.user.role);
    const filter = isStaff && all === 'true' ? {} : { isPublished: true };

    if (category && category !== 'all') filter.category = category;
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ title: regex }, { content: regex }, { tags: regex }];
    }

    const articles = await KnowledgeArticle.find(filter)
      .populate('category', 'name color')
      .populate('author', 'name')
      .sort({ updatedAt: -1 })
      .lean();

    return ApiResponse.success(
      res,
      { articles },
      'Knowledge articles retrieved'
    );
  })
);

router.post(
  '/',
  authorize(ROLES.ADMIN, ROLES.AGENT),
  asyncHandler(async (req, res) => {
    if (!req.body.title || !req.body.content) {
      throw ApiError.badRequest('Title and content are required.');
    }

    const article = await KnowledgeArticle.create({
      title: req.body.title,
      content: req.body.content,
      category: req.body.category || null,
      tags: req.body.tags || [],
      isPublished: req.body.isPublished !== undefined ? Boolean(req.body.isPublished) : true,
      author: req.user._id,
    });

    const populated = await KnowledgeArticle.findById(article._id)
      .populate('category', 'name color')
      .populate('author', 'name');

    return ApiResponse.created(res, { article: populated }, 'Article created');
  })
);

router.patch(
  '/:id',
  authorize(ROLES.ADMIN, ROLES.AGENT),
  asyncHandler(async (req, res) => {
    const allowed = ['title', 'content', 'category', 'tags', 'isPublished'];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        updates[key] = key === 'category' && !req.body[key] ? null : req.body[key];
      }
    }

    const article = await KnowledgeArticle.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    )
      .populate('category', 'name color')
      .populate('author', 'name');

    if (!article) throw ApiError.notFound('Article not found.');
    return ApiResponse.success(res, { article }, 'Article updated');
  })
);

router.delete(
  '/:id',
  authorize(ROLES.ADMIN),
  asyncHandler(async (req, res) => {
    const article = await KnowledgeArticle.findByIdAndDelete(req.params.id);
    if (!article) throw ApiError.notFound('Article not found.');
    return ApiResponse.success(res, null, 'Article deleted');
  })
);

router.post(
  '/:id/view',
  asyncHandler(async (req, res) => {
    const article = await KnowledgeArticle.findByIdAndUpdate(
      req.params.id,
      { $inc: { views: 1 } },
      { new: true }
    );
    if (!article) throw ApiError.notFound('Article not found.');
    return ApiResponse.success(res, { views: article.views }, 'View recorded');
  })
);

router.post(
  '/:id/helpful',
  asyncHandler(async (req, res) => {
    const isUnhelpful = req.body?.helpful === false;
    const incField = isUnhelpful ? { unhelpfulCount: 1 } : { helpfulCount: 1 };
    const article = await KnowledgeArticle.findByIdAndUpdate(
      req.params.id,
      { $inc: incField },
      { new: true }
    );
    if (!article) throw ApiError.notFound('Article not found.');
    return ApiResponse.success(
      res,
      {
        helpfulCount: article.helpfulCount,
        unhelpfulCount: article.unhelpfulCount || 0,
      },
      'Feedback recorded'
    );
  })
);

module.exports = router;
