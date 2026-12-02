/**
 * KnowledgeArticle Model (collection: knowledgeArticles)
 * Self-service help center and agent playbook articles.
 */

const mongoose = require('mongoose');
const slugify = require('slugify');

const knowledgeArticleSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Article title is required'],
      trim: true,
      maxlength: [180, 'Title cannot exceed 180 characters'],
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
    },
    content: {
      type: String,
      required: [true, 'Article content is required'],
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      default: null,
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    tags: [{ type: String, trim: true }],
    isPublished: {
      type: Boolean,
      default: true,
    },
    views: {
      type: Number,
      default: 0,
    },
    helpfulCount: {
      type: Number,
      default: 0,
    },
    unhelpfulCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
    collection: 'knowledgeArticles',
  }
);

knowledgeArticleSchema.pre('save', async function () {
  if (this.isModified('title')) {
    this.slug = `${slugify(this.title, { lower: true, strict: true })}-${Date.now().toString(36).slice(-4)}`;
  }
});

knowledgeArticleSchema.index({ isPublished: 1, category: 1 });
knowledgeArticleSchema.index({ title: 'text', content: 'text' });

module.exports = mongoose.model('KnowledgeArticle', knowledgeArticleSchema);
