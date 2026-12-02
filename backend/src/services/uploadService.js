/**
 * Upload Service
 * Handles file uploads to Cloudinary (with a base64 data-URI fallback in dev
 * when Cloudinary credentials are not configured) and persists Attachment records.
 */

const cloudinary = require('../config/cloudinary');
const Attachment = require('../models/Attachment');
const ApiError = require('../utils/ApiError');

const isCloudinaryConfigured = () => {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } =
    process.env;
  return (
    CLOUDINARY_CLOUD_NAME &&
    CLOUDINARY_API_KEY &&
    CLOUDINARY_API_SECRET &&
    CLOUDINARY_CLOUD_NAME !== 'your_cloud_name'
  );
};

const uploadBufferToCloudinary = (file) => {
  return new Promise((resolve, reject) => {
    const resourceType = file.mimetype.startsWith('image/') ? 'image' : 'raw';
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: 'supportpro/attachments',
        resource_type: resourceType,
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );
    stream.end(file.buffer);
  });
};

const uploadService = {
  /**
   * Upload one or more multer files and create Attachment documents.
   * @param {Array} files - Multer file objects
   * @param {string} userId - Uploading user ID
   * @param {string|null} ticketId - Optional ticket ID
   * @returns {Promise<Array>} Created Attachment documents
   */
  async uploadFiles(files, userId, ticketId = null) {
    if (!files || files.length === 0) {
      throw ApiError.badRequest('No files provided for upload.');
    }

    const useCloudinary = isCloudinaryConfigured();
    const attachments = [];

    for (const file of files) {
      let fileUrl;
      let cloudinaryId;

      if (useCloudinary) {
        const result = await uploadBufferToCloudinary(file);
        fileUrl = result.secure_url;
        cloudinaryId = result.public_id;
      } else if (process.env.NODE_ENV !== 'production') {
        const base64 = file.buffer.toString('base64');
        fileUrl = `data:${file.mimetype};base64,${base64}`;
        cloudinaryId = `local_${Date.now()}_${file.originalname}`;
      } else {
        throw ApiError.internal('File storage is not configured.');
      }

      const attachment = await Attachment.create({
        ticket: ticketId || null,
        uploadedBy: userId,
        fileName: file.originalname,
        fileUrl,
        cloudinaryId,
        fileSize: file.size,
        mimeType: file.mimetype,
      });

      attachments.push(attachment);
    }

    return attachments;
  },

  /**
   * Delete an attachment from Cloudinary and MongoDB.
   * @param {string} attachmentId
   * @param {string} userId
   * @param {string} userRole
   */
  async deleteAttachment(attachmentId, userId, userRole) {
    const attachment = await Attachment.findById(attachmentId);
    if (!attachment) {
      throw ApiError.notFound('Attachment not found.');
    }

    if (
      userRole !== 'ADMIN' &&
      attachment.uploadedBy.toString() !== userId.toString()
    ) {
      throw ApiError.forbidden('You are not authorized to delete this file.');
    }

    if (
      isCloudinaryConfigured() &&
      attachment.cloudinaryId &&
      !attachment.cloudinaryId.startsWith('local_')
    ) {
      await cloudinary.uploader.destroy(attachment.cloudinaryId);
    }

    await attachment.deleteOne();
  },
};

module.exports = uploadService;
