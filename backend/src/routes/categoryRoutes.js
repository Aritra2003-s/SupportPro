/**
 * Category Routes
 * Maps /api/v1/categories endpoints.
 */

const express = require('express');
const router = express.Router();

const categoryController = require('../controllers/categoryController');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');
const { ROLES } = require('../utils/constants');
const { categorySchema } = require('../validators/ticketValidator');

router.use(authenticate);

router
  .route('/')
  .get(categoryController.getCategories)
  .post(
    authorize(ROLES.ADMIN),
    validate(categorySchema),
    categoryController.createCategory
  );

router
  .route('/:id')
  .put(
    authorize(ROLES.ADMIN),
    validate(categorySchema),
    categoryController.updateCategory
  )
  .delete(authorize(ROLES.ADMIN), categoryController.deleteCategory);

module.exports = router;
