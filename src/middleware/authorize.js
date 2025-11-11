const { ForbiddenError } = require('../utils/errorTypes');
const { ROLES } = require('../config/constants');

/**
 * Authorize user based on roles
 * @param {Array} allowedRoles - Array of allowed roles
 */
const authorize = (allowedRoles = []) => {
  return (req, res, next) => {
    try {
      // Check if user is authenticated
      if (!req.user) {
        throw new ForbiddenError('Authentication required');
      }

      // Check if user role is allowed
      if (!allowedRoles.includes(req.user.role)) {
        throw new ForbiddenError('You do not have permission to access this resource');
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

/**
 * Check if user is admin
 */
const isAdmin = authorize([ROLES.ADMIN]);

/**
 * Check if user is teacher or adviser
 */
const isTeacherOrAdviser = authorize([ROLES.TEACHER, ROLES.ADVISER, ROLES.ADMIN]);

/**
 * Check if user is adviser
 */
const isAdviser = authorize([ROLES.ADVISER, ROLES.ADMIN]);

/**
 * Check if user is student
 */
const isStudent = authorize([ROLES.STUDENT]);

/**
 * Check if user can access own resource or is admin
 */
const isOwnerOrAdmin = (req, res, next) => {
  try {
    const { userId } = req.params;
    const currentUser = req.user;

    // Admin can access any resource
    if (currentUser.role === ROLES.ADMIN) {
      return next();
    }

    // User can access their own resource
    if (currentUser.userId === userId) {
      return next();
    }

    throw new ForbiddenError('You can only access your own resources');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  authorize,
  isAdmin,
  isTeacherOrAdviser,
  isAdviser,
  isStudent,
  isOwnerOrAdmin,
};