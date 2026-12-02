/**
 * Authorization Middleware (Role-Based)
 * Factory function that returns middleware checking req.user.role
 * against a list of permitted roles (ADMIN, AGENT, CUSTOMER).
 */

const ApiError = require('../utils/ApiError');

/**
 * @param  {...string} roles - Allowed roles (e.g., 'ADMIN', 'AGENT')
 * @returns {Function} Express middleware
 */
const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(
        ApiError.unauthorized('Not authenticated. Please log in first.')
      );
    }

    if (!roles.includes(req.user.role)) {
      return next(
        ApiError.forbidden(
          `Role '${req.user.role}' is not authorized to access this resource.`
        )
      );
    }

    next();
  };
};

module.exports = authorizeRoles;
module.exports.authorizeRoles = authorizeRoles;
