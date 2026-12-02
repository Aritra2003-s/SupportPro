/**
 * Upload Controller
 * Handles file upload and attachment deletion requests.
 */

const uploadService = require('../services/uploadService');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

const uploadFiles = asyncHandler(async (req, res) => {
  const files = req.files || (req.file ? [req.file] : []);
  const attachments = await uploadService.uploadFiles(
    files,
    req.user._id,
    req.body.ticketId || null
  );

  return ApiResponse.created(
    res,
    { attachments },
    'Files uploaded successfully'
  );
});

const deleteAttachment = asyncHandler(async (req, res) => {
  await uploadService.deleteAttachment(
    req.params.id,
    req.user._id,
    req.user.role
  );

  return ApiResponse.success(res, null, 'Attachment deleted successfully');
});

module.exports = {
  uploadFiles,
  deleteAttachment,
};
