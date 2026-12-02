/**
 * Category Controller
 * HTTP handlers for ticket category management.
 */

const categoryService = require('../services/categoryService');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { ROLES } = require('../utils/constants');

const getCategories = asyncHandler(async (req, res) => {
  const includeInactive =
    req.user.role === ROLES.ADMIN && req.query.all === 'true';
  const categories = await categoryService.getCategories({ includeInactive });
  return ApiResponse.success(res, { categories }, 'Categories retrieved');
});

const createCategory = asyncHandler(async (req, res) => {
  const category = await categoryService.createCategory(req.body);
  return ApiResponse.created(
    res,
    { category },
    'Category created successfully'
  );
});

const updateCategory = asyncHandler(async (req, res) => {
  const category = await categoryService.updateCategory(
    req.params.id,
    req.body
  );
  return ApiResponse.success(
    res,
    { category },
    'Category updated successfully'
  );
});

const deleteCategory = asyncHandler(async (req, res) => {
  await categoryService.deleteCategory(req.params.id);
  return ApiResponse.success(res, null, 'Category deleted successfully');
});

module.exports = {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};
