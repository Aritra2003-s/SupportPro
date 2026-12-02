/**
 * File Upload Middleware (Multer)
 * Configures multer with memory storage, file filters, and size limits.
 */

const multer = require('multer');
const ApiError = require('../utils/ApiError');

// Allowed MIME types
const IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];
const DOCUMENT_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];
const ALLOWED_TYPES = [...IMAGE_TYPES, ...DOCUMENT_TYPES];

// Memory storage — files stored as Buffer on req.file(s)
const storage = multer.memoryStorage();

// File filter
const fileFilter = (req, file, cb) => {
  if (ALLOWED_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      ApiError.badRequest(
        'Invalid file type. Allowed: jpg, jpeg, png, gif, pdf, doc, docx.'
      ),
      false
    );
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
  },
});

module.exports = {
  /** Upload a single file. Usage: uploadSingle('fieldName') */
  uploadSingle: (fieldName) => upload.single(fieldName),

  /** Upload multiple files. Usage: uploadArray('fieldName', maxCount) */
  uploadArray: (fieldName, maxCount = 5) => upload.array(fieldName, maxCount),
};
