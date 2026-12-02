/**
 * Category Service
 * Business logic for managing ticket categories.
 */

const Category = require('../models/Category');
const ApiError = require('../utils/ApiError');

const categoryService = {
  /**
   * List categories. Customers/agents get active categories by default unless all=true.
   */
  async getCategories({ includeInactive = false } = {}) {
    const filter = includeInactive ? {} : { isActive: true };
    return Category.find(filter)
      .populate('parent', 'name slug')
      .sort({ name: 1 });
  },

  async createCategory(data) {
    const existing = await Category.findOne({
      name: { $regex: new RegExp(`^${data.name.trim()}$`, 'i') },
    });
    if (existing) {
      throw ApiError.badRequest('A category with this name already exists.');
    }

    const payload = { ...data };
    if (!payload.parent) delete payload.parent;

    return Category.create(payload);
  },

  async updateCategory(categoryId, data) {
    const category = await Category.findById(categoryId);
    if (!category) {
      throw ApiError.notFound('Category not found.');
    }

    if (data.name !== undefined) category.name = data.name;
    if (data.description !== undefined) category.description = data.description;
    if (data.color !== undefined) category.color = data.color;
    if (data.isActive !== undefined) category.isActive = data.isActive;
    if (data.parent !== undefined) {
      category.parent = data.parent || null;
    }

    await category.save();
    return category;
  },

  async deleteCategory(categoryId) {
    const category = await Category.findById(categoryId);
    if (!category) {
      throw ApiError.notFound('Category not found.');
    }
    await category.deleteOne();
  },
};

module.exports = categoryService;
