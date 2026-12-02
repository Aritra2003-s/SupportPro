const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const { reportExportLimiter } = require('../middleware/rateLimiter');
const { ROLES } = require('../utils/constants');

router.use(authenticate, authorize(ROLES.ADMIN));

router.get('/:type', reportController.getReport);
router.get('/:type/export', reportExportLimiter, reportController.exportReport);

module.exports = router;
