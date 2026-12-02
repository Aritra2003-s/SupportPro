/**
 * Upload Routes
 * Maps /api/v1/upload endpoints for file attachments.
 */

const express = require('express');
const router = express.Router();

const uploadController = require('../controllers/uploadController');
const authenticate = require('../middleware/authenticate');
const { uploadArray } = require('../middleware/upload');

router.use(authenticate);

router.post('/', uploadArray('files', 5), uploadController.uploadFiles);
router.delete('/:id', uploadController.deleteAttachment);

module.exports = router;
