/**
 * Standardized API Response Helper
 * Ensures every successful response follows a consistent JSON structure.
 */

class ApiResponse {
  /**
   * Send a standard success response.
   * @param {object} res - Express response object
   * @param {*} data - Response payload
   * @param {string} message - Human-readable message
   * @param {number} statusCode - HTTP status code (default 200)
   */
  static success(res, data = null, message = 'Success', statusCode = 200) {
    return res.status(statusCode).json({
      success: true,
      message,
      data,
    });
  }

  /**
   * Send a 201 Created response.
   * @param {object} res - Express response object
   * @param {*} data - Newly created resource
   * @param {string} message - Human-readable message
   */
  static created(res, data = null, message = 'Resource created successfully') {
    return res.status(201).json({
      success: true,
      message,
      data,
    });
  }

  /**
   * Send a paginated response.
   * @param {object} res - Express response object
   * @param {Array} data - Array of records
   * @param {object} meta - Pagination metadata { page, limit, total, totalPages }
   * @param {string} message - Human-readable message
   */
  static paginated(res, data = [], meta = {}, message = 'Success') {
    return res.status(200).json({
      success: true,
      message,
      data,
      meta,
    });
  }
}

module.exports = ApiResponse;
